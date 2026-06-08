import type { Room, RoomFeatureCommand, RoomFeatureKey } from '../types'

const FEATURE_DEFINITIONS: Array<{
  key: RoomFeatureKey
  command: RoomFeatureCommand
  label: string
}> = [
  { key: 'coffeeMachineEnabled', command: 'coffeeMachine', label: 'Coffee machine' },
  { key: 'lightsEnabled', command: 'lights', label: 'Lights' },
  { key: 'blindsEnabled', command: 'blinds', label: 'Blinds' },
  { key: 'alarmEnabled', command: 'alarm', label: 'Alarm' },
  { key: 'doorLockEnabled', command: 'doorLock', label: 'Door lock' },
]

type FeatureSwitchesProps = {
  room: Room
  isSubmitting: boolean
  onToggle: (feature: RoomFeatureCommand, enabled: boolean) => Promise<void>
}

export function FeatureSwitches({ room, isSubmitting, onToggle }: FeatureSwitchesProps) {
  if (!room.features) {
    return (
      <p className="empty-state">Feature state is hidden until you have an active reservation.</p>
    )
  }

  const features = room.features

  return (
    <div className="feature-switch-list">
      {FEATURE_DEFINITIONS.map((feature) => {
        const enabled = features[feature.key]

        return (
          <article className="feature-switch-card" key={feature.key}>
            <div>
              <strong>{feature.label}</strong>
              <p>{enabled ? 'Currently enabled' : 'Currently disabled'}</p>
            </div>

            <button
              type="button"
              className={`toggle-chip ${enabled ? 'toggle-chip-on' : 'toggle-chip-off'}`}
              onClick={() => onToggle(feature.command, !enabled)}
              disabled={isSubmitting}
            >
              {enabled ? 'Turn off' : 'Turn on'}
            </button>
          </article>
        )
      })}
    </div>
  )
}
