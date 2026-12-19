import { Flame, GraduationCap, Laugh, MoonStar, Snowflake, type LucideIcon } from 'lucide-react'
import type { MoodId } from '../config'

export const MOOD_ICONS: Record<MoodId, LucideIcon> = {
  chill: Snowflake,
  hype: Flame,
  learn: GraduationCap,
  funny: Laugh,
  latenight: MoonStar,
}
