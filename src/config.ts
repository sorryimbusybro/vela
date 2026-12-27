export const APP_NAME = 'Vela'
export const APP_VERSION = '0.1.0'
export const REPO_URL = 'https://github.com/sorryimbusybro/vela'

export const MY_HANDLE = 'manish'
export const MY_NAME = 'Manish'

export const HOME_TABS = [
  { id: 'mix', label: 'For You' },
  { id: 'subscribed', label: 'Following' },
  { id: 'posts', label: 'Posts' },
  { id: 'videos', label: 'Videos' },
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

/** Topics that exist in the seed feed. Muted topics are down-ranked, not deleted. */
export const TOPIC_OPTIONS = ['Food', 'Travel', 'Music', 'Sport', 'Study', 'Film', 'Comedy'] as const

/** The four reasons in the \"Not interested\" sheet, in the order they show. */
export const NOT_INTERESTED_REASONS = [
  { id: 'not_for_me', label: 'Not for me', help: 'Show fewer posts from this person and topic.' },
  { id: 'repetitive', label: 'Too repetitive', help: 'Show less of this topic for a while.' },
  { id: 'already_seen', label: 'Already seen', help: 'Hide this one. You have seen it before.' },
  { id: 'wrong_mood', label: 'Wrong mood', help: 'Hide this one for now.' },
] as const

export const SETTINGS_SECTIONS = [
  { id: 'account', label: 'Account' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'feed', label: 'Feed' },
  { id: 'playback', label: 'Playback' },
  { id: 'time', label: 'Time budget' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'accessibility', label: 'Accessibility' },
  { id: 'data', label: 'Data' },
  { id: 'about', label: 'About' },
] as const

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]['id']
