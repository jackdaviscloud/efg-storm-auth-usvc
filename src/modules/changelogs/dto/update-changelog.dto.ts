import { Type } from "class-transformer";
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";
import { ChangelogNoteDto } from "./changelog-note.dto";
import { ChangelogStatus } from "./create-changelog.dto";

export class UpdateChangelogDto {
  @IsOptional()
  @IsString()
  version?: string;

  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsEnum(ChangelogStatus)
  status?: ChangelogStatus;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChangelogNoteDto)
  notes?: ChangelogNoteDto[];
}
