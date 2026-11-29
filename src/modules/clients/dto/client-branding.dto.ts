import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
} from "class-validator";

export class ClientBrandingDto {
  @IsString()
  @IsNotEmpty()
  id!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  eventTitle!: string;

  @IsString()
  @IsNotEmpty()
  subtitle!: string;

  @IsString()
  @IsNotEmpty()
  headerBg!: string;

  @IsString()
  @IsNotEmpty()
  headerText!: string;

  @IsString()
  @IsNotEmpty()
  headerMutedText!: string;

  @IsString()
  @IsNotEmpty()
  headerBorder!: string;

  @IsString()
  @IsNotEmpty()
  accentColor!: string;

  @IsString()
  @IsNotEmpty()
  accentContrastText!: string;

  @IsString()
  @IsNotEmpty()
  secondaryAccent!: string;

  @IsString()
  @IsNotEmpty()
  secondaryAccentContrastText!: string;

  @IsString()
  @IsNotEmpty()
  pageBg!: string;

  @IsUrl()
  logo!: string;
}

export class UpdateClientBrandingDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  id?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  eventTitle?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  subtitle?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  headerBg?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  headerText?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  headerMutedText?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  headerBorder?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  accentColor?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  accentContrastText?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  secondaryAccent?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  secondaryAccentContrastText?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  pageBg?: string;

  @IsOptional()
  @IsUrl()
  logo?: string;
}
