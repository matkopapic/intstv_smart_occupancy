import type { Reservation, Room } from '../types'
import { formatReservationWindow } from '../utils/date'

type ActiveReservationsPanelProps = {
  reservations: Reservation[]
  rooms: Room[]
  selectedRoomId: number | null
  onSelectRoom: (roomId: number) => void
}

export function ActiveReservationsPanel({
  reservations,
  rooms,
  selectedRoomId,
  onSelectRoom,
}: ActiveReservationsPanelProps) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Active reservations</h2>
        <span className="panel-meta">{reservations.length} active</span>
      </div>

      {reservations.length === 0 ? (
        <p className="empty-state">No active reservations yet. Reserve a room for today to unlock controls.</p>
      ) : (
        <div className="stacked-list">
          {reservations.map((reservation) => {
            const room = rooms.find((candidate) => candidate.id === reservation.roomId)

            return (
              <button
                key={reservation.id}
                type="button"
                className={`reservation-card ${selectedRoomId === reservation.roomId ? 'reservation-card-selected' : ''}`}
                onClick={() => onSelectRoom(reservation.roomId)}
              >
                <strong>{room?.name ?? `Room ${reservation.roomId}`}</strong>
                <span>{formatReservationWindow(reservation.startAt, reservation.endAt)}</span>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
