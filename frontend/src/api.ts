import type { AuthUser, LoginResponse, Reservation, Room, RoomFeatureCommand } from './types'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

type ReservationResponse = Omit<Reservation, 'date' | 'hour'>

type ApiOptions = {
  token?: string | null
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
}

async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  if (!response.ok) {
    const message = await readErrorMessage(response)
    throw new Error(message)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { message?: string | string[] }

    if (Array.isArray(data.message)) {
      return data.message.join(', ')
    }

    return data.message ?? `Request failed with status ${response.status}`
  } catch {
    return `Request failed with status ${response.status}`
  }
}

export const api = {
  login(username: string, password: string) {
    return apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: { username, password },
    })
  },

  getMe(token: string) {
    return apiRequest<AuthUser>('/auth/me', { token })
  },

  getRooms(token: string) {
    return apiRequest<Room[]>('/rooms', { token })
  },

  getRoom(token: string, roomId: number) {
    return apiRequest<Room>(`/rooms/${roomId}`, { token })
  },

  updateRoomFeature(
    token: string,
    roomId: number,
    feature: RoomFeatureCommand,
    enabled: boolean,
  ) {
    return apiRequest<Room>(`/rooms/${roomId}/features`, {
      token,
      method: 'PATCH',
      body: { feature, enabled },
    })
  },

  getMyReservations(token: string) {
    return apiRequest<ReservationResponse[]>('/reservations/me', { token }).then((reservations) =>
      reservations.map(normalizeReservation),
    )
  },

  getRoomReservations(token: string, roomId: number, date: string) {
    const { startAt, endAt } = toLocalDayRange(date)
    const query = new URLSearchParams({ startAt, endAt }).toString()

    return apiRequest<ReservationResponse[]>(`/reservations/rooms/${roomId}?${query}`, { token }).then(
      (reservations) => reservations.map(normalizeReservation),
    )
  },

  createReservation(token: string, roomId: number, date: string, hour: number) {
    const startAt = toLocalHourStart(date, hour)

    return apiRequest<ReservationResponse>('/reservations', {
      token,
      method: 'POST',
      body: { roomId, startAt },
    }).then(normalizeReservation)
  },

  deleteReservation(token: string, reservationId: number) {
    return apiRequest<{ success: boolean }>(`/reservations/${reservationId}`, {
      token,
      method: 'DELETE',
    })
  },
}

function normalizeReservation(reservation: ReservationResponse): Reservation {
  const startAt = new Date(reservation.startAt)

  return {
    ...reservation,
    date: toLocalDateString(startAt),
    hour: startAt.getHours(),
  }
}

function toLocalDayRange(date: string) {
  const startOfDay = parseLocalDate(date)
  const startOfNextDay = new Date(startOfDay)
  startOfNextDay.setDate(startOfNextDay.getDate() + 1)

  return {
    startAt: startOfDay.toISOString(),
    endAt: startOfNextDay.toISOString(),
  }
}

function toLocalHourStart(date: string, hour: number) {
  const startAt = parseLocalDate(date)
  startAt.setHours(hour, 0, 0, 0)
  return startAt.toISOString()
}

function parseLocalDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function toLocalDateString(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}
