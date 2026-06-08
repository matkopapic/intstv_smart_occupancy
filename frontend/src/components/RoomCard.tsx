import type { Room } from '../types'

type RoomCardProps = {
  room: Room
  isSelected: boolean
  onSelect: (roomId: number) => void
}

export function RoomCard({ room, isSelected, onSelect }: RoomCardProps) {
  return (
    <button
      type="button"
      className={`room-card ${isSelected ? 'room-card-selected' : ''}`}
      onClick={() => onSelect(room.id)}
    >
      <div className="room-card-topline">
        <strong>{room.name}</strong>
        <span className={`room-badge room-badge-${room.integrationType}`}>{room.integrationType}</span>
      </div>

      <div className="room-card-status-row">
        <span className={`status-pill ${room.permissions.canControl ? 'status-pill-live' : ''}`}>
          {room.permissions.canControl ? 'You can control now' : 'Reservation required'}
        </span>

        <span className={`status-pill ${room.activeReservation ? 'status-pill-busy' : ''}`}>
          {room.activeReservation ? 'Reserved now' : 'Free right now'}
        </span>
      </div>

      <div className="feature-preview-grid">
        {Object.entries(room.features).map(([key, enabled]) => (
          <div className="feature-preview" key={key}>
            <span>{toFeatureLabel(key)}</span>
            <span className={enabled ? 'feature-on' : 'feature-off'}>{enabled ? 'On' : 'Off'}</span>
          </div>
        ))}
      </div>
    </button>
  )
}

function toFeatureLabel(key: string) {
  return key
    .replace('Enabled', '')
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (character) => character.toUpperCase())
    .trim()
}
