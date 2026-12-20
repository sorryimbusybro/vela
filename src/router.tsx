import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { AppShell } from './components/layout/AppShell'
import { MOODS, SETTINGS_SECTIONS } from './config'
import { HomePage } from './features/home/HomePage'
import { CatchUpPage } from './features/inbox/CatchUpPage'
import { InboxPage } from './features/inbox/InboxPage'
import { HistoryPage } from './features/library/HistoryPage'
import { LibraryPage } from './features/library/LibraryPage'
import { MoodPage } from './features/moods/MoodPage'
import { PlaylistEditorPage } from './features/playlists/PlaylistEditorPage'
import { PlaylistPage } from './features/playlists/PlaylistPage'
import { FollowListPage } from './features/profiles/FollowListPage'
import { ProfilePage } from './features/profiles/ProfilePage'
import { SearchPage } from './features/search/SearchPage'
import { TagPage } from './features/search/TagPage'
import { SettingsPage } from './features/settings/SettingsPage'
import { SettingsSectionPage } from './features/settings/SettingsSectionPage'
import { ShortsPage } from './features/shorts/ShortsPage'
import { StoryPage } from './features/stories/StoryPage'
import { UploadPage } from './features/upload/UploadPage'
import { WatchPage } from './features/watch/WatchPage'
import { NotFoundPage } from './pages/NotFoundPage'
import type { RouteHandle } from './types/chrome'
import { lazy, Suspense } from 'react'

function moodTitle(params: Record<string, string | undefined>): string {
  return MOODS.find((mood) => mood.id === params.mood)?.label ?? 'Mood'
}

function sectionTitle(params: Record<string, string | undefined>): string {
  return SETTINGS_SECTIONS.find((section) => section.id === params.section)?.label ?? 'Settings'
}

const SHORTS_HANDLE: RouteHandle = {
  topBar: { mode: 'title', title: 'Shorts', phoneOverlay: true },
  hideBottomBarOnPhone: true,
}

const DevKitPage = import.meta.env.DEV
  ? lazy(() => import('./pages/DevKitPage').then((module) => ({ default: module.DevKitPage })))
  : null

const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage />, handle: { topBar: { mode: 'lockup', search: true } } satisfies RouteHandle },
      { path: 'shorts', element: <ShortsPage />, handle: SHORTS_HANDLE },
      { path: 'shorts/:id', element: <ShortsPage />, handle: SHORTS_HANDLE },
      {
        path: 'watch/:id',
        element: <WatchPage />,
        handle: { topBar: { mode: 'back', title: 'Watch' }, hideBottomBarOnPhone: true } satisfies RouteHandle,
      },
      { path: 'search', element: <SearchPage />, handle: { topBar: { mode: 'back', title: 'Search' } } satisfies RouteHandle },
      {
        path: 'tag/:tag',
        element: <TagPage />,
        handle: { topBar: { mode: 'back', title: (params) => `#${params.tag ?? ''}` } } satisfies RouteHandle,
      },
      {
        path: 'u/:handle',
        element: <ProfilePage />,
        handle: { topBar: { mode: 'profile', search: true } } satisfies RouteHandle,
      },
      {
        path: 'u/:handle/followers',
        element: <FollowListPage />,
        handle: { topBar: { mode: 'back', title: (params) => `@${params.handle ?? ''}` } } satisfies RouteHandle,
      },
      { path: 'stories/:handle', element: <StoryPage />, handle: { fullscreen: true } satisfies RouteHandle },
      {
        path: 'upload',
        element: <UploadPage />,
        handle: { topBar: { mode: 'back', title: 'Upload' }, hideBottomBarOnPhone: true } satisfies RouteHandle,
      },
      { path: 'inbox', element: <InboxPage />, handle: { topBar: { mode: 'title', title: 'Inbox' } } satisfies RouteHandle },
      { path: 'catchup', element: <CatchUpPage />, handle: { topBar: { mode: 'back', title: 'Catch-up' } } satisfies RouteHandle },
      { path: 'library', element: <LibraryPage />, handle: { topBar: { mode: 'back', title: 'Library' } } satisfies RouteHandle },
      { path: 'history', element: <HistoryPage />, handle: { topBar: { mode: 'back', title: 'History' } } satisfies RouteHandle },
      {
        path: 'playlists/:id',
        element: <PlaylistPage />,
        handle: { topBar: { mode: 'back', title: 'Playlist' } } satisfies RouteHandle,
      },
      {
        path: 'create/playlist',
        element: <PlaylistEditorPage />,
        handle: { topBar: { mode: 'back', title: 'New playlist' }, hideBottomBarOnPhone: true } satisfies RouteHandle,
      },
      {
        path: 'moods/:mood',
        element: <MoodPage />,
        handle: { topBar: { mode: 'back', title: moodTitle } } satisfies RouteHandle,
      },
      { path: 'settings', element: <SettingsPage />, handle: { topBar: { mode: 'back', title: 'Settings' } } satisfies RouteHandle },
      {
        path: 'settings/:section',
        element: <SettingsSectionPage />,
        handle: { topBar: { mode: 'back', title: sectionTitle } } satisfies RouteHandle,
      },
      { path: 'notifications', element: <Navigate to="/inbox" replace />, handle: { topBar: { mode: 'back', title: 'Inbox' } } satisfies RouteHandle },
      { path: '*', element: <NotFoundPage />, handle: { topBar: { mode: 'back', title: 'Page not found' } } satisfies RouteHandle },
    ],
  },
  ...(DevKitPage
    ? [
        {
          path: 'dev/kit',
          element: (
            <Suspense fallback={null}>
              <DevKitPage />
            </Suspense>
          ),
        } satisfies RouteObject,
      ]
    : []),
]

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

export const router = createBrowserRouter(routes, { basename })
