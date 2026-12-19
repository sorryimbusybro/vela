import type { Params } from 'react-router'

export type TopBarMode = 'lockup' | 'title' | 'back' | 'profile'

export interface TopBarConfig {
  mode: TopBarMode
  title?: string | ((params: Params) => string)
  search?: boolean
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
