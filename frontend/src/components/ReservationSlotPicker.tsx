import type { Reservation } from '../types'
import { getSlotLabel, getTodayReservationSlots, isSlotReserved } from '../utils/date'

type ReservationSlotPickerProps = {
  reservations: Reservation[]
  selectedHour: number | null
  isSubmitting: boolean
  onSelectHour: (hour: number) => void
  onReserve: () => Promise<void>
}

export function ReservationSlotPicker({
  reservations,
  selectedHour,
  isSubmitting,
  onSelectHour,
  onReserve,
}: ReservationSlotPickerProps) {
  const slots = getTodayReservationSlots()

  return (
    <div className="reservation-slot-panel">
      <div className="panel-header">
        <h3>Reserve for today</h3>
        <span className="panel-meta">Hourly slots only</span>
      </div>

      <label className="field">
        <span>Choose a time</span>
        <select
          value={selectedHour ?? ''}
          onChange={(event) => onSelectHour(Number(event.target.value))}
        >
          <option value="" disabled>
            Select a slot
          </option>
          {slots.map((hour) => {
            const reserved = isSlotReserved(reservations, hour)

            return (
              <option key={hour} value={hour} disabled={reserved}>
                {getSlotLabel(hour)} {reserved ? '(Reserved)' : ''}
              </option>
            )
          })}
        </select>
      </label>

      <div className="slot-grid">
        {slots.map((hour) => {
          const reserved = isSlotReserved(reservations, hour)
          const selected = selectedHour === hour

          return (
            <button
              type="button"
              key={hour}
              className={`slot-pill ${reserved ? 'slot-pill-reserved' : ''} ${selected ? 'slot-pill-selected' : ''}`}
              onClick={() => onSelectHour(hour)}
              disabled={reserved}
            >
              {getSlotLabel(hour)}
            </button>
          )
        })}
      </div>

      <button
        className="primary-button"
        type="button"
        onClick={() => void onReserve()}
        disabled={isSubmitting || selectedHour === null}
      >
        {isSubmitting ? 'Reserving...' : 'Reserve slot'}
      </button>
    </div>
  )
}
