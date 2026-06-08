import type { Room } from '../types'
import { RoomCard } from './RoomCard'

type RoomListProps = {
  rooms: Room[]
  selectedRoomId: number | null
  onSelect: (roomId: number) => void
}

export function RoomList({ rooms, selectedRoomId, onSelect }: RoomListProps) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Available rooms</h2>
        <span className="panel-meta">{rooms.length} total</span>
      </div>

      <div className="stacked-list">
        {rooms.map((room) => (
          <RoomCard
            key={room.id}
            room={room}
            isSelected={room.id === selectedRoomId}
            onSelect={onSelect}
          />
        ))}
      </div>
    </section>
  )
}
