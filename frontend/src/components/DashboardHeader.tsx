import type { AuthUser } from '../types'

type DashboardHeaderProps = {
  user: AuthUser
  onLogout: () => void
}

export function DashboardHeader({ user, onLogout }: DashboardHeaderProps) {
  return (
    <header className="dashboard-header">
      <div>
        <div className="eyebrow">Smart Occupancy</div>
        <h1 className="dashboard-title">Rooms and reservations</h1>
      </div>

      <div className="user-chip-group">
        <div className="user-chip">
          <span className="user-chip-name">{user.username}</span>
          <span className="user-chip-role">{user.role}</span>
        </div>

        <button className="secondary-button" type="button" onClick={onLogout}>
          Log out
        </button>
      </div>
    </header>
  )
}
