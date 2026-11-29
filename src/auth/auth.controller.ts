import {
  Controller,
  Get,
  Headers,
  Post,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Request, Response } from "express";
import { AuthService } from "./auth.service";
import type { AuthenticatedRequest, AuthSession } from "./auth.types";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly env: ConfigService,
  ) {}

  @Get("login")
  async login(@Req() request: AuthenticatedRequest, @Res() response: Response) {
    const url = await this.auth.getLoginUrl(request.session);
    return response.redirect(url);
  }

  @Get("callback")
  async callback(
    @Req() request: AuthenticatedRequest,
    @Res() response: Response,
    @Query("code") code?: string,
    @Query("state") state?: string,
  ) {
    if (!code || !state) return response.redirect(this.loginErrorUrl());
    try {
      const callbackUrl = new URL(
        `${this.env.getOrThrow<string>("OIDC_REDIRECT_URI")}?${new URLSearchParams(
          request.query as Record<string, string>,
        )}`,
      );
      const authSession = await this.auth.completeLogin(
        request.session,
        callbackUrl,
      );
      request.session.auth = authSession;
      return response.redirect(this.env.getOrThrow<string>("FRONTEND_ORIGIN"));
    } catch (error) {
      const callbackError = error as Error & {
        cause?: {
          cause?: {
            claim?: string;
            claims?: { iss?: string };
          };
        };
      };
      console.error("OIDC callback failed:", {
        code: callbackError.cause?.cause?.claim,
        expectedIssuer: this.env.get<string>("OIDC_ISSUER"),
        actualIssuer: callbackError.cause?.cause?.claims?.iss,
        message: callbackError.message,
      });
      return response.redirect(this.loginErrorUrl());
    }
  }

  @Get("me")
  async me(@Req() request: AuthenticatedRequest) {
    return this.auth.getUser(request.session);
  }

  @Get("token")
  async token(
    @Req() request: AuthenticatedRequest,
    @Headers("x-gateway-secret") gatewaySecret?: string,
  ) {
    return this.auth.getInternalSessionUser(request.session, gatewaySecret);
  }

  @Get("session")
  session(
    @Req() request: AuthenticatedRequest,
    @Headers("x-gateway-secret") gatewaySecret?: string,
  ) {
    return this.auth.getInternalSessionUser(request.session, gatewaySecret);
  }

  @Post("logout")
  async logout(@Req() request: Request, @Res() response: Response) {
    await new Promise<void>((resolve, reject) =>
      request.session.destroy((error) => (error ? reject(error) : resolve())),
    );
    response.clearCookie("connect.sid");
    return response.status(204).send();
  }

  private loginErrorUrl(): string {
    return `${this.env.getOrThrow<string>("FRONTEND_ORIGIN")}/login?error=authentication`;
  }
}
