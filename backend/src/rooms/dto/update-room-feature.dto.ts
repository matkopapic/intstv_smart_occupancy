import { IsBoolean, IsEnum } from 'class-validator';
import { RoomFeature } from '../room-feature.enum';

export class UpdateRoomFeatureDto {
  @IsEnum(RoomFeature)
  feature: RoomFeature;

  @IsBoolean()
  enabled: boolean;
}
