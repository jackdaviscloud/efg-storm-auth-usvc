import {
  Injectable,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, EntityManager, Repository } from "typeorm";
import type {
  AuthUser,
  JwtPayload,
  TokenResponse,
} from "../auth/auth.types";
import { RefreshToken } from "../../database/entities/refresh-token.entity";
import { User } from "../../database/entities/user.entity";

@Injectable()
export class TokensService {
  private readonly logger = new Logger(TokensService.name);

  private readonly accessTokenTtlSeconds: number;
  private readonly refreshTokenTtlMs: number;

  constructor(
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
    private readonly dataSource: DataSource,
    @InjectRepository(RefreshToken)
    private readonly refreshTokens: Repository<RefreshToken>,
  ) {
    this.accessTokenTtlSeconds = config.get<number>("ACCESS_TOKEN_TTL_SECONDS", 900);
    this.refreshTokenTtlMs =
      config.get<number>("REFRESH_TOKEN_TTL_DAYS", 30) * 24 * 60 * 60 * 1000;
  }

  async issue(user: User, familyId = randomUUID()): Promise<TokenResponse> {
    this.logger.debug(`Issuing tokens for user ${user.id}`);
    const profile = this.toUser(user);
    const accessToken = await this.jwt.signAsync({
      sub: profile.id,
      email: profile.email,
      name: profile.name,
      roles: profile.roles,
    } satisfies JwtPayload);
    const refreshToken = randomBytes(64).toString("base64url");
    const record = this.refreshTokens.create({
      tokenHash: this.hash(refreshToken),
      familyId,
      userId: user.id,
      expiresAt: new Date(Date.now() + this.refreshTokenTtlMs),
      revokedAt: null,
    });
    await this.refreshTokens.save(record);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.accessTokenTtlSeconds,
      user: profile,
    };
  }

  async refresh(rawToken: string): Promise<TokenResponse> {
    this.logger.debug("Refreshing access token");
    const tokenHash = this.hash(rawToken);
    return this.dataSource.transaction(async (manager) => {
      const token = await manager
        .getRepository(RefreshToken)
        .createQueryBuilder("refreshToken")
        .setLock("pessimistic_write")
        .where("refreshToken.tokenHash = :tokenHash", { tokenHash })
        .getOne();

      if (!token) throw new UnauthorizedException("Invalid refresh token");
      if (token.revokedAt) {
        await manager
          .getRepository(RefreshToken)
          .update({ familyId: token.familyId }, { revokedAt: new Date() });
        throw new UnauthorizedException("Refresh token reuse detected");
      }
      if (token.expiresAt.getTime() <= Date.now()) {
        throw new UnauthorizedException("Refresh token expired");
      }

      const user = await manager.getRepository(User).findOne({
        where: { id: token.userId },
      });
      if (!user) throw new UnauthorizedException("User no longer exists");

      token.revokedAt = new Date();
      await manager.getRepository(RefreshToken).save(token);
      return this.issueWithManager(manager, user, token.familyId);
    });
  }

  async revoke(rawToken: string): Promise<void> {
    const token = await this.refreshTokens.findOne({
      where: { tokenHash: this.hash(rawToken) },
    });
    if (token && !token.revokedAt) {
      token.revokedAt = new Date();
      await this.refreshTokens.save(token);
      this.logger.log(`Revoked refresh token for user ${token.userId}`);
    }
  }

  async getUserFromAccessToken(token: string): Promise<AuthUser> {
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      const user = await this.dataSource.getRepository(User).findOne({
        where: { id: payload.sub },
      });
      if (!user) throw new UnauthorizedException("User no longer exists");
      return this.toUser(user);
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException("Invalid or expired access token");
    }
  }

  private async issueWithManager(
    manager: EntityManager,
    user: User,
    familyId: string,
  ): Promise<TokenResponse> {
    const profile = this.toUser(user);
    const accessToken = await this.jwt.signAsync({
      sub: profile.id,
      email: profile.email,
      name: profile.name,
      roles: profile.roles,
    } satisfies JwtPayload);
    const refreshToken = randomBytes(64).toString("base64url");
    await manager.getRepository(RefreshToken).save(
      manager.getRepository(RefreshToken).create({
        tokenHash: this.hash(refreshToken),
        familyId,
        userId: user.id,
        expiresAt: new Date(Date.now() + this.refreshTokenTtlMs),
        revokedAt: null,
      }),
    );
    return {
      accessToken,
      refreshToken,
      expiresIn: this.accessTokenTtlSeconds,
      user: profile,
    };
  }

  private hash(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private toUser(user: User): AuthUser {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.roles[0] ?? null,
      roles: user.roles,
      groups: [],
    };
  }
}
