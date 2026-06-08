import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '../users/user-role.enum';
import { UpdateRoomFeatureDto } from './dto/update-room-feature.dto';
import { RoomsService } from './rooms.service';

@Controller('rooms')
@UseGuards(JwtAuthGuard)
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get()
  async findAll() {
    const rooms = await this.roomsService.findAll();
    return rooms.map((room) => this.roomsService.toResponse(room));
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const room = await this.roomsService.findById(id);
    return this.roomsService.toResponse(room);
  }

  @Patch(':id/features')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async updateFeature(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateRoomFeatureDto: UpdateRoomFeatureDto,
  ) {
    const room = await this.roomsService.updateFeature(
      id,
      updateRoomFeatureDto.feature,
      updateRoomFeatureDto.enabled,
    );

    return this.roomsService.toResponse(room);
  }
}
