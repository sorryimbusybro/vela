import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { AppShell } from './components/layout/AppShell'
import { MOODS, SETTINGS_SECTIONS } from './config'
import { HomePage } from './features/home/HomePage'
import { PostPage } from './features/home/PostPage'
import { CatchUpPage } from './features/inbox/CatchUpPage'
import { ChatPage } from './features/inbox/ChatPage'
import { InboxPage } from './features/inbox/InboxPage'
import { ActivityPage } from './features/library/ActivityPage'
import { HistoryPage } from './features/library/HistoryPage'
import { ShelfPage } from './features/library/ShelfPage'
import { MoodPage } from './features/moods/MoodPage'
import { PlaylistEditorPage } from './features/playlists/PlaylistEditorPage'
import { PlaylistPage } from './features/playlists/PlaylistPage'
import { PlaylistsPage } from './features/playlists/PlaylistsPage'
import { LibraryRedirect, MoodRedirect } from './components/layout/Redirects'
import { FollowListPage } from './features/profiles/FollowListPage'
import { AtProfilePage, ProfilePage, ProfileRedirect } from './features/profiles/ProfilePage'
import { SearchPage } from './features/search/SearchPage'
import { TagPage } from './features/search/TagPage'
import { SettingsPage } from './features/settings/SettingsPage'
import { ShortsPage } from './features/shorts/ShortsPage'
import { SoundPage } from './features/sounds/SoundPage'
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

const PROFILE_HANDLE: RouteHandle = {
  topBar: { mode: 'profile' },
}

const DevKitPage = import.meta.env.DEV
  ? lazy(() => import('./pages/DevKitPage').then((module) => ({ default: module.DevKitPage })))
  : null

const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <HomePage />,
        handle: { topBar: { mode: 'lockup', search: true, messages: true } } satisfies RouteHandle,
      },
      { path: 'shorts', element: <ShortsPage />, handle: SHORTS_HANDLE },
      { path: 'shorts/:id', element: <ShortsPage />, handle: SHORTS_HANDLE },
      {
        path: 'watch/:id',
        element: <WatchPage />,
        handle: { topBar: { mode: 'back', title: 'Watch' }, hideBottomBarOnPhone: true } satisfies RouteHandle,
      },
      { path: 'p/:id', element: <PostPage />, handle: { topBar: { mode: 'back', title: 'Post' } } satisfies RouteHandle },
      { path: 'sound/:id', element: <SoundPage />, handle: { topBar: { mode: 'back', title: 'Sound' } } satisfies RouteHandle },
      { path: 'search', element: <SearchPage /> },
      { path: 'tag/:tag', element: <TagPage />, handle: { topBar: { mode: 'back', title: (params) => `#${params.tag ?? ''}` } } satisfies RouteHandle },
      { path: 'profile', element: <ProfileRedirect />, handle: PROFILE_HANDLE },
      { path: ':handle', element: <AtProfilePage />, handle: PROFILE_HANDLE },
      { path: 'u/:id', element: <ProfilePage />, handle: PROFILE_HANDLE },
      { path: 'u/:id/followers', element: <FollowListPage />, handle: { topBar: { mode: 'back' } } satisfies RouteHandle },
      { path: 'stories/:handle', element: <StoryPage />, handle: { fullscreen: true } satisfies RouteHandle },
      {
        path: 'upload',
        element: <UploadPage />,
        // The create screen draws its own top bar: X, Create post, Post.
        handle: { hideBottomBarOnPhone: true } satisfies RouteHandle,
      },
      {
        path: 'inbox',
        element: <InboxPage />,
        handle: { topBar: { mode: 'title', title: 'Inbox', search: true, settingsLink: true } } satisfies RouteHandle,
      },
      {
        path: 'inbox/chat/:chatId',
        element: <ChatPage />,
        // Chat draws its own header and composer.
        handle: { hideBottomBarOnPhone: true } satisfies RouteHandle,
      },
      { path: 'catchup', element: <CatchUpPage />, handle: { topBar: { mode: 'back', title: 'Catch-up' } } satisfies RouteHandle },
      { path: 'shelf', element: <ShelfPage />, handle: {} satisfies RouteHandle },
      { path: 'shelf/:id', element: <ShelfPage />, handle: {} satisfies RouteHandle },
      { path: 'activity', element: <ActivityPage />, handle: { topBar: { mode: 'back', title: 'Your activity' } } satisfies RouteHandle },
      { path: 'library', element: <LibraryRedirect />, handle: { topBar: { mode: 'back', title: 'Library' } } satisfies RouteHandle },
      { path: 'history', element: <HistoryPage />, handle: { topBar: { mode: 'back', title: 'Watch history' } } satisfies RouteHandle },
      { path: 'playlists', element: <PlaylistsPage />, handle: {} satisfies RouteHandle },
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
        path: 'mood/:mood',
        element: <MoodPage />,
        handle: { topBar: { mode: 'back', title: moodTitle } } satisfies RouteHandle,
      },
      { path: 'moods/:mood', element: <MoodRedirect /> },
      { path: 'settings', element: <SettingsPage />, handle: { topBar: { mode: 'back', title: 'Settings' } } satisfies RouteHandle },
      {
        path: 'settings/:section',
        element: <SettingsPage />,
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
