import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { AppShell } from './components/layout/AppShell'
import { MOODS, SETTINGS_SECTIONS } from './config'
import { HomePage } from './features/home/HomePage'
import { PostPage } from './features/home/PostPage'
import { LibraryRedirect, MoodRedirect } from './components/layout/Redirects'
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

const CatchUpPage = lazy(() => import('./features/inbox/CatchUpPage').then((module) => ({ default: module.CatchUpPage })))
const CommunitiesPage = lazy(() => import('./features/communities/CommunitiesPage').then((module) => ({ default: module.CommunitiesPage })))
const CommunityPage = lazy(() => import('./features/communities/CommunityPage').then((module) => ({ default: module.CommunityPage })))
const CommunityAboutPage = lazy(() => import('./features/communities/CommunityAboutPage').then((module) => ({ default: module.CommunityAboutPage })))
const CommunitySettingsPage = lazy(() => import('./features/communities/CommunitySettingsPage').then((module) => ({ default: module.CommunitySettingsPage })))
const CommunityNewPage = lazy(() => import('./features/communities/CommunityNewPage').then((module) => ({ default: module.CommunityNewPage })))
const ChatPage = lazy(() => import('./features/inbox/ChatPage').then((module) => ({ default: module.ChatPage })))
const InboxPage = lazy(() => import('./features/inbox/InboxPage').then((module) => ({ default: module.InboxPage })))
const ChannelsPage = lazy(() => import('./features/channels/ChannelsPage').then((module) => ({ default: module.ChannelsPage })))
const ChannelPage = lazy(() => import('./features/channels/ChannelPage').then((module) => ({ default: module.ChannelPage })))
const ActivityPage = lazy(() => import('./features/library/ActivityPage').then((module) => ({ default: module.ActivityPage })))
const HistoryPage = lazy(() => import('./features/library/HistoryPage').then((module) => ({ default: module.HistoryPage })))
const ShelfPage = lazy(() => import('./features/library/ShelfPage').then((module) => ({ default: module.ShelfPage })))
const MoodPage = lazy(() => import('./features/moods/MoodPage').then((module) => ({ default: module.MoodPage })))
const PlaylistEditorPage = lazy(() => import('./features/playlists/PlaylistEditorPage').then((module) => ({ default: module.PlaylistEditorPage })))
const PlaylistPage = lazy(() => import('./features/playlists/PlaylistPage').then((module) => ({ default: module.PlaylistPage })))
const PlaylistsPage = lazy(() => import('./features/playlists/PlaylistsPage').then((module) => ({ default: module.PlaylistsPage })))
const FollowListPage = lazy(() => import('./features/profiles/FollowListPage').then((module) => ({ default: module.FollowListPage })))
const AtProfilePage = lazy(() => import('./features/profiles/ProfilePage').then((module) => ({ default: module.AtProfilePage })))
const ProfilePage = lazy(() => import('./features/profiles/ProfilePage').then((module) => ({ default: module.ProfilePage })))
const ProfileRedirect = lazy(() => import('./features/profiles/ProfilePage').then((module) => ({ default: module.ProfileRedirect })))
const ExplorePage = lazy(() => import('./features/explore/ExplorePage').then((module) => ({ default: module.ExplorePage })))
const SearchPage = lazy(() => import('./features/search/SearchPage').then((module) => ({ default: module.SearchPage })))
const TrendingPage = lazy(() => import('./features/explore/TrendingPage').then((module) => ({ default: module.TrendingPage })))
const TagPage = lazy(() => import('./features/search/TagPage').then((module) => ({ default: module.TagPage })))
const SettingsPage = lazy(() => import('./features/settings/SettingsPage').then((module) => ({ default: module.SettingsPage })))
const ShortsPage = lazy(() => import('./features/shorts/ShortsPage').then((module) => ({ default: module.ShortsPage })))
const SoundPage = lazy(() => import('./features/sounds/SoundPage').then((module) => ({ default: module.SoundPage })))
const StoryPage = lazy(() => import('./features/stories/StoryPage').then((module) => ({ default: module.StoryPage })))
const StudioPage = lazy(() => import('./features/studio/StudioPage').then((module) => ({ default: module.StudioPage })))
const CreatorStudioPage = lazy(() => import('./features/studio/CreatorStudioPage').then((module) => ({ default: module.CreatorStudioPage })))
const StoryStudio = lazy(() => import('./features/studio/StoryStudio').then((module) => ({ default: module.StoryStudio })))
const ScheduledPage = lazy(() => import('./features/studio/ScheduledPage').then((module) => ({ default: module.ScheduledPage })))
const UploadPage = lazy(() => import('./features/upload/UploadPage').then((module) => ({ default: module.UploadPage })))
const WatchPage = lazy(() => import('./features/watch/WatchPage').then((module) => ({ default: module.WatchPage })))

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
      // Full screen post page: it draws its own top bar with a back button.
      { path: 'p/:id', element: <PostPage />, handle: { fullscreen: true } satisfies RouteHandle },
      { path: 'sound/:id', element: <SoundPage />, handle: { topBar: { mode: 'back', title: 'Sound' } } satisfies RouteHandle },
      { path: 'search', element: <SearchPage /> },
      { path: 'explore', element: <ExplorePage />, handle: { topBar: { mode: 'back', title: 'Explore' } } satisfies RouteHandle },
      { path: 'trending', element: <TrendingPage />, handle: { topBar: { mode: 'back', title: 'Trending' } } satisfies RouteHandle },
      { path: 'tag/:tag', element: <TagPage />, handle: { topBar: { mode: 'back', title: (params) => `#${params.tag ?? ''}` } } satisfies RouteHandle },
      {
        path: 'communities',
        element: <CommunitiesPage />,
        handle: { topBar: { mode: 'back', title: 'Communities' } } satisfies RouteHandle,
      },
      {
        path: 'c/new',
        element: <CommunityNewPage />,
        handle: { topBar: { mode: 'back', title: 'New community' }, hideBottomBarOnPhone: true } satisfies RouteHandle,
      },
      { path: 'c/:slug', element: <CommunityPage />, handle: { topBar: { mode: 'back', title: 'Community' } } satisfies RouteHandle },
      { path: 'c/:slug/about', element: <CommunityAboutPage />, handle: { topBar: { mode: 'back', title: 'About community' } } satisfies RouteHandle },
      {
        path: 'c/:slug/settings',
        element: <CommunitySettingsPage />,
        handle: { topBar: { mode: 'back', title: 'Community settings' } } satisfies RouteHandle,
      },
      { path: 'profile', element: <ProfileRedirect />, handle: PROFILE_HANDLE },
      { path: ':handle', element: <AtProfilePage />, handle: PROFILE_HANDLE },
      { path: 'u/:id', element: <ProfilePage />, handle: PROFILE_HANDLE },
      { path: 'u/:id/followers', element: <FollowListPage />, handle: { topBar: { mode: 'back' } } satisfies RouteHandle },
      { path: 'stories/:handle', element: <StoryPage />, handle: { fullscreen: true } satisfies RouteHandle },
      {
        path: 'studio',
        element: <CreatorStudioPage />,
        // Creator dashboard: normal shell, sticky top bar and bottom bar stay.
        handle: { topBar: { mode: 'back', title: 'Studio' } } satisfies RouteHandle,
      },
      {
        path: 'studio/edit',
        element: <StudioPage />,
        // The editor draws its own top bar and bottom tool rail.
        handle: { fullscreen: true } satisfies RouteHandle,
      },
      { path: 'studio/story', element: <StoryStudio />, handle: { fullscreen: true } satisfies RouteHandle },
      { path: 'scheduled', element: <ScheduledPage />, handle: { topBar: { mode: 'back', title: 'Scheduled' } } satisfies RouteHandle },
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
      { path: 'channels', element: <ChannelsPage />, handle: { topBar: { mode: 'back', title: 'Channels' } } satisfies RouteHandle },
      { path: 'channel/:handle', element: <ChannelPage />, handle: { topBar: { mode: 'back', title: 'Channel' } } satisfies RouteHandle },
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
