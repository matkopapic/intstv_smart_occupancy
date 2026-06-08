export enum RoomFeature {
  COFFEE_MACHINE = 'coffeeMachine',
  LIGHTS = 'lights',
  BLINDS = 'blinds',
  ALARM = 'alarm',
  DOOR_LOCK = 'doorLock',
}

export const ROOM_FEATURE_COLUMN_MAP: Record<RoomFeature, keyof RoomFeatureState> = {
  [RoomFeature.COFFEE_MACHINE]: 'coffeeMachineEnabled',
  [RoomFeature.LIGHTS]: 'lightsEnabled',
  [RoomFeature.BLINDS]: 'blindsEnabled',
  [RoomFeature.ALARM]: 'alarmEnabled',
  [RoomFeature.DOOR_LOCK]: 'doorLockEnabled',
};

export const ROOM_FEATURE_RESOURCE_MAP: Record<RoomFeature, string> = {
  [RoomFeature.COFFEE_MACHINE]: 'coffee',
  [RoomFeature.LIGHTS]: 'light',
  [RoomFeature.BLINDS]: 'blinds',
  [RoomFeature.ALARM]: 'alarm',
  [RoomFeature.DOOR_LOCK]: 'lock',
};

export function buildRoomFeatureResource(roomName: string, feature: RoomFeature): string {
  const roomKey = roomName.replace(/\s+/g, '');
  return `${roomKey}_${ROOM_FEATURE_RESOURCE_MAP[feature]}_command`;
}

export function parseRoomFeatureResource(
  resource: string,
): { roomKey: string; feature: RoomFeature } | null {
  for (const feature of Object.values(RoomFeature)) {
    const suffix = `_${ROOM_FEATURE_RESOURCE_MAP[feature]}_command`;

    if (resource.endsWith(suffix)) {
      return {
        roomKey: resource.slice(0, -suffix.length),
        feature,
      };
    }
  }

  return null;
}

export type RoomFeatureState = {
  coffeeMachineEnabled: boolean;
  lightsEnabled: boolean;
  blindsEnabled: boolean;
  alarmEnabled: boolean;
  doorLockEnabled: boolean;
};
