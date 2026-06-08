import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ROOM_FEATURE_COLUMN_MAP,
  RoomFeature,
  RoomFeatureState,
} from './room-feature.enum';
import { RoomsDeviceControlService } from './rooms-device-control.service';
import { RoomsDeviceStatusService } from './rooms-device-status.service';
import { Room } from './room.entity';
import { RoomIntegrationType } from './room-integration-type.enum';

type CreateRoomInput = {
  name: string;
  slug: string;
  integrationType: RoomIntegrationType;
  mqttRoomKey: string | null;
} & RoomFeatureState;

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room)
    private readonly roomsRepository: Repository<Room>,
    private readonly roomsDeviceControlService: RoomsDeviceControlService,
    private readonly roomsDeviceStatusService: RoomsDeviceStatusService,
  ) {}

  async findAll(): Promise<Room[]> {
    const rooms = await this.roomsRepository.find({ order: { id: 'ASC' } });
    return Promise.all(rooms.map((room) => this.refreshRoomStatus(room)));
  }

  async findById(id: number): Promise<Room> {
    const room = await this.roomsRepository.findOne({ where: { id } });

    if (!room) {
      throw new NotFoundException(`Room ${id} not found`);
    }

    return this.refreshRoomStatus(room);
  }

  findBySlug(slug: string): Promise<Room | null> {
    return this.roomsRepository.findOne({ where: { slug } });
  }

  async create(input: CreateRoomInput): Promise<Room> {
    const room = this.roomsRepository.create(input);
    return this.roomsRepository.save(room);
  }

  async updateFeature(id: number, feature: RoomFeature, enabled: boolean): Promise<Room> {
    const room = await this.findById(id);
    return this.updateFeatureForRoom(room, feature, enabled);
  }

  private async updateFeatureForRoom(
    room: Room,
    feature: RoomFeature,
    enabled: boolean,
  ): Promise<Room> {
    const column = ROOM_FEATURE_COLUMN_MAP[feature];

    if (room.integrationType === RoomIntegrationType.REAL) {
      await this.roomsDeviceControlService.setFeatureState(room, feature, enabled);
      room[column] = await this.roomsDeviceStatusService.getFeatureState(room, feature);
      return this.roomsRepository.save(room);
    }

    room[column] = enabled;

    return this.roomsRepository.save(room);
  }

  private async refreshRoomStatus(room: Room): Promise<Room> {
    if (room.integrationType !== RoomIntegrationType.REAL) {
      return room;
    }

    const featureStates = await this.roomsDeviceStatusService.getRoomFeatureStates(room);

    room.coffeeMachineEnabled = featureStates.coffeeMachineEnabled;
    room.lightsEnabled = featureStates.lightsEnabled;
    room.blindsEnabled = featureStates.blindsEnabled;
    room.alarmEnabled = featureStates.alarmEnabled;
    room.doorLockEnabled = featureStates.doorLockEnabled;

    return this.roomsRepository.save(room);
  }

  toResponse(room: Room) {
    return {
      id: room.id,
      name: room.name,
      slug: room.slug,
      integrationType: room.integrationType,
      mqttRoomKey: room.mqttRoomKey,
      features: {
        coffeeMachineEnabled: room.coffeeMachineEnabled,
        lightsEnabled: room.lightsEnabled,
        blindsEnabled: room.blindsEnabled,
        alarmEnabled: room.alarmEnabled,
        doorLockEnabled: room.doorLockEnabled,
      },
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
    };
  }
}
