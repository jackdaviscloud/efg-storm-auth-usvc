import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Changelog } from "./changelog.entity";
import { ChangelogsController } from "./changelogs.controller";
import { ChangelogsService } from "./changelogs.service";

@Module({
  imports: [TypeOrmModule.forFeature([Changelog])],
  controllers: [ChangelogsController],
  providers: [ChangelogsService],
  exports: [ChangelogsService],
})
export class ChangelogsModule {}
