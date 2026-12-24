export const APP_NAME = 'Vela'
export const APP_VERSION = '0.1.0'
export const REPO_URL = 'https://github.com/sorryimbusybro/vela'

export const MY_HANDLE = 'manish'
export const MY_NAME = 'Manish'

export const HOME_TABS = [
  { id: 'mix', label: 'Mix' },
  { id: 'posts', label: 'Posts' },
  { id: 'videos', label: 'Videos' },
  { id: 'subscribed', label: 'Subscribed' },
] as const

export type HomeTab = (typeof HOME_TABS)[number]['id']

export const SHORTS_TABS = [
  { id: 'foryou', label: 'For You' },
  { id: 'following', label: 'Following' },
] as const

export type ShortsTab = (typeof SHORTS_TABS)[number]['id']

export const MOODS = [
  { id: 'chill', label: 'Chill' },
  { id: 'hype', label: 'Hype' },
  { id: 'learn', label: 'Learn' },
  { id: 'funny', label: 'Funny' },
  { id: 'latenight', label: 'Late night' },
] as const

export type MoodId = (typeof MOODS)[number]['id']

export const SETTINGS_SECTIONS = [
  { id: 'account', label: 'Account' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'playback', label: 'Playback' },
  { id: 'time', label: 'Time budget' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'accessibility', label: 'Accessibility' },
  { id: 'data', label: 'Data' },
  { id: 'about', label: 'About' },
] as const

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]['id']
