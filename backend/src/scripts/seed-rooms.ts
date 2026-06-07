import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { RoomFeatureState } from '../rooms/room-feature.enum';
import { RoomIntegrationType } from '../rooms/room-integration-type.enum';
import { RoomsService } from '../rooms/rooms.service';

type SeedRoom = {
  name: string;
  slug: string;
  integrationType: RoomIntegrationType;
  mqttRoomKey: string | null;
} & RoomFeatureState;

const defaultFeatures: RoomFeatureState = {
  coffeeMachineEnabled: false,
  lightsEnabled: false,
  blindsEnabled: false,
  alarmEnabled: true,
  doorLockEnabled: true,
};

async function seedRoom(roomsService: RoomsService, room: SeedRoom, logger: Logger) {
  const existingRoom = await roomsService.findBySlug(room.slug);

  if (existingRoom) {
    logger.log(`Skipping existing room: ${room.name}`);
    return;
  }

  await roomsService.create(room);
  logger.log(`Seeded room: ${room.name}`);
}

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const logger = new Logger('SeedRooms');

  try {
    const roomsService = app.get(RoomsService);

    const rooms: SeedRoom[] = [
      {
        name: 'Room A',
        slug: 'room-a',
        integrationType: RoomIntegrationType.REAL,
        mqttRoomKey: 'room-a',
        ...defaultFeatures,
      },
      {
        name: 'Room B',
        slug: 'room-b',
        integrationType: RoomIntegrationType.VIRTUAL,
        mqttRoomKey: null,
        ...defaultFeatures,
      },
      {
        name: 'Room C',
        slug: 'room-c',
        integrationType: RoomIntegrationType.VIRTUAL,
        mqttRoomKey: null,
        ...defaultFeatures,
      },
      {
        name: 'Room D',
        slug: 'room-d',
        integrationType: RoomIntegrationType.VIRTUAL,
        mqttRoomKey: null,
        ...defaultFeatures,
      },
    ];

    for (const room of rooms) {
      await seedRoom(roomsService, room, logger);
    }
  } finally {
    await app.close();
  }
}

void bootstrap();
