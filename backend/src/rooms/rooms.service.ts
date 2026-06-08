import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtUser } from '../auth/auth.types';
import { Reservation } from '../reservations/reservation.entity';
import {
  ROOM_FEATURE_COLUMN_MAP,
  RoomFeature,
  RoomFeatureState,
} from './room-feature.enum';
import { RoomsDeviceControlService } from './rooms-device-control.service';
import { RoomsDeviceStatusService } from './rooms-device-status.service';
import { Room } from './room.entity';
import { RoomIntegrationType } from './room-integration-type.enum';
import { UserRole } from '../users/user-role.enum';
import { UsersService } from '../users/users.service';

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
    @InjectRepository(Reservation)
    private readonly reservationsRepository: Repository<Reservation>,
    private readonly usersService: UsersService,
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

  async applyRealtimeFeatureState(
    roomKey: string,
    feature: RoomFeature,
    enabled: boolean,
  ): Promise<Room | null> {
    const room = await this.findByRealtimeRoomKey(roomKey);

    if (!room) {
      return null;
    }

    const column = ROOM_FEATURE_COLUMN_MAP[feature];
    room[column] = enabled;

    return this.roomsRepository.save(room);
  }

  async create(input: CreateRoomInput): Promise<Room> {
    const room = this.roomsRepository.create(input);
    return this.roomsRepository.save(room);
  }

  async updateFeature(
    id: number,
    feature: RoomFeature,
    enabled: boolean,
    user: JwtUser,
  ): Promise<Room> {
    const room = await this.findById(id);
    const canControl = await this.canUserControlRoom(room.id, user);

    if (!canControl) {
      throw new ForbiddenException('You can only control rooms you currently reserved');
    }

    return this.updateFeatureForRoom(room, feature, enabled);
  }

  async buildRoomResponses(rooms: Room[], user: JwtUser) {
    return Promise.all(rooms.map((room) => this.buildRoomResponse(room, user)));
  }

  async buildRoomResponse(room: Room, user: JwtUser) {
    const activeReservation = await this.findActiveReservationForRoom(room.id);
    const canControl =
      user.role === UserRole.ADMIN ||
      (activeReservation !== null && activeReservation.userId === user.sub);
    const canReadFeatures = user.role === UserRole.ADMIN || canControl;
    const activeReservationUser =
      activeReservation && user.role === UserRole.ADMIN
        ? await this.usersService.findById(activeReservation.userId)
        : null;

    return {
      id: room.id,
      name: room.name,
      slug: room.slug,
      integrationType: room.integrationType,
      mqttRoomKey: room.mqttRoomKey,
      occupancyCount: canReadFeatures ? room.occupancyCount : null,
      features: canReadFeatures
        ? {
            coffeeMachineEnabled: room.coffeeMachineEnabled,
            lightsEnabled: room.lightsEnabled,
            blindsEnabled: room.blindsEnabled,
            alarmEnabled: room.alarmEnabled,
            doorLockEnabled: room.doorLockEnabled,
          }
        : null,
      permissions: {
        canControl,
        canReadFeatures,
      },
      activeReservation: activeReservation
        ? {
            id: activeReservation.id,
            userId: activeReservation.userId,
            username: activeReservationUser?.username ?? null,
            startAt: activeReservation.startAt,
            endAt: activeReservation.endAt,
            isOwnedByCurrentUser: activeReservation.userId === user.sub,
          }
        : null,
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
    };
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
    const occupancyCount = await this.roomsDeviceStatusService.getOccupancyCount(room);

    room.coffeeMachineEnabled = featureStates.coffeeMachineEnabled;
    room.lightsEnabled = featureStates.lightsEnabled;
    room.blindsEnabled = featureStates.blindsEnabled;
    room.alarmEnabled = featureStates.alarmEnabled;
    room.doorLockEnabled = featureStates.doorLockEnabled;
    room.occupancyCount = occupancyCount;

    return this.roomsRepository.save(room);
  }

  private async canUserControlRoom(roomId: number, user: JwtUser): Promise<boolean> {
    if (user.role === UserRole.ADMIN) {
      return true;
    }

    const activeReservation = await this.findActiveReservationForRoom(roomId);
    return activeReservation?.userId === user.sub;
  }

  private findActiveReservationForRoom(roomId: number): Promise<Reservation | null> {
    const now = new Date();

    return this.reservationsRepository
      .createQueryBuilder('reservation')
      .where('reservation.roomId = :roomId', { roomId })
      .andWhere('reservation.startAt <= :now', { now })
      .andWhere('reservation.endAt > :now', { now })
      .orderBy('reservation.startAt', 'DESC')
      .getOne();
  }

  private async findByRealtimeRoomKey(roomKey: string): Promise<Room | null> {
    const rooms = await this.roomsRepository.find();

    return (
      rooms.find((room) => room.name.replace(/\s+/g, '') === roomKey) ?? null
    );
  }
}
