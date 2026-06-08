import { Injectable } from '@nestjs/common';
import { Subject } from 'rxjs';
import { Room } from './room.entity';
import { RoomFeature } from './room-feature.enum';

export type RoomFeatureUpdatedEvent = {
  room: Room;
  feature: RoomFeature;
  value: boolean;
};

@Injectable()
export class RoomsEventsService {
  private readonly roomUpdatesSubject = new Subject<RoomFeatureUpdatedEvent>();

  emitRoomFeatureUpdated(event: RoomFeatureUpdatedEvent) {
    this.roomUpdatesSubject.next(event);
  }

  observeRoomFeatureUpdates() {
    return this.roomUpdatesSubject.asObservable();
  }
}
