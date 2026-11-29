import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import session from "express-session";
import { createClient } from "redis";
import { RedisStore } from "connect-redis";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const redis = createClient({ url: config.getOrThrow<string>("REDIS_URL") });
  redis.on("error", (error) => console.error("Redis session store error:", error));
  await redis.connect();

  app.enableCors({
    origin: config.getOrThrow<string>("FRONTEND_ORIGIN"),
    credentials: true,
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  app.use(
    session({
      store: new RedisStore({ client: redis }),
      secret: config.getOrThrow<string>("SESSION_SECRET"),
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: config.get("NODE_ENV") === "production",
        maxAge: 8 * 60 * 60 * 1000,
      },
    }),
  );

  await app.listen(config.get<number>("PORT", 3000), "0.0.0.0");
}

void bootstrap();
