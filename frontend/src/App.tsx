import { useEffect, useState } from 'react'
import './App.css'
import { API_BASE_URL, api } from './api'
import { ActiveReservationsPanel } from './components/ActiveReservationsPanel'
import { DashboardHeader } from './components/DashboardHeader'
import { LoginForm } from './components/LoginForm'
import { RoomDetails } from './components/RoomDetails'
import { RoomList } from './components/RoomList'
import type { AuthUser, Reservation, Room, RoomFeatureCommand } from './types'
import { getTodayDateString, isReservationActive } from './utils/date'

const TOKEN_STORAGE_KEY = 'smart-occupancy-token'

function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY))
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [rooms, setRooms] = useState<Room[]>([])
  const [myReservations, setMyReservations] = useState<Reservation[]>([])
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null)
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null)
  const [todayReservations, setTodayReservations] = useState<Reservation[]>([])
  const [selectedHour, setSelectedHour] = useState<number | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  const [dashboardError, setDashboardError] = useState<string | null>(null)
  const [isBootstrapping, setIsBootstrapping] = useState(true)
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!token) {
      setCurrentUser(null)
      setRooms([])
      setMyReservations([])
      setSelectedRoomId(null)
      setSelectedRoom(null)
      setTodayReservations([])
      setIsBootstrapping(false)
      return
    }

    void bootstrapSession(token)
  }, [token])

  useEffect(() => {
    if (!token || selectedRoomId === null) {
      setSelectedRoom(null)
      setTodayReservations([])
      return
    }

    void loadSelectedRoom(token, selectedRoomId)
  }, [selectedRoomId, token])

  useEffect(() => {
    if (!token || !currentUser) {
      return
    }

    const eventSource = new EventSource(`${API_BASE_URL}/rooms/events?token=${encodeURIComponent(token)}`)

    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as {
          type: string
          room: Room
        }

        if (payload.type !== 'room.feature.updated') {
          return
        }

        setRooms((previousRooms) =>
          previousRooms.map((room) => (room.id === payload.room.id ? payload.room : room)),
        )
        setSelectedRoom((previousRoom) =>
          previousRoom && previousRoom.id === payload.room.id ? payload.room : previousRoom,
        )
      } catch {
        setDashboardError('Unable to process live room update')
      }
    }

    eventSource.onerror = () => {
      setDashboardError('Live room updates disconnected')
    }

    return () => {
      eventSource.close()
    }
  }, [currentUser, token])

  async function bootstrapSession(activeToken: string) {
    try {
      setIsBootstrapping(true)
      setDashboardError(null)
      const user = await api.getMe(activeToken)
      setCurrentUser(user)

      const [fetchedRooms, fetchedReservations] = await Promise.all([
        api.getRooms(activeToken),
        api.getMyReservations(activeToken),
      ])

      setRooms(fetchedRooms)
      setMyReservations(fetchedReservations)
      setSelectedRoomId(selectPreferredRoomId(fetchedRooms, fetchedReservations, user.id))
    } catch (error) {
      clearSession()
      setAuthError(error instanceof Error ? error.message : 'Unable to restore your session')
    } finally {
      setIsBootstrapping(false)
    }
  }

  async function loadSelectedRoom(activeToken: string, roomId: number) {
    try {
      setDashboardError(null)
      const [room, reservations] = await Promise.all([
        api.getRoom(activeToken, roomId),
        api.getRoomReservations(activeToken, roomId, getTodayDateString()),
      ])

      setSelectedRoom(room)
      setTodayReservations(reservations)
      setSelectedHour(pickFirstAvailableHour(reservations))
      setRooms((previousRooms) => previousRooms.map((item) => (item.id === room.id ? room : item)))
    } catch (error) {
      setDashboardError(error instanceof Error ? error.message : 'Unable to load room details')
    }
  }

  async function handleLogin(username: string, password: string) {
    try {
      setIsAuthenticating(true)
      setAuthError(null)
      const response = await api.login(username, password)

      localStorage.setItem(TOKEN_STORAGE_KEY, response.accessToken)
      setCurrentUser(response.user)
      setToken(response.accessToken)
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to sign in')
    } finally {
      setIsAuthenticating(false)
    }
  }

  function handleLogout() {
    clearSession()
  }

  async function handleReserve() {
    if (!token || !selectedRoom || selectedHour === null) {
      return
    }

    try {
      setIsSubmitting(true)
      setDashboardError(null)
      await api.createReservation(token, selectedRoom.id, getTodayDateString(), selectedHour)
      await refreshDashboard(token, selectedRoom.id)
    } catch (error) {
      setDashboardError(error instanceof Error ? error.message : 'Unable to reserve room')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleToggleFeature(feature: RoomFeatureCommand, enabled: boolean) {
    if (!token || !selectedRoom) {
      return
    }

    try {
      setIsSubmitting(true)
      setDashboardError(null)
      const updatedRoom = await api.updateRoomFeature(token, selectedRoom.id, feature, enabled)
      setSelectedRoom(updatedRoom)
      setRooms((previousRooms) =>
        previousRooms.map((room) => (room.id === updatedRoom.id ? updatedRoom : room)),
      )
    } catch (error) {
      setDashboardError(error instanceof Error ? error.message : 'Unable to update room feature')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function refreshDashboard(activeToken: string, roomId: number | null) {
    const [fetchedRooms, fetchedReservations] = await Promise.all([
      api.getRooms(activeToken),
      api.getMyReservations(activeToken),
    ])

    setRooms(fetchedRooms)
    setMyReservations(fetchedReservations)

    const preferredRoomId = roomId ?? selectPreferredRoomId(fetchedRooms, fetchedReservations, currentUser?.id)
    setSelectedRoomId(preferredRoomId)

    if (preferredRoomId !== null) {
      const [room, reservations] = await Promise.all([
        api.getRoom(activeToken, preferredRoomId),
        api.getRoomReservations(activeToken, preferredRoomId, getTodayDateString()),
      ])

      setSelectedRoom(room)
      setTodayReservations(reservations)
      setSelectedHour(pickFirstAvailableHour(reservations))
      setRooms((previousRooms) => previousRooms.map((item) => (item.id === room.id ? room : item)))
    }
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken(null)
    setCurrentUser(null)
    setRooms([])
    setMyReservations([])
    setSelectedRoomId(null)
    setSelectedRoom(null)
    setTodayReservations([])
  }

  const activeReservations = myReservations.filter((reservation) => isReservationActive(reservation))

  if (!token || !currentUser) {
    return <LoginForm isSubmitting={isAuthenticating || isBootstrapping} error={authError} onSubmit={handleLogin} />
  }

  return (
    <main className="app-shell">
      <DashboardHeader user={currentUser} onLogout={handleLogout} />

      <div className="dashboard-grid">
        <aside className="dashboard-sidebar">
          <ActiveReservationsPanel
            reservations={activeReservations}
            rooms={rooms}
            selectedRoomId={selectedRoomId}
            onSelectRoom={setSelectedRoomId}
          />

          <RoomList rooms={rooms} selectedRoomId={selectedRoomId} onSelect={setSelectedRoomId} />
        </aside>

        <RoomDetails
          room={selectedRoom}
          todayReservations={todayReservations}
          selectedHour={selectedHour}
          isSubmitting={isSubmitting}
          error={dashboardError}
          onSelectHour={setSelectedHour}
          onReserve={handleReserve}
          onToggleFeature={handleToggleFeature}
        />
      </div>
    </main>
  )
}

function selectPreferredRoomId(
  rooms: Room[],
  reservations: Reservation[],
  currentUserId?: number,
) {
  const activeReservation = reservations.find((reservation) => {
    if (!isReservationActive(reservation)) {
      return false
    }

    return currentUserId === undefined || reservation.userId === currentUserId
  })

  if (activeReservation) {
    return activeReservation.roomId
  }

  return rooms[0]?.id ?? null
}

function pickFirstAvailableHour(reservations: Reservation[]) {
  for (let hour = 0; hour <= 23; hour += 1) {
    const occupied = reservations.some((reservation) => reservation.hour === hour)

    if (!occupied) {
      return hour
    }
  }

  return null
}

export default App
