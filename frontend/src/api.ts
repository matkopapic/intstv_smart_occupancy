import type { AuthUser, LoginResponse, Reservation, Room, RoomFeatureCommand } from './types'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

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
    return apiRequest<Reservation[]>('/reservations/me', { token })
  },

  getRoomReservations(token: string, roomId: number, date: string) {
    return apiRequest<Reservation[]>(`/reservations/rooms/${roomId}?date=${date}`, { token })
  },

  createReservation(token: string, roomId: number, date: string, hour: number) {
    return apiRequest<Reservation>('/reservations', {
      token,
      method: 'POST',
      body: { roomId, date, hour },
    })
  },

  deleteReservation(token: string, reservationId: number) {
    return apiRequest<{ success: boolean }>(`/reservations/${reservationId}`, {
      token,
      method: 'DELETE',
    })
  },
}
