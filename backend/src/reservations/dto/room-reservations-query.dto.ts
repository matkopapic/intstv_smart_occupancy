import { IsDateString } from 'class-validator';

export class RoomReservationsQueryDto {
  @IsDateString()
  startAt: string;

  @IsDateString()
  endAt: string;
}
