import { Injectable, Logger, UnauthorizedException } from "@nestjs/common";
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
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokensService,
  ) {}

  async login(email: string, password: string): Promise<LoginResponse> {
    const user = await this.users.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      this.logger.warn(`Failed login attempt for ${email}`);
      throw new UnauthorizedException("Incorrect email or password");
    }

    this.logger.log(`Successful login for ${email}`);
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
