import { MiddlewareConsumer, Module, RequestMethod } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "./modules/auth/auth.module";
import { ChangelogsModule } from "./modules/changelogs/changelogs.module";
import { ClientsModule } from "./modules/clients/clients.module";
import { SettingsModule } from "./modules/settings/settings.module";
import { RequestLoggingMiddleware } from "./shared/middleware/request-logging.middleware";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: "mysql",
        url: config.getOrThrow<string>("DATABASE_URL"),
        autoLoadEntities: true,
        synchronize: config.get("DB_SYNCHRONIZE", "true") === "true",
      }),
    }),
    AuthModule,
    ChangelogsModule,
    ClientsModule,
    SettingsModule,
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestLoggingMiddleware)
      .forRoutes({ path: "{*path}", method: RequestMethod.ALL });
  }
}
