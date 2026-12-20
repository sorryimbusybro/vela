import { ArrowLeft, Bell, Search, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useMatches, useNavigate, useParams } from 'react-router'
import { MY_HANDLE, MY_NAME } from '../../config'
import { cn } from '../../lib/cn'
import { useAppState } from '../../store/appStore'
import { getSessionUser } from '../../store/selectors'
import { readRouteHandle, type TopBarConfig } from '../../types/chrome'
import { Avatar } from '../ui/Avatar'
import { ButtonLink } from '../ui/Button'
import { IconButton, IconLink } from '../ui/IconButton'
import { Logo } from '../ui/Logo'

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

export function TopBar() {
  const matches = useMatches()
  const params = useParams()
  const navigate = useNavigate()
  const scrolled = useScrolled()
  const state = useAppState()
  const me = getSessionUser(state)
  const config = findTopBar(matches)

  if (!config) return null

  const resolvedTitle = typeof config.title === 'function' ? config.title(params) : config.title
  const isOwnProfile = config.mode === 'profile' && params.handle === MY_HANDLE
  const title = config.mode === 'profile' ? (isOwnProfile ? 'You' : `@${params.handle ?? ''}`) : (resolvedTitle ?? '')
  const showBack = config.mode === 'back' || (config.mode === 'profile' && !isOwnProfile)
  const showLockup = config.mode === 'lockup'

  const goBack = () => {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  return (
    <header
      className={cn(
        'sticky top-0 z-30 border-b bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur-md transition-[border-color] duration-150',
        scrolled ? 'border-line' : 'border-transparent',
        config.phoneOverlay && 'hidden md:block',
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
          <IconLink to="/inbox" label="Inbox" className="text-text">
            <Bell size={24} strokeWidth={1.75} aria-hidden="true" />
          </IconLink>
          <Link to={`/u/${MY_HANDLE}`} aria-label="Your profile" className="ml-1 rounded-full">
            <Avatar name={MY_NAME} src={me.avatarUrl} size={32} alt={me.name} />
          </Link>
        </div>

        {config.search ? (
          <IconLink to="/search" label="Search" className="-mr-2.5 text-text md:hidden">
            <Search size={24} strokeWidth={1.75} aria-hidden="true" />
          </IconLink>
        ) : null}
      </div>
    </header>
  )
}
