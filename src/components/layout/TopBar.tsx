import {
  ArrowLeft,
  Bell,
  CircleUserRound,
  History,
  Link2,
  LogOut,
  MessageCircleMore,
  MoreHorizontal,
  Pencil,
  Search,
  Settings,
  Share2,
  Upload,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useMatches, useNavigate, useParams } from 'react-router'
import { cn } from '../../lib/cn'
import { showChrome, useChromeHidden } from '../../lib/scrollChrome'
import { useAppState } from '../../store/appStore'
import { getInboxCounts, getSessionUser, resolveUser } from '../../store/selectors'
import { readRouteHandle, type TopBarConfig } from '../../types/chrome'
import { Avatar } from '../ui/Avatar'
import { Badge } from '../ui/Badge'
import { ButtonLink } from '../ui/Button'
import { IconButton, IconLink } from '../ui/IconButton'
import { Logo } from '../ui/Logo'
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
  'flex h-12 w-full items-center gap-3 rounded-sm px-2 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2'

/** Profile top bar: back arrow, centred @handle, share and more. Always has a hairline under it. */
function ProfileTopBar({ handle, isOwn }: { handle: string; isOwn: boolean }) {
  const goBack = useGoBack()
  const toast = useToast()
  const hidden = useChromeHidden()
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
    <header
      onFocusCapture={showChrome}
      className={cn(
        'sticky top-0 z-30 border-b border-line bg-bg pt-[env(safe-area-inset-top)] transition-transform duration-200 ease-out will-change-transform',
        hidden && 'pointer-events-none -translate-y-full',
      )}
    >
      <div className="relative mx-auto flex h-14 w-full max-w-[720px] items-center justify-between px-2 md:h-14 xl:h-16">
        <IconButton label="Go back" onClick={goBack} className="text-text">
          <ArrowLeft size={24} strokeWidth={1.75} aria-hidden="true" />
        </IconButton>
        <h1 className="pointer-events-none absolute left-1/2 max-w-[55%] -translate-x-1/2 truncate text-[16px] font-semibold leading-6 text-text">
          @{handle}
        </h1>
        <div className="flex items-center gap-0.5">
          <IconButton label="Share profile" onClick={share} className="text-text">
            <Share2 size={22} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
          <IconButton label="More options" onClick={() => setMenuOpen(true)} className="-mr-1.5 text-text">
            <MoreHorizontal size={24} strokeWidth={1.75} aria-hidden="true" />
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

export function TopBar() {
  const matches = useMatches()
  const params = useParams()
  const location = useLocation()
  const goBack = useGoBack()
  const scrolled = useScrolled()
  const chromeHidden = useChromeHidden()
  const state = useAppState()
  const me = getSessionUser(state)
  const unreadMessages = getInboxCounts(state).messages
  const toast = useToast()
  const [accountOpen, setAccountOpen] = useState(false)
  const closeAccount = useCallback(() => setAccountOpen(false), [])
  const config = findTopBar(matches)

  if (!config) return null

  // Only pages that ask for it slide the bar away while scrolling down.
  const hidden = chromeHidden && config.autoHide === true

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

  return (
    <>
    <header
      onFocusCapture={showChrome}
      className={cn(
        'sticky top-0 z-30 border-b bg-bg pt-[env(safe-area-inset-top)] transition-[border-color,transform] duration-200 ease-out will-change-transform',
        scrolled ? 'border-line' : 'border-transparent',
        config.phoneOverlay && 'hidden md:block',
        hidden && 'pointer-events-none -translate-y-full',
      )}
    >
      <div className="flex h-14 items-center gap-1 px-4 md:h-14 md:gap-3 md:px-6 xl:h-16 xl:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-0.5 md:flex-none md:basis-[220px] md:gap-1">
          {showBack ? (
            <IconButton label="Go back" onClick={goBack} className="-ml-2.5 text-text md:ml-0">
              <ArrowLeft size={24} strokeWidth={1.75} aria-hidden="true" />
            </IconButton>
          ) : null}
          {showLockup ? (
            <>
              <Link to="/" aria-label="Vela home" className="inline-flex min-h-11 items-center rounded-md pr-2 md:hidden">
                <Logo size="sm" />
              </Link>
              <span className="hidden truncate text-[20px] font-semibold leading-6 tracking-[-0.01em] text-text md:inline">
                Home
              </span>
            </>
          ) : (
            <span className="truncate text-[20px] font-semibold leading-6 tracking-[-0.01em] text-text">{title}</span>
          )}
        </div>

        <Link
          to="/search"
          aria-label="Search Vela"
          className="hidden h-11 w-full flex-1 items-center gap-2 rounded-full border border-line bg-surface-2 pl-4 pr-1 text-body text-text-2 transition-colors duration-[120ms] hover:bg-surface-3 md:flex md:max-w-[480px] xl:h-12 xl:max-w-[560px]"
        >
          <Search size={20} strokeWidth={1.75} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">Search Vela</span>
          <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-bg text-text xl:size-10">
            <Search size={20} strokeWidth={1.75} />
          </span>
        </Link>

        <div className="hidden flex-1 items-center justify-end gap-1 md:flex xl:gap-2">
          <ButtonLink to="/upload" variant="secondary" className="hidden xl:inline-flex">
            <Upload size={20} strokeWidth={1.75} aria-hidden="true" />
            Upload
          </ButtonLink>
          <IconLink to="/upload" label="Upload" className="text-text xl:hidden">
            <Upload size={24} strokeWidth={1.75} aria-hidden="true" />
          </IconLink>
          <span className="relative inline-flex">
            <IconLink
              to="/inbox?tab=messages"
              label={unreadMessages > 0 ? `Messages, ${unreadMessages} unread` : 'Messages'}
              className="text-text"
            >
              <MessageCircleMore size={24} strokeWidth={1.75} aria-hidden="true" />
            </IconLink>
            <Badge
              variant="count"
              count={unreadMessages}
              className="pointer-events-none absolute right-0.5 top-0.5 border-2 border-bg"
            />
          </span>
          <IconLink to="/inbox" label="Inbox" className="text-text">
            <Bell size={24} strokeWidth={1.75} aria-hidden="true" />
          </IconLink>
          {config.settingsLink ? (
            <IconLink to="/settings" label="Settings" className="text-text">
              <Settings size={24} strokeWidth={1.75} aria-hidden="true" />
            </IconLink>
          ) : null}
          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            aria-label="Account menu"
            aria-haspopup="dialog"
            className="ml-1 rounded-full"
          >
            <Avatar name={me.name} src={me.avatarUrl} size={32} alt={me.name} />
          </button>
        </div>

        {config.messages ? (
          <span className="relative inline-flex md:hidden">
            <IconLink
              to="/inbox?tab=messages"
              label={unreadMessages > 0 ? `Messages, ${unreadMessages} unread` : 'Messages'}
              className="text-text"
            >
              <MessageCircleMore size={24} strokeWidth={1.75} aria-hidden="true" />
            </IconLink>
            <Badge
              variant="count"
              count={unreadMessages}
              className="pointer-events-none absolute right-0.5 top-0.5 border-2 border-bg"
            />
          </span>
        ) : null}
        {config.search ? (
          <IconLink
            to="/search"
            label="Search"
            className={cn('text-text md:hidden', !config.settingsLink && '-mr-2.5')}
          >
            <Search size={24} strokeWidth={1.75} aria-hidden="true" />
          </IconLink>
        ) : null}
        {config.settingsLink ? (
          <IconLink to="/settings" label="Settings" className="-mr-2.5 text-text md:hidden">
            <Settings size={24} strokeWidth={1.75} aria-hidden="true" />
          </IconLink>
        ) : null}
      </div>
    </header>
    {/* Shell avatar menu: account-style entries. Sign out is a plain line; the demo has no account. */}
    <Sheet open={accountOpen} onClose={closeAccount} title={me.name} description={`@${me.handle}`}>
      <div className="flex flex-col pb-1">
        <Link to="/profile" onClick={closeAccount} className={MENU_ROW}>
          <CircleUserRound size={18} strokeWidth={1.75} aria-hidden="true" />
          Your profile
        </Link>
        <Link to="/activity" onClick={closeAccount} className={MENU_ROW}>
          <History size={18} strokeWidth={1.75} aria-hidden="true" />
          Your activity
        </Link>
        <Link to="/settings" onClick={closeAccount} className={MENU_ROW}>
          <Settings size={18} strokeWidth={1.75} aria-hidden="true" />
          Settings
        </Link>
        <button
          type="button"
          onClick={() => {
            closeAccount()
            toast.show('This demo has no account. Signing out clears nothing.')
          }}
          className={MENU_ROW}
        >
          <LogOut size={18} strokeWidth={1.75} aria-hidden="true" />
          Sign out
        </button>
      </div>
    </Sheet>
    </>
  )
}
