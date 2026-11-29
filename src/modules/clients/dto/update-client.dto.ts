import { Type } from "class-transformer";
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";
import { UpdateClientBrandingDto } from "./client-branding.dto";

export class UpdateClientDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  type?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateClientBrandingDto)
  branding?: UpdateClientBrandingDto;
}
