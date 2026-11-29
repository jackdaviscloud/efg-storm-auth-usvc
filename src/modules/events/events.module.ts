import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { ClientsModule } from "../clients/clients.module";
import { EventsController } from "./events.controller";
import { EventsService } from "./events.service";

@Module({
  imports: [DatabaseModule, ClientsModule],
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}
