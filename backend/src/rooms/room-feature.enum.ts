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

export type RoomFeatureState = {
  coffeeMachineEnabled: boolean;
  lightsEnabled: boolean;
  blindsEnabled: boolean;
  alarmEnabled: boolean;
  doorLockEnabled: boolean;
};
