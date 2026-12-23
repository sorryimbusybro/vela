import { mediaUrl } from '../../lib/media'
import type { Sound } from '../../types/models'

function sound(id: string, title: string, artist: string, durationSec: number, usageCount: number): Sound {
  return {
    id,
    title,
    artist,
    durationSec,
    usageCount,
    audioUrl: mediaUrl(`sounds/${id}.mp3`),
    coverUrl: mediaUrl(`sounds/covers/${id}.svg`),
  }
}

// Demo tones made for the app by scripts/make-sounds.py. See public/media/CREDITS.md.
export const SOUNDS: Sound[] = [
  sound('snd_kitchen_light', 'Kitchen Light', 'Kenji Sato', 22, 18400),
  sound('snd_slow_morning', 'Slow Morning (original audio)', 'Maya Chen', 19, 9200),
  sound('snd_neon_rain', 'Neon Rain (original audio)', 'Noor Haddad', 18, 15600),
  sound('snd_park_bench', 'Park Bench Loop', 'Kenji Sato', 21, 7300),
  sound('snd_interval', 'Interval (original audio)', 'Ava Brooks', 16, 11400),
  sound('snd_pine_static', 'Pine Static (original audio)', 'Sam Whitaker', 20, 4800),
  sound('snd_low_tide', 'Low Tide', 'Priya Nair', 23, 6100),
  sound('snd_sunday_drive', 'Sunday Drive', 'Lena Fischer', 17, 8800),
]

export const SOUNDS_BY_ID: Record<string, Sound> = Object.fromEntries(SOUNDS.map((entry) => [entry.id, entry]))
