import { ArrowLeft, Bell, Search, Upload } from 'lucide-react'
import { Link, useMatches, useNavigate, useParams } from 'react-router'
import { MY_HANDLE, MY_NAME } from '../../config'
import { cn } from '../../lib/cn'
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

export function TopBar() {
  const matches = useMatches()
  const params = useParams()
  const navigate = useNavigate()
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
        'sticky top-0 z-30 border-b border-line bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur',
        config.phoneOverlay && 'hidden md:block',
      )}
    >
      <div className="flex h-[52px] items-center gap-2 px-2 md:h-14 md:px-6 xl:h-16 xl:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-1 md:gap-2">
          {showBack ? (
            <IconButton label="Go back" onClick={goBack}>
              <ArrowLeft size={24} aria-hidden="true" />
            </IconButton>
          ) : null}
          {showLockup ? (
            <Link to="/" aria-label="Vela home" className="rounded-md px-2 py-1 md:hidden">
              <Logo />
            </Link>
          ) : (
            <span className="truncate px-2 text-title-2 text-text md:px-0 md:text-body-strong">{title}</span>
          )}
        </div>

        <Link
          to="/search"
          aria-label="Search Vela"
          className="hidden h-11 w-full max-w-[480px] items-center gap-2 rounded-full bg-surface-2 pl-4 pr-1 text-body text-text-2 transition-colors duration-[120ms] hover:bg-surface-3 md:flex xl:h-12 xl:max-w-[560px]"
        >
          <Search size={20} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">Search Vela</span>
          <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-bg text-text xl:size-10">
            <Search size={20} />
          </span>
        </Link>

        <div className="hidden flex-1 items-center justify-end gap-1 md:flex xl:gap-2">
          <ButtonLink to="/upload" variant="secondary" className="hidden xl:inline-flex">
            <Upload size={20} aria-hidden="true" />
            Upload
          </ButtonLink>
          <IconLink to="/upload" label="Upload" className="xl:hidden">
            <Upload size={22} aria-hidden="true" />
          </IconLink>
          <IconLink to="/inbox" label="Inbox">
            <Bell size={22} aria-hidden="true" />
          </IconLink>
          <Link to={`/u/${MY_HANDLE}`} aria-label="Your profile" className="ml-1 rounded-full">
            <Avatar name={MY_NAME} size={32} />
          </Link>
        </div>

        {config.search ? (
          <IconLink to="/search" label="Search" className="md:hidden">
            <Search size={24} aria-hidden="true" />
          </IconLink>
        ) : null}
      </div>
    </header>
  )
}
