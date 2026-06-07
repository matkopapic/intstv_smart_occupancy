import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Room } from './room.entity';
import { RoomsController } from './rooms.controller';
import { RoomsMqttService } from './rooms-mqtt.service';
import { RoomsService } from './rooms.service';

@Module({
  imports: [TypeOrmModule.forFeature([Room]), AuthModule],
  controllers: [RoomsController],
  providers: [RoomsService, RoomsMqttService],
  exports: [RoomsService],
})
export class RoomsModule {}
