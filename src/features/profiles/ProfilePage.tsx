import { BadgeCheck, BarChart3, Bookmark, ChevronDown, ExternalLink, LayoutGrid, Link2, Lock, MessageCircle, Radio, Share2, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { useChannels } from '../../hooks/useChannels'
import { useFollowAction } from '../../hooks/useFollowAction'
import { usePageTitle } from '../../hooks/usePageTitle'
import { getChannelByOwner } from '../../lib/channels'
import { cn } from '../../lib/cn'
import { recordProfileView } from '../../lib/analytics'
import { formatCount } from '../../lib/format'
import { safeExternalUrl } from '../../lib/links'
import { actions, useAppState } from '../../store/appStore'
import {
  followerCountWithLocal,
  followingCountWithLocal,
  getContentByAuthor,
  getLikedContent,
  getSessionUser,
  isFollowing,
  likesCountFor,
  resolveUser,
} from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { NotFoundPage } from '../../pages/NotFoundPage'
import { EditProfileSheet } from './EditProfileSheet'
import { ProfileGrid } from './ProfileGrid'
import { ProfileTabBar } from './ProfileTabBar'

const SQUARE_BUTTON =
  'grid size-9 shrink-0 place-items-center rounded-sm border border-line bg-surface text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2 active:bg-surface-3'

function linkLabel(url: string): string {
  try {
    const parsed = new URL(url)
    return `${parsed.hostname.replace(/^www\./, '')}${parsed.pathname.replace(/\/$/, '')}`
  } catch {
    return url
  }
}

/** /@handle route. React Router has no static prefix on a param, so a plain :handle catches
 * one segment and this guard sends anything that does not start with @ to the not-found page. */
export function AtProfilePage() {
  const { handle = '' } = useParams()
  if (!handle.startsWith('@')) return <NotFoundPage />
  return <ProfilePage />
}

/** /profile sends the signed-in local user to their own profile page. */
export function ProfileRedirect() {
  const state = useAppState()
  const me = getSessionUser(state)
  return <Navigate to={`/@${me.handle}`} replace />
}

export function ProfilePage() {
  const params = useParams()
  const raw = params.handle ?? params.id ?? ''
  const state = useAppState()
  const toast = useToast()
  const followAction = useFollowAction()
  const channels = useChannels()
  const me = getSessionUser(state)
  const user = resolveUser(state, raw)
  const creatorChannel = user ? getChannelByOwner(channels, user.id) : undefined
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const [unfollowOpen, setUnfollowOpen] = useState(false)
  usePageTitle(user ? `@${user.handle}` : 'Profile')

  const closeUnfollow = useCallback(() => setUnfollowOpen(false), [])

  const isOwn = !!user && user.id === me.id
  const userId = user?.id ?? ''

  // Local analytics: one profile_view per profile per tab session, for every profile opened.
  useEffect(() => {
    if (userId) recordProfileView(userId)
  }, [userId])
  const posts = useMemo(() => (userId ? getContentByAuthor(state, userId, 'post') : []), [state, userId])
  const shorts = useMemo(() => (userId ? getContentByAuthor(state, userId, 'short') : []), [state, userId])
  const videos = useMemo(() => (userId ? getContentByAuthor(state, userId, 'video') : []), [state, userId])
  const liked = useMemo(
    () => (isOwn ? getLikedContent(state).filter((item) => item.kind !== 'story') : []),
    [state, isOwn],
  )

  const tabs = useMemo(() => {
    const list: { id: string; label: string; items: ContentItem[] }[] = []
    if (posts.length > 0) list.push({ id: 'posts', label: 'Posts', items: posts })
    if (shorts.length > 0) list.push({ id: 'shorts', label: 'Shorts', items: shorts })
    if (videos.length > 0) list.push({ id: 'videos', label: 'Videos', items: videos })
    if (isOwn) list.push({ id: 'liked', label: 'Liked', items: liked })
    if (list.length === 0) list.push({ id: 'posts', label: 'Posts', items: [] })
    return list
  }, [posts, shorts, videos, liked, isOwn])

  const tabParam = searchParams.get('tab')
  const activeTab = tabs.find((tab) => tab.id === tabParam) ?? tabs[0]
  const firstContentTab = tabs.find((tab) => tab.id !== 'liked')?.id ?? tabs[0].id
  const editOpen = isOwn && searchParams.get('edit') === '1'

  const setTab = (id: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('tab', id)
        next.delete('edit')
        return next
      },
      { replace: true },
    )
  }
  const openEdit = () =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('edit', '1')
        return next
      },
      { replace: true },
    )
  const closeEdit = () =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('edit')
        return next
      },
      { replace: true },
    )

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-[720px] px-4 py-14 text-center">
        <p className="text-title-3 text-text">This profile is not here</p>
        <p className="mt-1 text-body-sm text-text-2">
          The handle @{decodeURIComponent(raw).replace(/^@/, '')} does not match a creator in Vela.
        </p>
        <ButtonLink to="/" variant="secondary" className="mt-3 h-10 rounded-sm">
          Go home
        </ButtonLink>
      </div>
    )
  }

  const following = isFollowing(state, user.id)
  const followerCount = followerCountWithLocal(state, user)
  const followingCount = followingCountWithLocal(state, user)
  const likeTotal = likesCountFor(state, user.id)

  const shareProfile = async () => {
    const url = `${window.location.origin}${import.meta.env.BASE_URL}@${user.handle}`
    try {
      if (navigator.share) {
        await navigator.share({ title: `${user.name} (@${user.handle}) on Vela`, url })
        return
      }
      await navigator.clipboard.writeText(url)
      toast.show('Profile link copied', { tone: 'success' })
    } catch {
      // The share sheet was dismissed. Nothing to do.
    }
  }

  const emptyText =
    activeTab.id === 'liked'
      ? 'Posts and videos you like will show up here.'
      : activeTab.id === 'shorts'
        ? 'No shorts yet.'
        : activeTab.id === 'videos'
          ? 'No videos yet.'
          : 'No posts yet.'

  const gridIcon = (active: boolean) =>
    cn(
      'grid size-8 place-items-center rounded-sm transition-colors duration-[120ms] ease-out hover:bg-surface-2',
      active ? 'text-text' : 'text-text-3',
    )

  return (
    <div className="mx-auto w-full max-w-[720px] pb-10">
      <header className="flex flex-col items-center px-4 pt-5 text-center">
        <Avatar name={user.name} src={user.avatarUrl} size={96} alt="" />
        <h1 className="mt-3 text-title-1 text-text md:text-display">{user.name}</h1>
        <p className="mt-0.5 flex max-w-full items-center justify-center gap-1 text-body-sm text-text-2">
          <span className="truncate">@{user.handle}</span>
          {user.verified ? (
            <BadgeCheck size={16} strokeWidth={2} className="shrink-0 text-accent" aria-label="Verified" role="img" />
          ) : null}
        </p>
        {user.bio ? <p className="mt-2 line-clamp-2 max-w-[440px] text-body-sm text-text-2">{user.bio}</p> : null}
        {isOwn && state.settings.privateAccount ? (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-sm border border-line bg-surface-2 px-2 py-1 text-meta font-medium text-text-2">
            <Lock size={13} strokeWidth={1.8} aria-hidden="true" />
            Private account
          </p>
        ) : null}
        {safeExternalUrl(user.link) ? (
          <a
            href={safeExternalUrl(user.link) ?? undefined}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            aria-label={`Profile link: ${user.link ?? ''}`}
            className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-sm text-meta font-medium text-accent hover:underline"
          >
            <Link2 size={16} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{linkLabel(safeExternalUrl(user.link) ?? '')}</span>
            <ExternalLink size={14} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
          </a>
        ) : null}

        <div className="mt-3 grid w-full max-w-[360px] grid-cols-3">
          <Link
            to={`/u/${user.handle}/followers?view=following`}
            className="group flex flex-col items-center gap-0.5 rounded-sm py-1"
          >
            <span className="text-title-3 font-semibold leading-6 tabular-nums text-text md:text-title-2">
              {formatCount(followingCount)}
            </span>
            <span className="text-meta text-text-2 group-hover:text-text">Following</span>
          </Link>
          <Link to={`/u/${user.handle}/followers`} className="group flex flex-col items-center gap-0.5 rounded-sm py-1">
            <span className="text-title-3 font-semibold leading-6 tabular-nums text-text md:text-title-2">
              {formatCount(followerCount)}
            </span>
            <span className="text-meta text-text-2 group-hover:text-text">Followers</span>
          </Link>
          <div className="flex flex-col items-center gap-0.5 py-1">
            <span className="text-title-3 font-semibold leading-6 tabular-nums text-text md:text-title-2">
              {formatCount(likeTotal)}
            </span>
            <span className="text-meta text-text-2">Likes</span>
          </div>
        </div>

        <div className="mt-3 flex w-full max-w-[400px] items-center gap-2">
          {isOwn ? (
            <>
              <Button onClick={openEdit} className="h-10 min-w-0 flex-1 rounded-sm">
                Edit profile
              </Button>
              <button type="button" onClick={shareProfile} aria-label="Share profile" title="Share profile" className={SQUARE_BUTTON}>
                <Share2 size={20} strokeWidth={1.8} aria-hidden="true" />
              </button>
              <Link to="/shelf" aria-label="Saved library" title="Saved library" className={SQUARE_BUTTON}>
                <Bookmark size={20} strokeWidth={1.8} aria-hidden="true" />
              </Link>
              <Link to="/studio" aria-label="Studio" title="Studio" className={SQUARE_BUTTON}>
                <BarChart3 size={20} strokeWidth={1.8} aria-hidden="true" />
              </Link>
            </>
          ) : following ? (
            <>
              <div className="flex h-10 min-w-0 flex-1 items-stretch">
                <button
                  type="button"
                  aria-pressed={true}
                  onClick={() => actions.toggleFollow(user.id)}
                  className="flex h-10 min-w-0 flex-1 items-center justify-center rounded-l-sm border border-line bg-surface px-4 text-body-strong text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2"
                >
                  Following
                </button>
                <button
                  type="button"
                  onClick={() => setUnfollowOpen(true)}
                  aria-label={`Unfollow options for @${user.handle}`}
                  title="Unfollow options"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-r-sm border border-l-0 border-line bg-surface text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2"
                >
                  <ChevronDown size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
              <Link to={`/inbox/chat/${user.id}`} aria-label={`Message ${user.name}`} title={`Message ${user.name}`} className={SQUARE_BUTTON}>
                <MessageCircle size={20} strokeWidth={1.8} aria-hidden="true" />
              </Link>
            </>
          ) : (
            <>
              <Button onClick={() => followAction(user)} className="h-10 min-w-0 flex-1 rounded-sm">
                Follow
              </Button>
              <button
                type="button"
                onClick={() => {
                  actions.toggleFollow(user.id, true)
                  followAction(user)
                  actions.toggleFollow(user.id)
                }}
                aria-label={`Follow ${user.name} and add to friends`}
                title="Add to friends"
                className={SQUARE_BUTTON}
              >
                <UserPlus size={20} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        {creatorChannel ? (
          <Link
            to={`/channel/${creatorChannel.handle}`}
            aria-label={isOwn ? 'Open your channel' : `Channel: ${creatorChannel.name}`}
            className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-sm border border-line bg-surface px-2.5 text-meta font-semibold text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Radio size={15} strokeWidth={1.8} aria-hidden="true" className="text-accent" />
            Channel
          </Link>
        ) : null}
      </header>

      <div className="mt-3">
        <ProfileTabBar
          tabs={tabs.map((tab) => ({ id: tab.id, label: tab.label }))}
          active={activeTab.id}
          onChange={setTab}
          label="Profile content"
        />

        <div className="flex items-center justify-between px-4 pb-1 pt-2 md:px-3">
          <p className="text-meta text-text-2" aria-live="polite">
            {activeTab.items.length} {activeTab.items.length === 1 ? 'item' : 'items'}
          </p>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setTab(firstContentTab)}
              aria-pressed={activeTab.id !== 'liked'}
              aria-label="Grid view"
              title="Grid view"
              className={gridIcon(activeTab.id !== 'liked')}
            >
              <LayoutGrid size={18} strokeWidth={1.8} aria-hidden="true" />
            </button>
            {tabs.some((tab) => tab.id === 'liked') ? (
              <button
                type="button"
                onClick={() => setTab('liked')}
                aria-pressed={activeTab.id === 'liked'}
                aria-label="Liked"
                title="Liked"
                className={gridIcon(activeTab.id === 'liked')}
              >
                <Bookmark
                  size={18}
                  strokeWidth={1.8}
                  fill={activeTab.id === 'liked' ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </button>
            ) : null}
          </div>
        </div>

        <ProfileGrid
          items={activeTab.items}
          shape={activeTab.id === 'posts' ? 'post' : activeTab.id === 'shorts' ? 'short' : activeTab.id === 'videos' ? 'video' : undefined}
          emptyText={emptyText}
          onOpenPost={(item) => navigate(`/p/${item.id}`)}
        />
      </div>

      <Sheet open={unfollowOpen} onClose={closeUnfollow} title={`Unfollow @${user.handle}?`}>
        <p className="text-body-sm text-text-2">Their posts and shorts will stop showing in your Following feed.</p>
        <div className="mt-3 flex flex-col gap-2">
          <Button
            variant="danger"
            onClick={() => {
              actions.toggleFollow(user.id)
              setUnfollowOpen(false)
              toast.show(`Unfollowed @${user.handle}`)
            }}
          >
            Unfollow
          </Button>
          <Button variant="secondary" onClick={closeUnfollow}>
            Cancel
          </Button>
        </div>
      </Sheet>

      <EditProfileSheet open={editOpen} onClose={closeEdit} user={user} />
    </div>
  )
}
