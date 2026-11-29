import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import type { AuthUser, LoginResponse, TokenResponse } from "./auth.types";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  @HttpCode(200)
  login(@Body() credentials: LoginDto): Promise<LoginResponse> {
    return this.auth.login(credentials.email, credentials.password);
  }

  @Post("refresh")
  @HttpCode(200)
  refresh(@Body() credentials: RefreshTokenDto): Promise<TokenResponse> {
    return this.auth.refresh(credentials.refreshToken);
  }

  @Get("me")
  me(@Headers("authorization") authorization?: string): Promise<AuthUser> {
    return this.auth.getUserFromAccessToken(this.requireBearerToken(authorization));
  }

  @Post("logout")
  @HttpCode(204)
  async logout(@Body() credentials: RefreshTokenDto): Promise<void> {
    await this.auth.logout(credentials.refreshToken);
  }

  private requireBearerToken(authorization?: string): string {
    const [scheme, token] = authorization?.split(" ", 2) ?? [];
    if (scheme?.toLowerCase() !== "bearer" || !token) {
      throw new UnauthorizedException("Bearer token required");
    }
    return token;
  }
}
