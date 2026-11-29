import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Request } from "express";
import {
  authorizationCodeGrant,
  allowInsecureRequests,
  buildAuthorizationUrl,
  calculatePKCECodeChallenge,
  ClientSecretBasic,
  customFetch,
  discovery,
  randomNonce,
  randomPKCECodeVerifier,
  randomState,
  refreshTokenGrant,
  type CustomFetch,
  type Configuration,
} from "openid-client";
import type { AuthSession, AuthUser, LoginTransaction } from "./auth.types";

@Injectable()
export class AuthService {
  private static readonly TOKEN_REFRESH_SKEW_MS = 30_000;
  private readonly config: Promise<Configuration>;

  constructor(private readonly env: ConfigService) {
    const allowHttp = this.env.get("ALLOW_INSECURE_HTTP") === "true";
    const internalIssuer = this.env.get<string>("OIDC_INTERNAL_ISSUER");
    const externalIssuer = this.env.getOrThrow<string>("OIDC_ISSUER");
    const internalFetch: CustomFetch | undefined = internalIssuer
      ? async (input, init) => {
          const externalUrl = new URL(input);
          const internalUrl = new URL(
            `${externalUrl.pathname}${externalUrl.search}`,
            internalIssuer,
          );
          const externalOriginUrl = new URL(externalIssuer);
          const requestHeaders = new Headers(init?.headers);
          requestHeaders.set("Host", externalOriginUrl.host);
          requestHeaders.set("X-Forwarded-Host", externalOriginUrl.host);
          requestHeaders.set("X-Forwarded-Proto", externalOriginUrl.protocol.slice(0, -1));
          const response = await fetch(internalUrl, {
            ...(init as RequestInit),
            headers: requestHeaders,
          });
          if (!externalUrl.pathname.endsWith("/.well-known/openid-configuration")) {
            return response;
          }

          const metadata = (await response.clone().json()) as Record<string, unknown>;
          const internalOrigin = new URL(internalIssuer).origin;
          const externalOrigin = new URL(externalIssuer).origin;
          const rewriteUrls = (value: unknown): unknown => {
            if (typeof value === "string") {
              return value.startsWith(internalOrigin)
                ? `${externalOrigin}${value.slice(internalOrigin.length)}`
                : value;
            }
            if (Array.isArray(value)) return value.map(rewriteUrls);
            if (value && typeof value === "object") {
              return Object.fromEntries(
                Object.entries(value).map(([key, item]) => [key, rewriteUrls(item)]),
              );
            }
            return value;
          };

          const rewrittenMetadata = rewriteUrls(metadata) as Record<string, unknown>;
          rewrittenMetadata.issuer = externalIssuer;
          const responseHeaders = new Headers(response.headers);
          responseHeaders.delete("content-length");
          return new Response(JSON.stringify(rewrittenMetadata), {
            status: response.status,
            statusText: response.statusText,
            headers: responseHeaders,
          });
        }
      : undefined;
    const discoveryOptions = {
      ...(allowHttp ? { execute: [allowInsecureRequests] } : {}),
      ...(internalFetch ? { [customFetch]: internalFetch } : {}),
    };
    this.config = discovery(
      new URL(externalIssuer),
      this.env.getOrThrow<string>("OIDC_CLIENT_ID"),
      this.env.getOrThrow<string>("OIDC_CLIENT_SECRET"),
      ClientSecretBasic(this.env.getOrThrow<string>("OIDC_CLIENT_SECRET")),
      discoveryOptions,
    );
  }

  async getLoginUrl(session: Request["session"]): Promise<string> {
    const state = randomState();
    const nonce = randomNonce();
    const codeVerifier = randomPKCECodeVerifier();
    const codeChallenge = await calculatePKCECodeChallenge(codeVerifier);

    session.oidc = { state, nonce, codeVerifier } satisfies LoginTransaction;

    return buildAuthorizationUrl(await this.config, {
      redirect_uri: this.env.getOrThrow<string>("OIDC_REDIRECT_URI"),
      response_type: "code",
      scope: this.env.get<string>(
        "OIDC_SCOPE",
        "openid profile email roles offline_access",
      ),
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
    }).toString();
  }

  async completeLogin(session: Request["session"], callbackUrl: URL): Promise<AuthSession> {
    const transaction = session.oidc;
    if (!transaction) throw new UnauthorizedException("Login transaction expired");

    const tokens = await authorizationCodeGrant(await this.config, callbackUrl, {
      pkceCodeVerifier: transaction.codeVerifier,
      expectedState: transaction.state,
      expectedNonce: transaction.nonce,
    });
    const claims = tokens.claims();
    if (!claims?.sub) throw new UnauthorizedException("Identity provider returned no subject");

    const user = this.toUser(claims);
    delete session.oidc;

    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: Date.now() + (tokens.expires_in ?? 300) * 1000,
      user,
    };
  }

  async getUser(session: Request["session"]): Promise<AuthUser> {
    let auth = session.auth;
    if (!auth) {
      throw new UnauthorizedException("Not authenticated");
    }

    if (
      auth.expiresAt <=
      Date.now() + AuthService.TOKEN_REFRESH_SKEW_MS
    ) {
      auth = await this.refreshAccessToken(auth);
      session.auth = auth;
    }

    await this.assertAccessTokenActive(auth.accessToken);
    return auth.user;
  }

  async getInternalSessionUser(
    session: Request["session"],
    internalSecret?: string,
  ): Promise<AuthUser> {
    if (internalSecret !== this.env.getOrThrow<string>("INTERNAL_GATEWAY_SECRET")) {
      throw new UnauthorizedException("Invalid gateway credentials");
    }
    return this.getUser(session);
  }

  private async assertAccessTokenActive(accessToken: string): Promise<void> {
    const configuration = await this.config;
    const introspectionEndpoint =
      configuration.serverMetadata().introspection_endpoint;
    if (!introspectionEndpoint) {
      throw new UnauthorizedException("Identity provider does not support introspection");
    }

    const clientId = this.env.getOrThrow<string>("OIDC_CLIENT_ID");
    const clientSecret = this.env.getOrThrow<string>("OIDC_CLIENT_SECRET");
    const basicCredentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const internalIssuer = this.env.get<string>("OIDC_INTERNAL_ISSUER");
    const requestUrl = new URL(introspectionEndpoint);
    const targetUrl = internalIssuer
      ? new URL(
          `${requestUrl.pathname}${requestUrl.search}`,
          internalIssuer,
        )
      : requestUrl;
    const headers = new Headers({
      Authorization: `Basic ${basicCredentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    });
    if (internalIssuer) {
      const externalIssuer = new URL(this.env.getOrThrow<string>("OIDC_ISSUER"));
      headers.set("Host", externalIssuer.host);
      headers.set("X-Forwarded-Host", externalIssuer.host);
      headers.set("X-Forwarded-Proto", externalIssuer.protocol.slice(0, -1));
    }
    const response = await fetch(targetUrl, {
      method: "POST",
      headers,
      body: new URLSearchParams({ token: accessToken }),
    });

    if (!response.ok) {
      throw new UnauthorizedException("Unable to validate identity provider session");
    }

    const result = (await response.json()) as { active?: boolean };
    if (result.active !== true) {
      throw new UnauthorizedException("Identity provider session has been revoked");
    }
  }

  private async refreshAccessToken(auth: AuthSession): Promise<AuthSession> {
    if (!auth.refreshToken) {
      throw new UnauthorizedException("Session expired and cannot be refreshed");
    }

    try {
      const tokens = await refreshTokenGrant(
        await this.config,
        auth.refreshToken,
      );

      return {
        ...auth,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token ?? auth.refreshToken,
        expiresAt: Date.now() + (tokens.expires_in ?? 300) * 1000,
      };
    } catch (error) {
      console.error("OIDC token refresh failed:", error);
      throw new UnauthorizedException("Session refresh failed");
    }
  }

  private toUser(claims: Record<string, unknown>): AuthUser {
    const listClaim = (value: unknown): string[] =>
      Array.isArray(value)
        ? value.filter((item): item is string => typeof item === "string")
        : [];

    return {
      id: String(claims.sub),
      email: typeof claims.email === "string" ? claims.email : undefined,
      name: typeof claims.name === "string" ? claims.name : undefined,
      preferredUsername:
        typeof claims.preferred_username === "string"
          ? claims.preferred_username
          : undefined,
      groups: listClaim(claims.groups),
      roles: listClaim(claims.roles),
    };
  }
}
