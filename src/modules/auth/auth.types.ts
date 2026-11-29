export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string | null;
  roles: string[];
  groups: string[];
}

export interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  roles: string[];
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUser;
}

export type TokenResponse = LoginResponse;
