import { IsOptional, IsString, IsUUID } from "class-validator";
import { PaginationQueryDto } from "../../../shared/pagination/pagination.dto";

export class EventListQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsUUID()
  client_id?: string;
}
