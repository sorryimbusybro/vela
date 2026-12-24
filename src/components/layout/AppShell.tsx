import { useEffect } from 'react'
import { Outlet, useLocation, useMatches } from 'react-router'
import { resetScrollChrome, startScrollChrome } from '../../lib/scrollChrome'
import { readRouteHandle, type RouteHandle } from '../../types/chrome'
import { InstallBar } from '../ui/InstallPrompt'
import { PwaNotice } from '../ui/PwaNotice'
import { BottomBar } from './BottomBar'
import { OfflineBar } from './OfflineBar'
import { SideRail } from './SideRail'
import { TopBar } from './TopBar'

function findRouteHandle(matches: ReturnType<typeof useMatches>): RouteHandle {
  for (let i = matches.length - 1; i >= 0; i--) {
    const handle = readRouteHandle(matches[i].handle)
    if (Object.keys(handle).length > 0) return handle
  }
  return {}
}

export function AppShell() {
  const matches = useMatches()
  const { pathname } = useLocation()
  const handle = findRouteHandle(matches)

  // One scroll listener for the whole app. Each new page starts with the top bar visible.
  useEffect(() => {
    resetScrollChrome()
    return startScrollChrome()
  }, [pathname])

  if (handle.fullscreen) {
    return (
      <main id="main" className="min-h-dvh bg-bg text-text">
        <Outlet />
      </main>
    )
  }

  const hideBottomBar = handle.hideBottomBarOnPhone === true

  return (
    <div className="min-h-dvh bg-bg text-text">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-accent-fill px-4 py-2 text-body-strong text-on-accent focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <SideRail />
      <div className="flex min-h-dvh flex-col md:pl-[76px] xl:pl-[232px]">
        <TopBar />
        <OfflineBar />
        <InstallBar aboveBottomBar={!hideBottomBar} />
        <main
          id="main"
          className={hideBottomBar ? 'flex-1' : 'flex-1 pb-[calc(56px+env(safe-area-inset-bottom))] md:pb-0'}
        >
          <Outlet />
        </main>
      </div>
      {hideBottomBar ? null : <BottomBar />}
      <PwaNotice />
    </div>
  )
}
