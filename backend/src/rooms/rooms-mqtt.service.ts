import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { connect, MqttClient } from 'mqtt';
import { RoomFeature } from './room-feature.enum';
import { Room } from './room.entity';

const ROOM_FEATURE_TOPIC_MAP: Record<RoomFeature, string> = {
  [RoomFeature.COFFEE_MACHINE]: 'in/coffee_command',
  [RoomFeature.LIGHTS]: 'in/light_command',
  [RoomFeature.BLINDS]: 'in/blinds_command',
  [RoomFeature.ALARM]: 'in/alarm_command',
  [RoomFeature.DOOR_LOCK]: 'in/lock_command',
};

@Injectable()
export class RoomsMqttService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RoomsMqttService.name);
  private client: MqttClient | null = null;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    if (!this.isEnabled()) {
      this.logger.log('MQTT disabled, skipping broker connection');
      return;
    }

    const brokerUrl = this.configService.getOrThrow<string>('MQTT_BROKER_URL');
    const clientId = this.configService.getOrThrow<string>('MQTT_CLIENT_ID');

    this.client = connect(brokerUrl, {
      clientId,
      username: this.configService.getOrThrow<string>('MQTT_USERNAME'),
      password: this.configService.getOrThrow<string>('MQTT_PASSWORD'),
      reconnectPeriod: 5000,
      connectTimeout: 10000,
    });

    this.client.on('connect', () => {
      this.logger.log(`Connected to MQTT broker at ${brokerUrl}`);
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

  async publishFeatureToggle(room: Room, feature: RoomFeature, enabled: boolean): Promise<void> {
    const topic = this.buildTopic(room.mqttRoomKey ?? room.slug, feature);
    const payload = JSON.stringify({
      roomKey: room.mqttRoomKey ?? room.slug,
      feature,
      enabled,
      requestedAt: new Date().toISOString(),
    });

    if (!this.isEnabled()) {
      this.logger.log(`MQTT publish skipped (disabled) topic=${topic} payload=${payload}`);
      return;
    }

    if (!this.client || !this.client.connected) {
      this.logger.warn(`MQTT client not connected, publish skipped topic=${topic}`);
      return;
    }

    await new Promise<void>((resolve, reject) => {
      this.client?.publish(topic, payload, { qos: 1 }, (error?: Error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    this.logger.log(`MQTT publish topic=${topic} payload=${payload}`);
  }

  private buildTopic(roomKey: string, feature: RoomFeature): string {
    const prefix = this.configService.getOrThrow<string>('MQTT_TOPIC_PREFIX');
    return `${prefix}/${ROOM_FEATURE_TOPIC_MAP[feature]}`;
  }

  private isEnabled(): boolean {
    return this.configService.getOrThrow<string>('MQTT_ENABLED') === 'true';
  }
}
