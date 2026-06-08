import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Reservation } from '../reservations/reservation.entity';
import { UsersModule } from '../users/users.module';
import { Room } from './room.entity';
import { RoomsController } from './rooms.controller';
import { RoomsDeviceControlService } from './rooms-device-control.service';
import { RoomsEventsService } from './rooms-events.service';
import { RoomsRealtimeService } from './rooms-realtime.service';
import { RoomsDeviceStatusService } from './rooms-device-status.service';
import { RoomsService } from './rooms.service';

@Module({
  imports: [TypeOrmModule.forFeature([Room, Reservation]), AuthModule, UsersModule],
  controllers: [RoomsController],
  providers: [
    RoomsService,
    RoomsDeviceControlService,
    RoomsDeviceStatusService,
    RoomsEventsService,
    RoomsRealtimeService,
  ],
  exports: [RoomsService],
})
export class RoomsModule {}
