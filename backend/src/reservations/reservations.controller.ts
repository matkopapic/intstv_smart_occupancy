import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtUser } from '../auth/auth.types';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { RoomReservationsQueryDto } from './dto/room-reservations-query.dto';
import { ReservationsService } from './reservations.service';

@Controller('reservations')
@UseGuards(JwtAuthGuard)
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  async create(
    @Body() createReservationDto: CreateReservationDto,
    @Request() request: ExpressRequest & { user: JwtUser },
  ) {
    const reservation = await this.reservationsService.create(createReservationDto, request.user);
    return this.reservationsService.toResponse(reservation);
  }

  @Get('me')
  async listMine(@Request() request: ExpressRequest & { user: JwtUser }) {
    const reservations = await this.reservationsService.listForUser(request.user.sub);
    return reservations.map((reservation) => this.reservationsService.toResponse(reservation));
  }

  @Get('rooms/:roomId')
  async listForRoomDate(
    @Param('roomId', ParseIntPipe) roomId: number,
    @Query() query: RoomReservationsQueryDto,
  ) {
    const reservations = await this.reservationsService.listForRoomDate(
      roomId,
      query.startAt,
      query.endAt,
    );
    return reservations.map((reservation) => this.reservationsService.toResponse(reservation));
  }

  @Delete(':id')
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() request: ExpressRequest & { user: JwtUser },
  ) {
    await this.reservationsService.remove(id, request.user);
    return { success: true };
  }
}
