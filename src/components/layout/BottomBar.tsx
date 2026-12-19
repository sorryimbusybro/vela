import { Bell, Clapperboard, House, Plus } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { MY_HANDLE, MY_NAME } from '../../config'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'

function SlotLabel({ active, children }: { active: boolean; children: string }) {
  return (
    <>
      <span className="text-nav">{children}</span>
      <span aria-hidden="true" className={cn('size-1 rounded-full bg-accent transition-opacity duration-[120ms]', active ? 'opacity-100' : 'opacity-0')} />
    </>
  )
}

const SLOT = 'flex h-14 flex-col items-center justify-center gap-[2px] transition-colors duration-[120ms] ease-out'

export function BottomBar() {
  const { pathname } = useLocation()
  const active = {
    home: pathname === '/',
    shorts: pathname.startsWith('/shorts'),
    inbox: pathname === '/inbox' || pathname === '/catchup',
    you: pathname === `/u/${MY_HANDLE}` || pathname === '/settings' || pathname.startsWith('/settings/'),
  }

  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid h-14 grid-cols-5">
        <li>
          <Link to="/" aria-current={active.home ? 'page' : undefined} className={cn(SLOT, active.home ? 'text-text' : 'text-text-2')}>
            <House size={24} strokeWidth={active.home ? 2.25 : 1.75} aria-hidden="true" />
            <SlotLabel active={active.home}>Home</SlotLabel>
          </Link>
        </li>
        <li>
          <Link to="/shorts" aria-current={active.shorts ? 'page' : undefined} className={cn(SLOT, active.shorts ? 'text-text' : 'text-text-2')}>
            <Clapperboard size={24} strokeWidth={active.shorts ? 2.25 : 1.75} aria-hidden="true" />
            <SlotLabel active={active.shorts}>Shorts</SlotLabel>
          </Link>
        </li>
        <li>
          <Link to="/upload" aria-current={pathname === '/upload' ? 'page' : undefined} className={cn(SLOT, 'text-text-2')}>
            <span className="grid h-8 w-11 place-items-center rounded-full bg-accent text-on-accent transition-transform duration-[120ms] ease-out active:scale-[0.97]">
              <Plus size={22} strokeWidth={2.25} aria-hidden="true" />
            </span>
            <span className="text-nav">Create</span>
          </Link>
        </li>
        <li>
          <Link to="/inbox" aria-current={active.inbox ? 'page' : undefined} className={cn(SLOT, active.inbox ? 'text-text' : 'text-text-2')}>
            <Bell size={24} strokeWidth={active.inbox ? 2.25 : 1.75} aria-hidden="true" />
            <SlotLabel active={active.inbox}>Inbox</SlotLabel>
          </Link>
        </li>
        <li>
          <Link to={`/u/${MY_HANDLE}`} aria-current={active.you ? 'page' : undefined} className={cn(SLOT, active.you ? 'text-text' : 'text-text-2')}>
            <Avatar name={MY_NAME} size={24} />
            <SlotLabel active={active.you}>You</SlotLabel>
          </Link>
        </li>
      </ul>
    </nav>
  )
}
