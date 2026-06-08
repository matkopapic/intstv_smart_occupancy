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
    </button>
  )
}
