export type UserRole = 'admin' | 'user'

export type AuthUser = {
  id: number
  username: string
  role: UserRole
}

export type LoginResponse = {
  accessToken: string
  user: AuthUser
}

export type RoomFeatureKey =
  | 'coffeeMachineEnabled'
  | 'lightsEnabled'
  | 'blindsEnabled'
  | 'alarmEnabled'
  | 'doorLockEnabled'

export type RoomFeatureCommand =
  | 'coffeeMachine'
  | 'lights'
  | 'blinds'
  | 'alarm'
  | 'doorLock'

export type RoomFeatures = Record<RoomFeatureKey, boolean>

export type ActiveReservationInfo = {
  id: number
  userId: number
  username: string | null
  startAt: string
  endAt: string
  isOwnedByCurrentUser: boolean
}

export type Room = {
  id: number
  name: string
  slug: string
  integrationType: 'real' | 'virtual'
  mqttRoomKey: string | null
  occupancyCount: number | null
  features: RoomFeatures | null
  permissions: {
    canControl: boolean
    canReadFeatures: boolean
  }
  activeReservation: ActiveReservationInfo | null
  createdAt: string
  updatedAt: string
}

export type Reservation = {
  id: number
  roomId: number
  userId: number
  date: string
  hour: number
  startAt: string
  endAt: string
  createdAt: string
}
