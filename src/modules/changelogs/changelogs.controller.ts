import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { ChangelogsService } from "./changelogs.service";
import { ChangelogListQueryDto } from "./dto/changelog-list-query.dto";
import { CreateChangelogDto } from "./dto/create-changelog.dto";
import { UpdateChangelogDto } from "./dto/update-changelog.dto";

@Controller("changelogs")
export class ChangelogsController {
  constructor(private readonly changelogs: ChangelogsService) {}

  @Get()
  findAll(@Query() query: ChangelogListQueryDto) {
    return this.changelogs.findAll(query);
  }

  @Get(":id")
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.changelogs.findOne(id);
  }

  @Post()
  create(@Body() changelog: CreateChangelogDto) {
    return this.changelogs.create(changelog);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() changes: UpdateChangelogDto,
  ) {
    return this.changelogs.update(id, changes);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseUUIDPipe) id: string): Promise<void> {
    return this.changelogs.remove(id);
  }
}
