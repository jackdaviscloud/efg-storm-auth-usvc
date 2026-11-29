import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import type { SignOptions } from "jsonwebtoken";
import { DatabaseModule } from "../../database/database.module";
import { TokensService } from "./tokens.service";

@Module({
  imports: [
    DatabaseModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const expiresIn = config.get<string>("JWT_EXPIRES_IN", "15m");
        return {
          secret: config.getOrThrow<string>("JWT_SECRET"),
          signOptions: { expiresIn: expiresIn as SignOptions["expiresIn"] },
        };
      },
    }),
  ],
  providers: [TokensService],
  exports: [TokensService],
})
export class TokensModule {}
