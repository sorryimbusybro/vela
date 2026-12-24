import type { Params } from 'react-router'

export type TopBarMode = 'lockup' | 'title' | 'back' | 'profile'

export interface TopBarConfig {
  mode: TopBarMode
  title?: string | ((params: Params) => string)
  search?: boolean
  /** Shows the small settings icon that opens /settings (Inbox top bar). */
  settingsLink?: boolean
  /** Shows the messages bubble that opens /inbox?tab=messages and hides with the bar on scroll. */
  messages?: boolean
  /** Slides away while the page scrolls down and returns on scroll up (Home). */
  autoHide?: boolean
  phoneOverlay?: boolean
}

export interface RouteHandle {
  topBar?: TopBarConfig
  fullscreen?: boolean
  hideBottomBarOnPhone?: boolean
}

export function readRouteHandle(handle: unknown): RouteHandle {
  if (!handle || typeof handle !== 'object') return {}
  return handle as RouteHandle
}
