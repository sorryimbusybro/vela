import { ArrowLeft, Clapperboard, Volume2, VolumeX } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { TimeLimitBlock } from '../../components/ui/TimeLimitBlock'
import { repository } from '../../data/repository'
import { SHORTS_TABS, type ShortsTab } from '../../config'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { rankForYou, rankShorts } from '../../lib/rank'
import { hasShape } from '../../lib/shapes'
import { timeBudgetLeftMinutes } from '../../lib/time'
import { actions, useAppState } from '../../store/appStore'
import { getFeedSignals, getSessionUser } from '../../store/selectors'
import type { ContentItem, WatchProgress } from '../../types/models'
import { ShortItem } from './ShortItem'

function isShortsTab(value: string | null): value is ShortsTab {
  return SHORTS_TABS.some((tab) => tab.id === value)
}

interface ShortsFeedProps {
  shorts: ContentItem[]
  initialId?: string
  tab: ShortsTab
  getSaved: (id: string) => WatchProgress | undefined
}

function ShortsFeed({ shorts, initialId, tab, getSaved }: ShortsFeedProps) {
  const navigate = useNavigate()
  const state = useAppState()
  const [muted, setMuted] = useState(state.settings.mutedByDefault)
  const mutedPreference = state.settings.mutedByDefault
  useEffect(() => {
    setMuted(mutedPreference)
  }, [mutedPreference])
  const scrollerRef = useRef<HTMLDivElement>(null)
  const startIndex = Math.max(
    0,
    shorts.findIndex((short) => short.id === initialId),
  )
  const [active, setActive] = useState(startIndex)
  const activeRef = useRef(active)
  activeRef.current = active

  // Top chrome (back, feed tabs, mute) fades away while a clip plays so the video fills the screen.
  // Any touch, mouse move, wheel or key brings it back for a few seconds.
  const [chrome, setChrome] = useState(true)
  const playingRef = useRef(false)
  const hideTimer = useRef<number | null>(null)
  const scheduleHide = useCallback(() => {
    if (hideTimer.current !== null) window.clearTimeout(hideTimer.current)
    hideTimer.current = null
    if (!playingRef.current) return
    hideTimer.current = window.setTimeout(() => {
      hideTimer.current = null
      setChrome(false)
    }, 3200)
  }, [])
  const revealChrome = useCallback(() => {
    setChrome(true)
    scheduleHide()
  }, [scheduleHide])
  const onPausedChange = useCallback(
    (paused: boolean) => {
      playingRef.current = !paused
      setChrome(true)
      scheduleHide()
    },
    [scheduleHide],
  )
  useEffect(
    () => () => {
      if (hideTimer.current !== null) window.clearTimeout(hideTimer.current)
    },
    [],
  )

  // Land on the short from the URL before the first paint, so there is no flash of the first clip.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    scroller.scrollTop = startIndex * scroller.clientHeight
    // Only on mount. Later scrolls are driven by the user.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onScroll = () => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const height = scroller.clientHeight
    if (!height) return
    const next = Math.max(0, Math.min(shorts.length - 1, Math.round(scroller.scrollTop / height)))
    if (next !== activeRef.current) setActive(next)
  }

  // Keep the URL and the seen list in step with the visible short.
  useEffect(() => {
    const current = shorts[active]
    if (!current) return
    actions.markSeen([current.id])
    const query = tab === 'following' ? '?tab=following' : ''
    navigate(`/shorts/${current.id}${query}`, { replace: true })
  }, [active, shorts, tab, navigate])

  // Arrow keys move one short on desktop. Ignore keys typed in a sheet or input.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
      if (document.querySelector('[role="dialog"]')) return
      const target = event.target as HTMLElement | null
      if (target && target.closest('input, textarea, select, [contenteditable="true"]')) return
      const scroller = scrollerRef.current
      if (!scroller) return
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = Math.max(0, Math.min(shorts.length - 1, activeRef.current + step))
      if (next !== activeRef.current) scroller.scrollTo({ top: next * scroller.clientHeight, behavior: 'smooth' })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [shorts.length])

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    actions.updateSettings({ mutedByDefault: next })
  }
  // The browser refused unmuted autoplay: show the muted state the video actually has.
  const onBlocked = useCallback(() => setMuted(true), [])

  return (
    <div className="relative h-full w-full" onPointerDown={revealChrome} onPointerMove={revealChrome} onWheel={revealChrome} onKeyDown={revealChrome}>
      <div
        ref={scrollerRef}
        onScroll={onScroll}
        tabIndex={0}
        aria-label="Shorts feed"
        className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto overscroll-contain focus-visible:outline-none"
      >
        {shorts.map((short, index) => (
          <ShortItem
            key={short.id}
            short={short}
            active={index === active}
            near={!state.settings.dataSaver && Math.abs(index - active) <= 1}
            muted={muted}
            getSaved={getSaved}
            onBlocked={onBlocked}
            onPausedChange={index === active ? onPausedChange : undefined}
          />
        ))}
      </div>

      <div
        aria-hidden={!chrome}
        inert={!chrome}
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-scrim-strong to-transparent pb-8 transition-[opacity,transform] duration-200 ease-out',
          chrome ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0',
        )}
      >
        <div className="pointer-events-auto grid grid-cols-[44px_1fr_44px] items-center px-2 pt-[calc(env(safe-area-inset-top)+8px)] md:pt-3">
          <Link
            to="/"
            aria-label="Back to Home"
            className="inline-flex size-11 items-center justify-center rounded-full text-on-accent transition-colors duration-[120ms] hover:bg-on-accent/15"
          >
            <ArrowLeft size={24} aria-hidden="true" />
          </Link>
          <nav aria-label="Shorts feeds" className="flex items-center justify-center gap-6">
            {SHORTS_TABS.map((item) => {
              const activeTab = item.id === tab
              return (
                <Link
                  key={item.id}
                  to={item.id === 'foryou' ? '/shorts' : `/shorts?tab=${item.id}`}
                  aria-current={activeTab ? 'page' : undefined}
                  className={cn(
                    'relative py-2 text-[15px] leading-5 transition-colors duration-[120ms]',
                    activeTab
                      ? 'font-semibold text-on-accent after:absolute after:bottom-0 after:left-1/2 after:h-0.5 after:w-5 after:-translate-x-1/2 after:rounded-full after:bg-on-accent'
                      : 'font-medium text-on-accent/75 hover:text-on-accent',
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute shorts' : 'Mute shorts'}
            className="inline-flex size-11 items-center justify-center justify-self-end rounded-full text-on-accent transition-colors duration-[120ms] hover:bg-on-accent/15"
          >
            {muted ? <VolumeX size={22} aria-hidden="true" /> : <Volume2 size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  )
}

export function ShortsPage() {
  usePageTitle('Shorts')
  const { id } = useParams()
  const [params] = useSearchParams()
  const tabParam = params.get('tab')
  const tab: ShortsTab = isShortsTab(tabParam) ? tabParam : 'foryou'
  const state = useAppState()
  const stateRef = useRef(state)
  stateRef.current = state
  const getSaved = useCallback(
    (contentId: string): WatchProgress | undefined => stateRef.current.watchProgress.find((entry) => entry.contentId === contentId),
    [],
  )
  const me = getSessionUser(state)
  const followedIds = useMemo(
    () => state.follows.filter((follow) => follow.userId === me.id).map((follow) => follow.targetId),
    [state.follows, me.id],
  )
  // Depend on uploads and follows, not the whole state: watching a short marks it seen, and that
  // state change must not rebuild the feed list.
  const ownIds = useMemo(() => state.uploads.map((item) => item.id), [state.uploads])
  const shorts = useMemo(() => {
    const pool = [...state.uploads, ...repository.getSeedContent()].filter((item) => hasShape(item, 'short'))
    if (tab === 'foryou') {
      // For You uses the same real signals as the Home feed: likes, saves, watch-through, skips, feedback.
      const signals = getFeedSignals(state)
      const hidden = new Set(state.notInterested)
      return rankForYou(pool.filter((item) => !hidden.has(item.id)), signals, null)
    }
    return rankShorts(pool, { tab, followedIds, ownIds })
    // Watching a short changes `seen` and must not rebuild the list, so read the tuning fields only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.uploads, state.likes, state.saves, state.comments, state.watchProgress, state.notInterested, state.feedback, state.lessTopics, state.follows, state.settings.mutedTopics, state.settings.hiddenWords, tab, followedIds, ownIds])

  // Time budget: soft block when the daily limit is spent, and a quiet line when 5 minutes or less remain.
  const left = timeBudgetLeftMinutes(state.timeBudget, state.watchSessions)
  const leftMinutes = left === null ? null : Math.ceil(left)
  const spent = leftMinutes !== null && leftMinutes <= 0
  const near = leftMinutes !== null && leftMinutes > 0 && leftMinutes <= 5

  return (
    <section className="relative mx-auto h-dvh w-full max-w-[430px] overflow-hidden bg-bg md:h-[calc(100dvh-56px)] md:border-x md:border-line xl:h-[calc(100dvh-64px)]">
      {spent ? (
        <div className="flex h-full items-center justify-center">
          <TimeLimitBlock />
        </div>
      ) : shorts.length === 0 ? (
        <div className="flex h-full items-center justify-center">
          <EmptyState
            icon={Clapperboard}
            title="No shorts from people you follow"
            help="Follow creators to see their shorts here. For You has all 16 clips."
            action={
              <ButtonLink to="/shorts" variant="secondary" size="sm">
                For You
              </ButtonLink>
            }
          />
        </div>
      ) : (
        <ShortsFeed key={tab} shorts={shorts} initialId={id} tab={tab} getSaved={getSaved} />
      )}
      {near && !spent ? (
        <div
          role="status"
          className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+62px)] z-40 flex justify-center"
        >
          <span className="rounded-full bg-scrim-strong/85 px-3 py-1 text-meta font-medium text-on-accent">
            {leftMinutes} {leftMinutes === 1 ? 'minute' : 'minutes'} left today
          </span>
        </div>
      ) : null}
    </section>
  )
}
