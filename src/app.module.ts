import { MiddlewareConsumer, Module, RequestMethod } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./modules/auth/auth.module";
import { ChangelogsModule } from "./modules/changelogs/changelogs.module";
import { ClientsModule } from "./modules/clients/clients.module";
import { EventsModule } from "./modules/events/events.module";
import { SettingsModule } from "./modules/settings/settings.module";
import { RequestLoggingMiddleware } from "./shared/middleware/request-logging.middleware";
import { DatabaseModule } from "./database/database.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    ChangelogsModule,
    ClientsModule,
    EventsModule,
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
