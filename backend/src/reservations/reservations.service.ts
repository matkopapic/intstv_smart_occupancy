import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { JwtUser } from '../auth/auth.types';
import { RoomsService } from '../rooms/rooms.service';
import { UserRole } from '../users/user-role.enum';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { Reservation } from './reservation.entity';

type ReservationSlot = {
  startAt: Date;
  endAt: Date;
};

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private readonly reservationsRepository: Repository<Reservation>,
    private readonly roomsService: RoomsService,
  ) {}

  async create(createReservationDto: CreateReservationDto, user: JwtUser): Promise<Reservation> {
    await this.roomsService.findById(createReservationDto.roomId);

    const slot = this.toSlot(createReservationDto.date, createReservationDto.hour);

    const existingReservation = await this.reservationsRepository.findOne({
      where: {
        roomId: createReservationDto.roomId,
        startAt: slot.startAt,
      },
    });

    if (existingReservation) {
      throw new ConflictException('This room is already reserved for that time slot');
    }

    const reservation = this.reservationsRepository.create({
      roomId: createReservationDto.roomId,
      userId: user.sub,
      startAt: slot.startAt,
      endAt: slot.endAt,
    });

    try {
      return await this.reservationsRepository.save(reservation);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('This room is already reserved for that time slot');
      }

      throw error;
    }
  }

  listForUser(userId: number): Promise<Reservation[]> {
    return this.reservationsRepository.find({
      where: { userId },
      order: { startAt: 'ASC' },
    });
  }

  async listForRoomDate(roomId: number, date: string): Promise<Reservation[]> {
    await this.roomsService.findById(roomId);

    const dayRange = this.toDayRange(date);

    return this.reservationsRepository
      .createQueryBuilder('reservation')
      .where('reservation.roomId = :roomId', { roomId })
      .andWhere('reservation.startAt >= :startOfDay', { startOfDay: dayRange.startOfDay })
      .andWhere('reservation.startAt < :startOfNextDay', {
        startOfNextDay: dayRange.startOfNextDay,
      })
      .orderBy('reservation.startAt', 'ASC')
      .getMany();
  }

  async remove(reservationId: number, user: JwtUser): Promise<void> {
    const reservation = await this.reservationsRepository.findOne({
      where: { id: reservationId },
    });

    if (!reservation) {
      throw new NotFoundException(`Reservation ${reservationId} not found`);
    }

    const canDelete = user.role === UserRole.ADMIN || reservation.userId === user.sub;

    if (!canDelete) {
      throw new ForbiddenException('You can only cancel your own reservations');
    }

    await this.reservationsRepository.remove(reservation);
  }

  toResponse(reservation: Reservation) {
    return {
      id: reservation.id,
      roomId: reservation.roomId,
      userId: reservation.userId,
      date: this.toDateString(reservation.startAt),
      hour: reservation.startAt.getHours(),
      startAt: reservation.startAt,
      endAt: reservation.endAt,
      createdAt: reservation.createdAt,
    };
  }

  private toSlot(date: string, hour: number): ReservationSlot {
    const [year, month, day] = date.split('-').map(Number);
    const startAt = new Date(year, month - 1, day, hour, 0, 0, 0);
    const endAt = new Date(year, month - 1, day, hour + 1, 0, 0, 0);

    return { startAt, endAt };
  }

  private toDayRange(date: string) {
    const [year, month, day] = date.split('-').map(Number);
    const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
    const startOfNextDay = new Date(year, month - 1, day + 1, 0, 0, 0, 0);

    return { startOfDay, startOfNextDay };
  }

  private toDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof QueryFailedError &&
      typeof error.message === 'string' &&
      error.message.includes('UNIQUE constraint failed')
    );
  }
}
