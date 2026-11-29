import { IsOptional, IsString } from "class-validator";
import { PaginationQueryDto } from "../../../shared/pagination/pagination.dto";

export class ClientListQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  type?: string;
}
