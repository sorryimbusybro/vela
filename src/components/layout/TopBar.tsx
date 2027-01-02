import { ArrowLeft, BarChart3, History, Link2, MoreHorizontal, Pencil, Settings, Share2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useMatches, useNavigate, useParams } from 'react-router'
import { cn } from '../../lib/cn'
import { useAppState } from '../../store/appStore'
import { useChannels } from '../../hooks/useChannels'
import { getInboxCounts, getSessionUser, resolveUser } from '../../store/selectors'
import { readRouteHandle, type TopBarConfig } from '../../types/chrome'
import { Badge } from '../ui/Badge'
import { IconButton, IconLink } from '../ui/IconButton'
import { Wordmark } from '../ui/Logo'
import { Sheet } from '../ui/Sheet'
import { useToast } from '../ui/Toast'

function findTopBar(matches: ReturnType<typeof useMatches>): TopBarConfig | undefined {
  for (let i = matches.length - 1; i >= 0; i--) {
    const config = readRouteHandle(matches[i].handle).topBar
    if (config) return config
  }
  return undefined
}

/** Hairline appears only after the page scrolls. */
function useScrolled(threshold = 4): boolean {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])
  return scrolled
}

/** App back when there is in-app history, home when the page was opened by a deep link. */
function useGoBack() {
  const navigate = useNavigate()
  return () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/')
  }
}

const MENU_ROW =
  'flex h-10 w-full items-center gap-2.5 rounded-sm px-2 text-left text-body-sm text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2'

/** Profile top bar: back arrow, centred @handle, share and more. Always has a hairline under it. */
function ProfileTopBar({ handle, isOwn }: { handle: string; isOwn: boolean }) {
  const goBack = useGoBack()
  const toast = useToast()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const url = `${window.location.origin}${import.meta.env.BASE_URL}@${handle}`

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: `@${handle} on Vela`, url })
        return
      }
      await navigator.clipboard.writeText(url)
      toast.show('Profile link copied', { tone: 'success' })
    } catch {
      // The share sheet was dismissed. Nothing to do.
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      toast.show('Profile link copied', { tone: 'success' })
    } catch {
      toast.show('Could not copy the link')
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
      <div className="relative mx-auto flex h-12 w-full max-w-[720px] items-center justify-between px-2">
        <IconButton label="Go back" onClick={goBack} className="text-text">
          <ArrowLeft size={22} strokeWidth={1.8} aria-hidden="true" />
        </IconButton>
        <h1 className="pointer-events-none absolute left-1/2 max-w-[55%] -translate-x-1/2 truncate text-title-1 text-text md:text-display">
          @{handle}
        </h1>
        <div className="flex items-center gap-0.5">
          <IconButton label="Share profile" onClick={share} className="text-text">
            <Share2 size={20} strokeWidth={1.8} aria-hidden="true" />
          </IconButton>
          <IconButton label="More options" onClick={() => setMenuOpen(true)} className="-mr-1.5 text-text">
            <MoreHorizontal size={22} strokeWidth={1.8} aria-hidden="true" />
          </IconButton>
        </div>
      </div>
      <Sheet open={menuOpen} onClose={closeMenu} title={`@${handle}`}>
        <div className="flex flex-col pb-1">
          {isOwn ? (
            <>
              <Link to={`/@${handle}?edit=1`} onClick={closeMenu} className={MENU_ROW}>
                <Pencil size={18} strokeWidth={1.75} aria-hidden="true" />
                Edit profile
              </Link>
              <Link to="/studio" onClick={closeMenu} className={MENU_ROW}>
                <BarChart3 size={18} strokeWidth={1.75} aria-hidden="true" />
                Studio
              </Link>
              <Link to="/activity" onClick={closeMenu} className={MENU_ROW}>
                <History size={18} strokeWidth={1.75} aria-hidden="true" />
                Your activity
              </Link>
              <Link to="/settings" onClick={closeMenu} className={MENU_ROW}>
                <Settings size={18} strokeWidth={1.75} aria-hidden="true" />
                Settings
              </Link>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => {
              closeMenu()
              void share()
            }}
            className={MENU_ROW}
          >
            <Share2 size={18} strokeWidth={1.75} aria-hidden="true" />
            Share profile
          </button>
          <button
            type="button"
            onClick={() => {
              closeMenu()
              void copyLink()
            }}
            className={MENU_ROW}
          >
            <Link2 size={18} strokeWidth={1.75} aria-hidden="true" />
            Copy link
          </button>
        </div>
      </Sheet>
    </header>
  )
}

/** Magnifier: thin 1.8px stroke, round caps, 24px, drawn on the same grid as the chat bubble. */
function SearchGlyph() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10.9" cy="10.9" r="6.9" />
      <path d="M16 16l4.7 4.7" />
    </svg>
  )
}

/**
 * Messenger style chat bubble: round body with a soft tail at the bottom left, no bolt inside.
 * Thin 1.8px stroke, round caps, 24px. The unread number sits on the icon, never inside it.
 */
function ChatGlyph() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.6c-4.9 0-8.8 3.5-8.8 7.9 0 2.6 1.3 4.9 3.3 6.4v2.9l3.2-1.7c.7.2 1.5.3 2.3.3 4.9 0 8.8-3.5 8.8-7.9S16.9 3.6 12 3.6Z" />
    </svg>
  )
}

export function TopBar() {
  const matches = useMatches()
  const params = useParams()
  const location = useLocation()
  const goBack = useGoBack()
  const scrolled = useScrolled()
  const state = useAppState()
  useChannels()
  const me = getSessionUser(state)
  const unreadMessages = getInboxCounts(state).messages
  // When notifications are paused the number is hidden and the icon carries a plain dot.
  const countsShown = !state.settings.pauseAllNotifications
  const config = findTopBar(matches)

  if (!config) return null

  if (config.mode === 'profile') {
    const raw = params.handle ?? params.id ?? ''
    // A plain single-segment path that is not /@handle falls through to the not-found page.
    if (raw && !raw.startsWith('@') && !params.id) return null
    const user = raw ? resolveUser(state, raw) : me
    return <ProfileTopBar key={user?.handle ?? me.handle} handle={user?.handle ?? me.handle} isOwn={!user || user.id === me.id} />
  }

  let resolvedTitle = typeof config.title === 'function' ? config.title(params) : config.title
  if (!resolvedTitle && params.id && location.pathname.endsWith('/followers')) {
    const user = resolveUser(state, params.id)
    resolvedTitle = user ? `@${user.handle}` : `@${params.id}`
  }
  const title = resolvedTitle ?? ''
  const showBack = config.mode === 'back'
  const showLockup = config.mode === 'lockup'
  const messagesLabel = unreadMessages > 0 ? `Messages, ${unreadMessages} unread` : 'Messages'

  return (
    <header
      className={cn(
        'sticky top-0 z-30 border-b bg-bg pt-[env(safe-area-inset-top)] transition-[border-color] duration-200 ease-out',
        scrolled ? 'border-line' : 'border-transparent',
        config.phoneOverlay && 'hidden md:block',
      )}
    >
      <div className="flex h-12 items-center gap-1 px-3 md:px-4 xl:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-0.5">
          {showBack ? (
            <IconButton label="Go back" onClick={goBack} className="-ml-1.5 text-text">
              <ArrowLeft size={22} strokeWidth={1.8} aria-hidden="true" />
            </IconButton>
          ) : null}
          {showLockup ? (
            <Link to="/" aria-label="Vela home" className="inline-flex min-h-11 items-center rounded-md px-1 md:px-0.5">
              <Wordmark />
            </Link>
          ) : (
            <span className="truncate px-1 text-title-1 text-text md:text-display">{title}</span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5 md:gap-1">
          <IconLink to="/search" label="Search" className="text-text">
            <SearchGlyph />
          </IconLink>
          <span className="relative inline-flex">
            <IconLink to="/inbox?tab=messages" label={messagesLabel} className="text-text">
              <ChatGlyph />
            </IconLink>
            {unreadMessages > 0 ? (
              countsShown ? (
                <Badge
                  variant="count"
                  count={unreadMessages}
                  max={99}
                  className="pointer-events-none absolute right-0.5 top-0.5 border-2 border-bg"
                />
              ) : (
                <Badge
                  variant="dot"
                  count={1}
                  label={`${unreadMessages} unread`}
                  className="pointer-events-none absolute right-1.5 top-1.5 size-2.5 border-2 border-bg"
                />
              )
            ) : null}
          </span>
        </div>
      </div>
    </header>
  )
}
