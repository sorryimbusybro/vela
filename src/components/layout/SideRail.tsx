import {
  Bell,
  Bookmark,
  CircleUserRound,
  Clapperboard,
  Clock,
  Heart,
  History,
  House,
  type LucideIcon,
} from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { MOODS, MY_HANDLE } from '../../config'
import { cn } from '../../lib/cn'
import { MOOD_ICONS } from '../../lib/moodIcons'
import { Logo, SailMark } from '../ui/Logo'

interface RailItemProps {
  to: string
  icon: LucideIcon
  label: string
  active: boolean
}

function RailItem({ to, icon: Icon, label, active }: RailItemProps) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex w-full items-center text-text-2 transition-colors duration-[120ms] ease-out hover:bg-bg hover:text-text',
        'flex-col justify-center gap-1 rounded-md px-1 py-2 text-[10px] font-semibold leading-[14px]',
        'xl:h-10 xl:flex-row xl:justify-start xl:gap-3 xl:rounded-[10px] xl:px-3 xl:py-0 xl:text-body-sm xl:font-medium',
        active && 'bg-surface-2 text-text',
      )}
    >
      <Icon size={20} strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" className="size-6 shrink-0 xl:size-5" />
      <span className="truncate">{label}</span>
    </Link>
  )
}

function GroupLabel({ children }: { children: string }) {
  return <p className="hidden px-3 pb-1 pt-4 text-meta text-text-3 xl:block">{children}</p>
}

export function SideRail() {
  const { pathname, search } = useLocation()
  const params = new URLSearchParams(search)
  const libraryType = params.get('type')
  const collection = params.get('collection')

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[76px] flex-col overflow-y-auto border-r border-line bg-surface px-2 md:flex xl:w-[232px] xl:px-3">
      <Link to="/" aria-label="Vela home" className="flex h-16 shrink-0 items-center justify-center xl:justify-start xl:px-3">
        <span className="xl:hidden">
          <SailMark size={28} />
        </span>
        <span className="hidden xl:inline-flex">
          <Logo />
        </span>
      </Link>

      <nav aria-label="Primary" className="flex flex-col gap-1">
        <GroupLabel>Vela</GroupLabel>
        <RailItem to="/" icon={House} label="Home" active={pathname === '/'} />
        <RailItem to="/shorts" icon={Clapperboard} label="Shorts" active={pathname.startsWith('/shorts')} />
        <RailItem
          to="/inbox"
          icon={Bell}
          label="Inbox"
          active={pathname === '/inbox' || pathname === '/catchup'}
        />
        <RailItem
          to={`/u/${MY_HANDLE}`}
          icon={CircleUserRound}
          label="You"
          active={pathname === `/u/${MY_HANDLE}`}
        />
      </nav>

      <nav aria-label="Library" className="flex flex-col gap-1">
        <GroupLabel>Library</GroupLabel>
        <RailItem
          to="/library"
          icon={Bookmark}
          label="Library"
          active={pathname === '/library' && !libraryType && !collection}
        />
        <RailItem
          to="/library?type=playlists"
          icon={Clapperboard}
          label="Playlists"
          active={pathname === '/library' && libraryType === 'playlists'}
        />
        <RailItem
          to="/library?collection=watch-later"
          icon={Clock}
          label="Watch later"
          active={pathname === '/library' && collection === 'watch-later'}
        />
        <RailItem
          to="/library?collection=liked"
          icon={Heart}
          label="Liked"
          active={pathname === '/library' && collection === 'liked'}
        />
        <RailItem to="/history" icon={History} label="History" active={pathname === '/history'} />
      </nav>

      <nav aria-label="Moods" className="flex flex-col gap-1">
        <GroupLabel>Moods</GroupLabel>
        {MOODS.map((mood) => (
          <RailItem
            key={mood.id}
            to={`/moods/${mood.id}`}
            icon={MOOD_ICONS[mood.id]}
            label={mood.label}
            active={pathname === `/moods/${mood.id}`}
          />
        ))}
      </nav>

      <div className="hidden pt-4 xl:block">
        <p className="px-3 pb-1 text-meta text-text-3">Following</p>
        <p className="px-3 text-meta text-text-3">Channels you follow will appear here.</p>
      </div>
    </aside>
  )
}
