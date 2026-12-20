import type { Sound } from '../../types/models'

export const SOUNDS: Sound[] = [
  { id: 'snd_kitchen_light', title: 'Kitchen Light', artist: 'Kenji Sato', durationSec: 22, usageCount: 18400 },
  { id: 'snd_slow_morning', title: 'Slow Morning (original audio)', artist: 'Maya Chen', durationSec: 18, usageCount: 9200 },
  { id: 'snd_neon_rain', title: 'Neon Rain (original audio)', artist: 'Noor Haddad', durationSec: 21, usageCount: 15600 },
  { id: 'snd_park_bench', title: 'Park Bench Loop', artist: 'Kenji Sato', durationSec: 15, usageCount: 7300 },
  { id: 'snd_interval', title: 'Interval (original audio)', artist: 'Ava Brooks', durationSec: 12, usageCount: 11400 },
  { id: 'snd_pine_static', title: 'Pine Static (original audio)', artist: 'Sam Whitaker', durationSec: 11, usageCount: 4800 },
]

export const SOUNDS_BY_ID: Record<string, Sound> = Object.fromEntries(SOUNDS.map((sound) => [sound.id, sound]))
