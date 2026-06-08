import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { connect, MqttClient } from 'mqtt';
import { parseRoomFeatureResource } from './room-feature.enum';
import { RoomsEventsService } from './rooms-events.service';
import { EricssonStatusResponse, parseLatestBooleanValue } from './rooms-status-parser';
import { RoomsService } from './rooms.service';

@Injectable()
export class RoomsRealtimeService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RoomsRealtimeService.name);
  private client: MqttClient | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly roomsService: RoomsService,
    private readonly roomsEventsService: RoomsEventsService,
  ) {}

  onModuleInit(): void {
    const brokerUrl = this.configService.getOrThrow<string>('MQTT_BROKER_URL');
    const username = this.configService.getOrThrow<string>('MQTT_USERNAME');
    const password = this.configService.getOrThrow<string>('MQTT_PASSWORD');
    const clientId = this.configService.getOrThrow<string>('MQTT_CLIENT_ID');
    const topic = "intstv26_occupancy/out/#";

    this.client = connect(brokerUrl, {
      clientId,
      username,
      password,
      reconnectPeriod: 5000,
      connectTimeout: 10000,
    });

    this.client.on('connect', () => {
      this.logger.log(`Connected to MQTT broker at ${brokerUrl}`);
      this.client?.subscribe(topic, (error) => {
        if (error) {
          this.logger.error(`Failed to subscribe to MQTT topic ${topic}: ${error.message}`);
          return;
        }

        this.logger.log(`Subscribed to MQTT topic ${topic}`);
      });
    });

    this.client.on('reconnect', () => {
      this.logger.warn('Reconnecting to MQTT broker');
    });

    this.client.on('error', (error) => {
      this.logger.error(`MQTT client error: ${error.message}`);
    });

    this.client.on('close', () => {
      this.logger.warn('MQTT connection closed');
    });

    this.client.on('message', (topicName, payloadBuffer) => {
      void this.handleMessage(topicName, payloadBuffer.toString('utf8'));
    });
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.client) {
      return;
    }

    await new Promise<void>((resolve) => {
      this.client?.end(false, {}, () => resolve());
    });

    this.client = null;
  }

  private async handleMessage(topicName: string, payloadText: string): Promise<void> {
    try {
      const payload = JSON.parse(payloadText) as EricssonStatusResponse;
      const resource = payload.contentNodes?.[0]?.source?.resource;

      if (!resource) {
        this.logger.warn(`MQTT payload missing resource for topic ${topicName}`);
        return;
      }

      const parsedResource = parseRoomFeatureResource(resource);

      if (!parsedResource) {
        this.logger.warn(`Ignoring unknown MQTT resource ${resource}`);
        return;
      }

      const value = parseLatestBooleanValue(payload, resource);
      const room = await this.roomsService.applyRealtimeFeatureState(
        parsedResource.roomKey,
        parsedResource.feature,
        value,
      );

      if (!room) {
        this.logger.warn(`No room matched MQTT resource ${resource}`);
        return;
      }

      this.roomsEventsService.emitRoomFeatureUpdated({
        room,
        feature: parsedResource.feature,
        value,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown realtime processing error';
      this.logger.error(`Failed to process MQTT message for topic ${topicName}: ${message}`);
    }
  }
}
