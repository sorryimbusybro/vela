import { Bell, Clapperboard, House, Plus } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { MY_HANDLE } from '../../config'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'
import { useAppState } from '../../store/appStore'
import { getSessionUser, unreadNotifications } from '../../store/selectors'
import { Badge } from '../ui/Badge'

const SLOT = 'flex h-14 flex-col items-center justify-center gap-0.5 transition-colors duration-[120ms] ease-out'

function SlotLabel({ active, children }: { active: boolean; children: string }) {
  return <span className={cn('text-nav', active ? 'font-semibold' : 'font-medium')}>{children}</span>
}

export function BottomBar() {
  const { pathname } = useLocation()
  const state = useAppState()
  const me = getSessionUser(state)
  const unread = unreadNotifications(state, me.id).filter((notification) => !notification.read).length
  const youPaths = ['/profile', `/u/${MY_HANDLE}`, '/u/u_me', `/@${MY_HANDLE}`, '/@u_me']
  const active = {
    home: pathname === '/',
    shorts: pathname.startsWith('/shorts'),
    inbox: pathname === '/inbox' || pathname.startsWith('/inbox/') || pathname === '/catchup',
    you: youPaths.includes(pathname) || pathname === '/settings' || pathname.startsWith('/settings/'),
  }

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-14 grid-cols-5">
        <li>
          <Link
            to="/"
            aria-current={active.home ? 'page' : undefined}
            className={cn(SLOT, active.home ? 'text-accent' : 'text-text-2 hover:text-text')}
          >
            <House size={24} strokeWidth={active.home ? 2 : 1.75} fill={active.home ? 'currentColor' : 'none'} aria-hidden="true" />
            <SlotLabel active={active.home}>Home</SlotLabel>
          </Link>
        </li>
        <li>
          <Link
            to="/shorts"
            aria-current={active.shorts ? 'page' : undefined}
            className={cn(SLOT, active.shorts ? 'text-accent' : 'text-text-2 hover:text-text')}
          >
            <Clapperboard size={24} strokeWidth={active.shorts ? 2 : 1.75} fill={active.shorts ? 'currentColor' : 'none'} aria-hidden="true" />
            <SlotLabel active={active.shorts}>Shorts</SlotLabel>
          </Link>
        </li>
        <li>
          <Link
            to="/upload"
            aria-label="Create"
            title="Create"
            aria-current={pathname === '/upload' ? 'page' : undefined}
            className="flex h-14 items-center justify-center"
          >
            <span className="grid size-11 place-items-center rounded-full bg-accent-fill text-on-accent transition-[transform,background-color] duration-[120ms] ease-out hover:bg-accent-fill-hover active:scale-[0.95] active:bg-accent-fill-press">
              <Plus size={24} strokeWidth={2.25} aria-hidden="true" />
            </span>
          </Link>
        </li>
        <li>
          <Link
            to="/inbox"
            aria-current={active.inbox ? 'page' : undefined}
            className={cn(SLOT, active.inbox ? 'text-accent' : 'text-text-2 hover:text-text')}
          >
            <span className="relative">
              <Bell size={24} strokeWidth={active.inbox ? 2 : 1.75} fill={active.inbox ? 'currentColor' : 'none'} aria-hidden="true" />
              {unread > 0 ? (
                <Badge variant="count" count={unread} label={`${unread} unread`} className="absolute -right-2.5 -top-1.5 border-2 border-bg" />
              ) : null}
            </span>
            <SlotLabel active={active.inbox}>Inbox</SlotLabel>
          </Link>
        </li>
        <li>
          <Link
            to="/profile"
            aria-current={active.you ? 'page' : undefined}
            className={cn(SLOT, active.you ? 'text-accent' : 'text-text-2 hover:text-text')}
          >
            <Avatar
              name={me.name}
              src={me.avatarUrl}
              alt={me.name}
              size={24}
              className={cn(active.you && 'ring-2 ring-accent ring-offset-2 ring-offset-bg')}
            />
            <SlotLabel active={active.you}>You</SlotLabel>
          </Link>
        </li>
      </ul>
    </nav>
  )
}
