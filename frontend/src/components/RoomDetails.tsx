import type { Reservation, Room, RoomFeatureCommand } from '../types'
import { formatReservationWindow, getTodayDateString } from '../utils/date'
import { FeatureSwitches } from './FeatureSwitches'
import { ReservationSlotPicker } from './ReservationSlotPicker'

type RoomDetailsProps = {
  room: Room | null
  todayReservations: Reservation[]
  selectedHour: number | null
  isSubmitting: boolean
  error: string | null
  onSelectHour: (hour: number) => void
  onReserve: () => Promise<void>
  onToggleFeature: (feature: RoomFeatureCommand, enabled: boolean) => Promise<void>
}

export function RoomDetails({
  room,
  todayReservations,
  selectedHour,
  isSubmitting,
  error,
  onSelectHour,
  onReserve,
  onToggleFeature,
}: RoomDetailsProps) {
  if (!room) {
    return (
      <section className="panel detail-panel empty-detail-panel">
        <h2>Select a room</h2>
        <p>Choose a room from the list to inspect its state or reserve a slot for today.</p>
      </section>
    )
  }

  return (
    <section className="panel detail-panel">
      <div className="detail-heading">
        <div>
          <div className="eyebrow">{room.integrationType} room</div>
          <h2>{room.name}</h2>
        </div>

        <div className="detail-statuses">
          <span className={`status-pill ${room.permissions.canControl ? 'status-pill-live' : ''}`}>
            {room.permissions.canControl ? 'Controls unlocked' : 'Reservation required'}
          </span>
          <span className="status-pill">Today {getTodayDateString()}</span>
        </div>
      </div>

      {room.activeReservation ? (
        <div className="info-banner">
          <strong>Active reservation</strong>
          <span>
            {formatReservationWindow(room.activeReservation.startAt, room.activeReservation.endAt)}
            {room.activeReservation.isOwnedByCurrentUser
              ? ' • Yours'
              : room.activeReservation.username
                ? ` • Reserved by ${room.activeReservation.username}`
                : ' • Reserved by another user'}
          </span>
        </div>
      ) : null}

      {room.permissions.canReadFeatures ? (
        <div className="detail-metrics">
          <article className="metric-card">
            <span className="metric-label">Occupancy count</span>
            <strong className="metric-value">
              {room.occupancyCount === null ? 'Unavailable' : room.occupancyCount}
            </strong>
          </article>
        </div>
      ) : null}

      {error ? <p className="feedback feedback-error">{error}</p> : null}

      {!room.permissions.canReadFeatures ? (
        <div className="info-banner">
          <strong>Device state hidden</strong>
          <span>Only admins or users with an active reservation can view live toggle states.</span>
        </div>
      ) : null}

      {room.permissions.canControl ? (
        <FeatureSwitches room={room} isSubmitting={isSubmitting} onToggle={onToggleFeature} />
      ) : (
        <ReservationSlotPicker
          reservations={todayReservations}
          selectedHour={selectedHour}
          isSubmitting={isSubmitting}
          onSelectHour={onSelectHour}
          onReserve={onReserve}
        />
      )}
    </section>
  )
}
