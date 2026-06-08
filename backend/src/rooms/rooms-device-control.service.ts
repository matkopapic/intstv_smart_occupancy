import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RoomFeature } from './room-feature.enum';
import { Room } from './room.entity';

const ROOM_FEATURE_RESOURCE_MAP: Record<RoomFeature, string> = {
  [RoomFeature.COFFEE_MACHINE]: 'coffee_machine',
  [RoomFeature.LIGHTS]: 'lights',
  [RoomFeature.BLINDS]: 'blinds',
  [RoomFeature.ALARM]: 'alarm',
  [RoomFeature.DOOR_LOCK]: 'door_lock',
};

@Injectable()
export class RoomsDeviceControlService {
  private readonly logger = new Logger(RoomsDeviceControlService.name);

  constructor(private readonly configService: ConfigService) {}

  async setFeatureState(room: Room, feature: RoomFeature, enabled: boolean): Promise<void> {
    const endpoint = this.buildEndpoint();
    const resource = this.buildResource(room, feature);
    const payload = {
      contentNodes: [
        {
          source: { resource },
          value: enabled ? 1 : 0,
        },
      ],
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: this.buildAuthorizationHeader(),
        'Content-Type': 'application/vnd.ericsson.m2m.input+json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const responseBody = await response.text();
      this.logger.error(
        `Device control request failed status=${response.status} resource=${resource} body=${responseBody}`,
      );
      throw new InternalServerErrorException('Device control request failed');
    }

    this.logger.log(
      `Device control request succeeded resource=${resource} enabled=${enabled ? 1 : 0}`,
    );
  }

  private buildEndpoint(): string {
    const baseUrl = this.configService.getOrThrow<string>('IOT_CONTROL_BASE_URL');
    const path = this.configService.getOrThrow<string>('IOT_CONTROL_PATH');
    return new URL(path, baseUrl).toString();
  }

  private buildAuthorizationHeader(): string {
    const username = this.configService.getOrThrow<string>('IOT_CONTROL_USERNAME');
    const password = this.configService.getOrThrow<string>('IOT_CONTROL_PASSWORD');
    const encodedCredentials = Buffer.from(`${username}:${password}`).toString('base64');

    return `Basic ${encodedCredentials}`;
  }

  private buildResource(room: Room, feature: RoomFeature): string {
    const roomKey = room.name.replace(/\s+/g, '');
    return `${roomKey}_${ROOM_FEATURE_RESOURCE_MAP[feature]}_command`;
  }
}
