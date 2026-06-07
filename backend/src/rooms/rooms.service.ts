import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ROOM_FEATURE_COLUMN_MAP,
  RoomFeature,
  RoomFeatureState,
} from './room-feature.enum';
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
  ) {}

  findAll(): Promise<Room[]> {
    return this.roomsRepository.find({ order: { id: 'ASC' } });
  }

  async findById(id: number): Promise<Room> {
    const room = await this.roomsRepository.findOne({ where: { id } });

    if (!room) {
      throw new NotFoundException(`Room ${id} not found`);
    }

    return room;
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
    const column = ROOM_FEATURE_COLUMN_MAP[feature];

    room[column] = enabled;

    if (room.integrationType === RoomIntegrationType.REAL) {
      return this.roomsRepository.save(room);
    }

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
