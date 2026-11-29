import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Changelog } from "./entities/changelog.entity";
import { Client } from "./entities/client.entity";
import { ClientBranding } from "./entities/client-branding.entity";
import { Event } from "./entities/event.entity";
import { RefreshToken } from "./entities/refresh-token.entity";
import { User } from "./entities/user.entity";

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: "mysql",
        url: config.getOrThrow<string>("DATABASE_URL"),
        autoLoadEntities: true,
        synchronize: config.get("DB_SYNCHRONIZE", "true") === "true",
      }),
    }),
    TypeOrmModule.forFeature([
      User,
      RefreshToken,
      Changelog,
      Client,
      ClientBranding,
      Event,
    ]),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
