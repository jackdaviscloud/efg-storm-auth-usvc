import { IsEnum, IsOptional, IsString } from "class-validator";
import {
  PaginationQueryDto,
  SortOrder,
} from "../../../shared/pagination/pagination.dto";
import { ChangelogStatus } from "./create-changelog.dto";

export class ChangelogListQueryDto extends PaginationQueryDto {
  order: SortOrder = SortOrder.Desc;

  @IsOptional()
  @IsEnum(ChangelogStatus)
  status?: ChangelogStatus;

  @IsOptional()
  @IsString()
  search?: string;
}
