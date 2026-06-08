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
  [RoomFeature.COFFEE_MACHINE]: 'coffee_machine',
  [RoomFeature.LIGHTS]: 'light',
  [RoomFeature.BLINDS]: 'blinds',
  [RoomFeature.ALARM]: 'alarm',
  [RoomFeature.DOOR_LOCK]: 'door_lock',
};

export type RoomFeatureState = {
  coffeeMachineEnabled: boolean;
  lightsEnabled: boolean;
  blindsEnabled: boolean;
  alarmEnabled: boolean;
  doorLockEnabled: boolean;
};
