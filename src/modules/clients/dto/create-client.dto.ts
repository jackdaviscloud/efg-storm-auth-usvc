import { Type } from "class-transformer";
import {
  IsNotEmpty,
  IsString,
  ValidateNested,
} from "class-validator";
import { ClientBrandingDto } from "./client-branding.dto";

export class CreateClientDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  type!: string;

  @ValidateNested()
  @Type(() => ClientBrandingDto)
  branding!: ClientBrandingDto;
}
