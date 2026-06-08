import {
  Body,
  Controller,
  Get,
  MessageEvent,
  Param,
  ParseIntPipe,
  Patch,
  Request,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { Observable, filter, from, map, mergeMap } from 'rxjs';
import { JwtUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateRoomFeatureDto } from './dto/update-room-feature.dto';
import { RoomsEventsService } from './rooms-events.service';
import { RoomsService } from './rooms.service';

@Controller('rooms')
@UseGuards(JwtAuthGuard)
export class RoomsController {
  constructor(
    private readonly roomsService: RoomsService,
    private readonly roomsEventsService: RoomsEventsService,
  ) {}

  @Get()
  async findAll(@Request() request: ExpressRequest & { user: JwtUser }) {
    const rooms = await this.roomsService.findAll();
    return this.roomsService.buildRoomResponses(rooms, request.user);
  }

  @Sse('events')
  events(@Request() request: ExpressRequest & { user: JwtUser }): Observable<MessageEvent> {
    return this.roomsEventsService.observeRoomFeatureUpdates().pipe(
      mergeMap((event) => from(this.roomsService.buildRoomResponse(event.room, request.user)).pipe(
        map((room) => ({ event, room })),
      )),
      filter(({ room }) => room.permissions.canReadFeatures),
      map(({ event, room }) => ({
        data: {
          type: 'room.feature.updated',
          room,
          feature: event.feature,
          value: event.value,
        },
      })),
    );
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() request: ExpressRequest & { user: JwtUser },
  ) {
    const room = await this.roomsService.findById(id);
    return this.roomsService.buildRoomResponse(room, request.user);
  }

  @Patch(':id/features')
  async updateFeature(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateRoomFeatureDto: UpdateRoomFeatureDto,
    @Request() request: ExpressRequest & { user: JwtUser },
  ) {
    const room = await this.roomsService.updateFeature(
      id,
      updateRoomFeatureDto.feature,
      updateRoomFeatureDto.enabled,
      request.user,
    );

    return this.roomsService.buildRoomResponse(room, request.user);
  }
}
