import { useMemo } from 'react'
import { useParams } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { ChipLink, ChipRow } from '../../components/ui/Chip'
import { EmptyState } from '../../components/ui/EmptyState'
import { MOODS, type MoodId } from '../../config'
import { usePageTitle } from '../../hooks/usePageTitle'
import { MOOD_ICONS } from '../../lib/moodIcons'
import { rankMix } from '../../lib/rank'
import { useAppState } from '../../store/appStore'
import { getAllContent, getSessionUser } from '../../store/selectors'
import type { Mood } from '../../types/models'
import { ClipCard } from '../home/ClipCard'
import { PostCard } from '../home/PostCard'
import { NotFoundPage } from '../../pages/NotFoundPage'

const MOOD_COPY: Record<MoodId, string> = {
  chill: 'Slow, calm posts and clips for an easy pace.',
  hype: 'Fast, loud and full of energy.',
  learn: 'How-to clips and things worth knowing.',
  funny: 'Posts and clips made to get a laugh.',
  latenight: 'Quiet picks for after dark.',
}

/** /mood/:name: every post, short and video tagged with this mood, in the Mix order. */
export function MoodPage() {
  const { mood } = useParams()
  const state = useAppState()
  const meta = MOODS.find((item) => item.id === mood)
  usePageTitle(meta ? meta.label : 'Mood')

  const items = useMemo(() => getAllContent(state), [state])
  const me = getSessionUser(state)
  const followedIds = useMemo(
    () => state.follows.filter((follow) => follow.userId === me.id).map((follow) => follow.targetId),
    [state.follows, me.id],
  )
  const ownIds = useMemo(() => state.uploads.map((item) => item.id), [state.uploads])
  const feed = useMemo(() => {
    if (!meta) return []
    return rankMix(items, {
      mood: meta.id as Mood,
      followedIds,
      seen: state.seen,
      notInterested: state.notInterested,
      ownIds,
    })
  }, [items, meta, followedIds, ownIds, state.seen, state.notInterested])

  if (!meta) return <NotFoundPage />

  const Icon = MOOD_ICONS[meta.id]

  return (
    <div className="mx-auto w-full max-w-[600px] pb-6">
      <header className="flex flex-col items-center px-4 pt-5 text-center">
        <span aria-hidden="true" className="grid size-[72px] place-items-center rounded-full border border-line bg-surface-2 text-accent">
          <Icon size={30} strokeWidth={1.75} />
        </span>
        <h1 className="mt-3 text-title-2 text-text">{meta.label}</h1>
        <p className="mt-0.5 max-w-[320px] text-body-sm text-text-2">{MOOD_COPY[meta.id]}</p>
        <p className="mt-1 text-meta tabular-nums text-text-2">
          {feed.length} {feed.length === 1 ? 'item' : 'items'}
        </p>
      </header>

      <ChipRow label="Moods" className="mt-4 px-4 md:px-4">
        {MOODS.map((item) => (
          <ChipLink key={item.id} to={`/mood/${item.id}`} selected={item.id === meta.id} icon={MOOD_ICONS[item.id]}>
            {item.label}
          </ChipLink>
        ))}
      </ChipRow>

      {feed.length === 0 ? (
        <EmptyState
          icon={Icon}
          title={`Nothing in ${meta.label} yet`}
          help="Posts, videos and shorts with this mood show up here. Pick a mood on the Create post screen to add yours."
          action={
            <ButtonLink to="/" variant="secondary" size="sm">
              For you
            </ButtonLink>
          }
        />
      ) : (
        <div className="mt-1">
          {feed.map((item, index) =>
            item.kind === 'post' ? (
              <PostCard key={item.id} item={item} eager={index === 0} />
            ) : item.kind === 'short' || item.kind === 'video' ? (
              <ClipCard key={item.id} item={item} />
            ) : null,
          )}
        </div>
      )}
    </div>
  )
}
