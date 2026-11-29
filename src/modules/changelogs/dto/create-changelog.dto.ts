import { Type } from "class-transformer";
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from "class-validator";
import { ChangelogNoteDto } from "./changelog-note.dto";

export enum ChangelogStatus {
  Draft = "draft",
  Published = "published",
}

export class CreateChangelogDto {
  @IsString()
  @IsNotEmpty()
  version!: string;

  @IsDateString()
  date!: string;

  @IsEnum(ChangelogStatus)
  status!: ChangelogStatus;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChangelogNoteDto)
  notes!: ChangelogNoteDto[];
}
