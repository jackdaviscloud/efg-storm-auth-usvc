import type { Request } from "express";

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  user: AuthUser;
}

export interface LoginTransaction {
  state: string;
  nonce: string;
  codeVerifier: string;
}

export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
  preferredUsername?: string;
  groups: string[];
  roles: string[];
}

export type AuthenticatedRequest = Request & {
  session: Request["session"] & { auth?: AuthSession };
};

declare module "express-session" {
  interface SessionData {
    auth?: AuthSession;
    oidc?: LoginTransaction;
  }
}
