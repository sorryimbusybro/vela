import {
  Bell,
  Bookmark,
  CircleUserRound,
  Clapperboard,
  Clock,
  Heart,
  History,
  House,
  ListVideo,
  Plus,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { MOODS } from '../../config'
import { cn } from '../../lib/cn'
import { MOOD_ICONS } from '../../lib/moodIcons'
import { useAppState } from '../../store/appStore'
import { useChannels } from '../../hooks/useChannels'
import { getInboxCounts, getSessionUser } from '../../store/selectors'
import { Badge } from '../ui/Badge'
import { Logo, SailMark } from '../ui/Logo'

interface RailItemProps {
  to: string
  icon: LucideIcon
  label: string
  active: boolean
  badge?: number
}

function RailItem({ to, icon: Icon, label, active, badge = 0 }: RailItemProps) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex w-full items-center text-text-2 transition-colors duration-[120ms] ease-out hover:bg-surface-2 hover:text-text active:bg-surface-3',
        'flex-col justify-center gap-1 rounded-[8px] px-1 py-1.5 text-micro font-medium leading-[14px]',
        'xl:h-9 xl:flex-row xl:justify-start xl:gap-2.5 xl:rounded-[8px] xl:px-2.5 xl:py-0 xl:text-body-sm',
        active && 'bg-accent-soft font-semibold text-accent hover:bg-accent-soft hover:text-accent active:bg-accent-soft xl:font-semibold',
      )}
    >
      <Icon size={20} strokeWidth={active ? 2 : 1.8} aria-hidden="true" className="size-5 shrink-0" />
      <span className="min-w-0 flex-1 truncate text-center xl:text-left">{label}</span>
      {badge > 0 ? (
        <Badge variant="count" count={badge} label={`${badge} unread`} className="hidden xl:inline-flex" />
      ) : null}
    </Link>
  )
}

function GroupLabel({ children }: { children: string }) {
  return <p className="hidden px-2.5 pb-0.5 pt-1.5 text-micro font-medium leading-4 text-text-3 xl:block">{children}</p>
}

export function SideRail() {
  const { pathname, search } = useLocation()
  const state = useAppState()
  useChannels()
  const params = new URLSearchParams(search)
  const collection = params.get('collection')
  const me = getSessionUser(state)
  const unread = getInboxCounts(state).total
  const youActive = ['/profile', `/u/${me.handle}`, `/u/${me.id}`, `/@${me.handle}`, `/@${me.id}`].includes(pathname)

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[68px] flex-col gap-1.5 overflow-y-auto border-r border-line bg-bg px-2 pb-3 md:flex xl:w-[216px] xl:px-2.5">
      <Link to="/" aria-label="Vela home" className="flex h-12 shrink-0 items-center justify-center xl:justify-start xl:px-2">
        <span className="xl:hidden">
          <SailMark size={24} />
        </span>
        <span className="hidden xl:inline-flex">
          <Logo />
        </span>
      </Link>

      <nav aria-label="Primary" className="flex flex-col gap-1">
        <RailItem to="/" icon={House} label="Home" active={pathname === '/'} />
        <RailItem to="/shorts" icon={Clapperboard} label="Shorts" active={pathname.startsWith('/shorts')} />
        <RailItem to="/upload" icon={Plus} label="Create" active={pathname === '/upload'} />
        <RailItem
          to="/inbox"
          icon={Bell}
          label="Inbox"
          active={pathname === '/inbox' || pathname.startsWith('/inbox/') || pathname === '/catchup'}
          badge={unread}
        />
        <RailItem to="/profile" icon={CircleUserRound} label="You" active={youActive} />
      </nav>

      <nav aria-label="Library" className="flex flex-col gap-1">
        <GroupLabel>Library</GroupLabel>
        <RailItem
          to="/communities"
          icon={UsersRound}
          label="Communities"
          active={pathname === '/communities' || pathname.startsWith('/c/')}
        />
        <RailItem to="/shelf" icon={Bookmark} label="Library" active={pathname === '/shelf'} />
        <RailItem
          to="/playlists"
          icon={ListVideo}
          label="Playlists"
          active={pathname === '/playlists' || pathname.startsWith('/playlists/') || pathname === '/create/playlist'}
        />
        <RailItem
          to="/shelf/col_watch_later"
          icon={Clock}
          label="Watch later"
          active={pathname === '/shelf/col_watch_later'}
        />
        <RailItem
          to="/profile?tab=liked"
          icon={Heart}
          label="Liked"
          active={pathname === '/profile' && collection === 'liked'}
        />
        <RailItem
          to="/activity?view=history"
          icon={History}
          label="History"
          active={pathname === '/activity'}
        />
      </nav>

      <nav aria-label="Moods" className="flex flex-col gap-1">
        <GroupLabel>Moods</GroupLabel>
        {MOODS.map((mood) => (
          <RailItem
            key={mood.id}
            to={`/mood/${mood.id}`}
            icon={MOOD_ICONS[mood.id]}
            label={mood.label}
            active={pathname === `/mood/${mood.id}` || pathname === `/moods/${mood.id}`}
          />
        ))}
      </nav>

      <div className="hidden pt-2 xl:block">
        <p className="px-3 pb-1 text-meta font-medium leading-4 text-text-3">Following</p>
        <p className="px-3 text-meta text-text-3">Channels you follow will appear here.</p>
      </div>
    </aside>
  )
}
