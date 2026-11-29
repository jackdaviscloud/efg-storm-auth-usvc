import { IsEnum, IsNotEmpty, IsString } from "class-validator";

export enum ChangelogNoteType {
  Added = "added",
  Changed = "changed",
  Deprecated = "deprecated",
  Fixed = "fixed",
  Improved = "improved",
  Security = "security",
}

export class ChangelogNoteDto {
  @IsEnum(ChangelogNoteType)
  type!: ChangelogNoteType;

  @IsString()
  @IsNotEmpty()
  description!: string;
}
