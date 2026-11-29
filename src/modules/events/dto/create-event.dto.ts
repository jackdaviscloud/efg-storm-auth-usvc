import {
  IsDateString,
  IsNotEmpty,
  IsString,
  IsUUID,
} from "class-validator";

export class CreateEventDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsDateString()
  start_date!: string;

  @IsDateString()
  end_date!: string;

  @IsUUID()
  client_id!: string;
}
