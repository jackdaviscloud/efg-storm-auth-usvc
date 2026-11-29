import { Injectable, UnauthorizedException } from "@nestjs/common";
import bcrypt from "bcryptjs";
import { TokensService } from "../tokens/tokens.service";
import { UsersService } from "../users/users.service";
import type {
  AuthUser,
  LoginResponse,
  TokenResponse,
} from "./auth.types";

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokensService,
  ) {}

  async login(email: string, password: string): Promise<LoginResponse> {
    const user = await this.users.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException("Incorrect email or password");
    }

    return this.tokens.issue(user);
  }

  refresh(refreshToken: string): Promise<TokenResponse> {
    return this.tokens.refresh(refreshToken);
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revoke(refreshToken);
  }

  getUserFromAccessToken(token: string): Promise<AuthUser> {
    return this.tokens.getUserFromAccessToken(token);
  }
}
