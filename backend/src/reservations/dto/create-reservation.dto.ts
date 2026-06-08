import { IsInt, IsString, Matches, Max, Min } from 'class-validator';

export class CreateReservationDto {
  @IsInt()
  roomId: number;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date: string;

  @IsInt()
  @Min(0)
  @Max(23)
  hour: number;
}
