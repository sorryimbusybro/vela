import { Suspense } from 'react'
import { Outlet, ScrollRestoration, useMatches } from 'react-router'
import { readRouteHandle, type RouteHandle } from '../../types/chrome'
import { RouteSkeleton } from '../ui/RouteSkeleton'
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
  const handle = findRouteHandle(matches)

  if (handle.fullscreen) {
    return (
      <>
        <main id="main" className="min-h-dvh bg-bg text-text">
          <Suspense fallback={<div className="min-h-dvh bg-bg" aria-hidden="true" />}>
            <Outlet />
          </Suspense>
        </main>
        {/* One stable ScrollRestoration for every route keeps the feed spot when Back crosses
            between full screen pages (post, story, studio) and the normal shell. */}
        <ScrollRestoration />
      </>
    )
  }

  const hideBottomBar = handle.hideBottomBarOnPhone === true

  return (
    <>
    <div className="min-h-dvh bg-bg text-text">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-accent-fill px-4 py-2 text-body-strong text-on-accent focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <SideRail />
      <div className="flex min-h-dvh flex-col md:pl-[68px] xl:pl-[216px]">
        <TopBar />
        <OfflineBar />
        <InstallBar aboveBottomBar={!hideBottomBar} />
        <main
          id="main"
          className={hideBottomBar ? 'flex-1' : 'flex-1 pb-[calc(48px+env(safe-area-inset-bottom))] md:pb-0'}
        >
          {/* The shell and top bar stay instant; only the route body waits for its chunk. */}
          <Suspense fallback={<RouteSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      {hideBottomBar ? null : <BottomBar />}
      <PwaNotice />
    </div>
    {/* Restores the feed scroll position when you come back from a card, and starts new pages at the top. */}
    <ScrollRestoration />
    </>
  )
}
