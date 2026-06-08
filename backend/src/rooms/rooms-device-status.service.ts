import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ROOM_FEATURE_RESOURCE_MAP,
  RoomFeature,
  RoomFeatureState,
} from './room-feature.enum';
import { Room } from './room.entity';

type EricssonContentNode = {
  value: number;
  time: string;
};

type EricssonStatusResponse = {
  contentNodes?: EricssonContentNode[];
};

@Injectable()
export class RoomsDeviceStatusService {
  private readonly logger = new Logger(RoomsDeviceStatusService.name);

  constructor(private readonly configService: ConfigService) {}

  async getFeatureState(room: Room, feature: RoomFeature): Promise<boolean> {
    const resource = this.buildResource(room, feature);
    const response = await fetch(this.buildEndpoint(resource), {
      method: 'GET',
      headers: {
        Authorization: this.buildAuthorizationHeader(),
        Accept: 'application/vnd.ericsson.m2m.output+json',
      },
    });

    if (!response.ok) {
      const responseBody = await response.text();
      this.logger.error(
        `Device status request failed status=${response.status} resource=${resource} body=${responseBody}`,
      );
      throw new InternalServerErrorException('Device status request failed');
    }

    const data = (await response.json()) as EricssonStatusResponse;
    const latestNode = this.getLatestNode(data.contentNodes ?? [], resource);

    return latestNode.value === 1;
  }

  async getRoomFeatureStates(room: Room): Promise<RoomFeatureState> {
    const [coffeeMachineEnabled, lightsEnabled, blindsEnabled, alarmEnabled, doorLockEnabled] =
      await Promise.all([
        this.getFeatureState(room, RoomFeature.COFFEE_MACHINE),
        this.getFeatureState(room, RoomFeature.LIGHTS),
        this.getFeatureState(room, RoomFeature.BLINDS),
        this.getFeatureState(room, RoomFeature.ALARM),
        this.getFeatureState(room, RoomFeature.DOOR_LOCK),
      ]);

    return {
      coffeeMachineEnabled,
      lightsEnabled,
      blindsEnabled,
      alarmEnabled,
      doorLockEnabled,
    };
  }

  private getLatestNode(contentNodes: EricssonContentNode[], resource: string): EricssonContentNode {
    if (contentNodes.length === 0) {
      throw new InternalServerErrorException(`No status readings found for resource ${resource}`);
    }

    return [...contentNodes].sort((left, right) => {
      return new Date(right.time).getTime() - new Date(left.time).getTime();
    })[0];
  }

  private buildEndpoint(resource: string): string {
    const baseUrl = this.configService.getOrThrow<string>('IOT_CONTROL_BASE_URL');
    const path = this.configService.getOrThrow<string>('IOT_CONTROL_PATH');
    const endpoint = new URL(path, baseUrl);
    endpoint.searchParams.set('res', resource);
    return endpoint.toString();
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
