import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import type { AuthUser, LoginResponse, TokenResponse } from "./auth.types";
import type { AuthenticatedRequest } from "./guards/auth.guard";
import { Public } from "./guards/public.decorator";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  @HttpCode(200)
  @Public()
  login(@Body() credentials: LoginDto): Promise<LoginResponse> {
    return this.auth.login(credentials.email, credentials.password);
  }

  @Post("refresh")
  @HttpCode(200)
  @Public()
  refresh(@Body() credentials: RefreshTokenDto): Promise<TokenResponse> {
    return this.auth.refresh(credentials.refreshToken);
  }

  @Get("me")
  me(@Req() request: AuthenticatedRequest): AuthUser {
    return request.user;
  }

  @Post("logout")
  @HttpCode(204)
  async logout(@Body() credentials: RefreshTokenDto): Promise<void> {
    await this.auth.logout(credentials.refreshToken);
  }
}
