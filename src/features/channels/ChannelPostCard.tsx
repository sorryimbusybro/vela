import { Check, Link2, Pause, Play, SmilePlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Avatar } from '../../components/ui/Avatar'
import { useToast } from '../../components/ui/Toast'
import {
  CHANNEL_REACTIONS,
  channelsActions,
  isChannelMember,
  kindLabel,
  myReaction,
  pollState,
  reactionTallies,
  type ChannelsData,
} from '../../lib/channels'
import { cn } from '../../lib/cn'
import { formatDuration, relativeTime } from '../../lib/format'
import { safeExternalUrl } from '../../lib/links'
import { useAppState } from '../../store/appStore'
import { getUser } from '../../store/selectors'
import type { Channel, ChannelPost } from '../../types/models'

const SMALL_BTN =
  'inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-sm border px-2 text-meta font-medium leading-none transition-colors duration-[120ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function VoiceNote({ url, durationSec }: { url: string; durationSec: number | null }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [total, setTotal] = useState(durationSec ?? 0)
  const [failed, setFailed] = useState(false)
  const shownTotal = total > 0 ? total : durationSec ?? 0
  const percent = shownTotal > 0 ? Math.min(100, (current / shownTotal) * 100) : 0

  const toggle = () => {
    const audio = audioRef.current
    if (!audio) {
      setFailed(true)
      return
    }
    if (playing) {
      audio.pause()
      return
    }
    if (failed) {
      setFailed(false)
      audio.load()
    }
    void audio.play().catch(() => {
      setFailed(true)
      setPlaying(false)
    })
  }

  return (
    <div className="flex items-center gap-2.5 rounded-md border border-line bg-surface-2 px-2.5 py-2">
      <audio
        ref={audioRef}
        src={url}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false)
          setCurrent(0)
        }}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime || 0)}
        onLoadedMetadata={(event) => {
          const length = event.currentTarget.duration
          if (Number.isFinite(length) && length > 0) setTotal(length)
        }}
        onError={() => setFailed(true)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-fill text-on-accent transition-colors duration-[120ms] hover:bg-accent-fill-hover active:bg-accent-fill-press"
      >
        {playing ? <Pause size={18} strokeWidth={2} aria-hidden="true" /> : <Play size={18} strokeWidth={2} aria-hidden="true" className="ml-0.5" />}
      </button>
      <span className="min-w-0 flex-1">
        <span className="block h-1 w-full overflow-hidden rounded-full bg-line" aria-hidden="true">
          <span className="block h-full rounded-full bg-accent transition-[width] duration-150" style={{ width: `${percent}%` }} />
        </span>
        <span className="mt-1.5 flex items-center justify-between text-micro text-text-2">
          <span>Voice note{failed ? ' · cannot play here' : ''}</span>
          <span className="tabular-nums">
            {formatDuration(Math.max(0, current))} / {formatDuration(Math.max(0, shownTotal))}
          </span>
        </span>
      </span>
    </div>
  )
}

function PollBlock({ post, channel, data, meId }: { post: ChannelPost; channel: Channel; data: ChannelsData; meId: string }) {
  const toast = useToast()
  const state = pollState(data, post, meId)
  if (!state) return null
  const member = isChannelMember(data, channel.id, meId)
  const canVote = member && !state.closed
  const showResults = state.closed || state.myOptionId !== null
  const hoursLeft = Math.max(0, Math.ceil((new Date(state.closesAt).getTime() - Date.now()) / 3600000))
  const vote = (optionId: string) => {
    const result = channelsActions.votePoll(post.id, meId, optionId)
    if (!result.ok) toast.show(result.reason, { tone: 'error' })
  }
  return (
    <div className="rounded-md border border-line bg-surface p-2.5">
      <p className="text-body font-semibold text-text">{state.question}</p>
      <div className="mt-2 flex flex-col gap-1.5" role="group" aria-label={`Poll: ${state.question}`}>
        {state.options.map((option) => {
          const content = (
            <>
              {showResults ? (
                <span
                  aria-hidden="true"
                  className={cn('absolute inset-y-0 left-0 transition-[width] duration-200', option.mine ? 'bg-accent-soft' : 'bg-surface-3')}
                  style={{ width: `${option.percent}%` }}
                />
              ) : null}
              <span className="relative flex min-w-0 flex-1 items-center gap-1.5 text-body-sm text-text">
                {option.mine ? <Check size={15} strokeWidth={2.2} aria-hidden="true" className="shrink-0 text-accent" /> : null}
                <span className="truncate">{option.label}</span>
              </span>
              {showResults ? (
                <span className="relative shrink-0 text-meta font-semibold tabular-nums text-text">
                  {option.percent}%
                  <span className="ml-1 font-normal text-text-3">
                    {option.votes} {option.votes === 1 ? 'vote' : 'votes'}
                  </span>
                </span>
              ) : null}
            </>
          )
          return canVote ? (
            <button
              key={option.id}
              type="button"
              onClick={() => vote(option.id)}
              aria-pressed={option.mine}
              aria-label={`Vote ${option.label}${showResults ? `, ${option.percent} percent, ${option.votes} votes` : ''}`}
              className={cn(
                'relative flex h-11 w-full items-center justify-between gap-2 overflow-hidden rounded-sm border px-2.5 text-left transition-colors duration-[120ms] ease-out hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                option.mine ? 'border-accent' : 'border-line bg-surface-2',
              )}
            >
              {content}
            </button>
          ) : (
            <div
              key={option.id}
              aria-label={`${option.label}${showResults ? `, ${option.percent} percent, ${option.votes} votes` : ''}`}
              className={cn('relative flex h-11 w-full items-center justify-between gap-2 overflow-hidden rounded-sm border px-2.5', option.mine ? 'border-accent' : 'border-line bg-surface-2')}
            >
              {content}
            </div>
          )
        })}
      </div>
      <p className="mt-2 flex items-center justify-between gap-2 text-meta text-text-2">
        <span>
          {state.closed ? `Closed · ${state.totalVotes} ${state.totalVotes === 1 ? 'vote' : 'votes'}` : `${state.totalVotes} ${state.totalVotes === 1 ? 'vote' : 'votes'} · closes in ${hoursLeft}${hoursLeft === 1 ? ' hour' : ' hours'}`}
        </span>
        {channel.ownerId === meId && !state.closed ? (
          <button
            type="button"
            onClick={() => {
              const result = channelsActions.closePoll(post.id, meId)
              toast.show(result.ok ? 'Poll closed' : result.reason, result.ok ? { tone: 'success' } : { tone: 'error' })
            }}
            className={cn(SMALL_BTN, 'border-line bg-surface text-text hover:bg-surface-2')}
          >
            Close poll
          </button>
        ) : null}
      </p>
      {!member && channel.ownerId !== meId ? <p className="mt-1 text-meta text-text-3">Join the channel to vote.</p> : null}
    </div>
  )
}

function LinkCard({ url, title, description }: { url: string; title: string; description: string }) {
  const href = safeExternalUrl(url)
  let host = ''
  try {
    host = new URL(url).hostname.replace(/^www\./, '')
  } catch {
    host = url
  }
  const body = (
    <>
      <span className="flex items-center gap-1.5 text-meta text-text-2">
        <Link2 size={14} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
        <span className="truncate">{host}</span>
      </span>
      <span className="mt-0.5 block text-body font-semibold text-text">{title || host}</span>
      {description ? <span className="mt-0.5 line-clamp-2 block text-meta text-text-2">{description}</span> : null}
    </>
  )
  const className = 'block rounded-md border border-line bg-surface-2 px-3 py-2.5 text-left transition-colors duration-[120ms] ease-out hover:border-line-strong'
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" aria-label={`Open link: ${title || host}`} className={className}>
      {body}
    </a>
  ) : (
    <div className={className}>{body}</div>
  )
}

/**
 * One channel post. No replies and no comment threads. Reactions are a fixed set of six, counts
 * only, one per person per post. Who reacted is never shown.
 */
export function ChannelPostCard({ post, channel, data }: { post: ChannelPost; channel: Channel; data: ChannelsData }) {
  const state = useAppState()
  const toast = useToast()
  const meId = state.sessionUserId
  const owner = getUser(state, channel.ownerId)
  const [pickerOpen, setPickerOpen] = useState(false)
  const tallies = reactionTallies(data, post.id, meId)
  const mine = myReaction(data, post.id, meId)
  const member = isChannelMember(data, channel.id, meId)
  const postId = `post-${post.id}`

  const react = (emoji: string) => {
    if (!member) {
      toast.show('Join the channel to react.')
      return
    }
    const result = channelsActions.react(post.id, meId, emoji)
    if (!result.ok) toast.show(result.reason, { tone: 'error' })
    setPickerOpen(false)
  }

  return (
    <article id={postId} aria-label={`${kindLabel(post.kind)} post by ${channel.name}`} className="flex flex-col gap-2 border-b border-line px-4 py-3 last:border-b-0 md:px-6">
      <div className="flex items-center gap-2 text-meta text-text-3">
        <time dateTime={post.createdAt}>{relativeTime(post.createdAt)}</time>
        {post.kind !== 'text' ? (
          <>
            <span aria-hidden="true">·</span>
            <span>{kindLabel(post.kind)}</span>
          </>
        ) : null}
        {channel.isSeed ? (
          <span className="ml-auto rounded-sm border border-line px-1.5 py-0.5 text-micro font-medium text-text-3">Demo</span>
        ) : null}
      </div>

      {post.text ? <p className="whitespace-pre-wrap break-words text-body leading-[1.45] text-text">{post.text}</p> : null}

      {post.kind === 'image' && post.mediaUrl ? (
        <img src={post.mediaUrl} alt={post.text || `Photo from ${channel.name}`} loading="lazy" decoding="async" className="block max-h-[420px] w-full rounded-lg border border-line object-cover" />
      ) : null}

      {post.kind === 'video' && post.mediaUrl ? (
        <video src={post.mediaUrl} poster={post.posterUrl ?? undefined} controls preload="metadata" playsInline className="block max-h-[420px] w-full rounded-lg border border-line bg-black object-contain">
          Your browser cannot play this video.
        </video>
      ) : null}

      {post.kind === 'voice' && post.mediaUrl ? <VoiceNote url={post.mediaUrl} durationSec={post.durationSec ?? null} /> : null}

      {post.kind === 'poll' ? <PollBlock post={post} channel={channel} data={data} meId={meId} /> : null}

      {post.kind === 'link' && post.link ? <LinkCard url={post.link.url} title={post.link.title} description={post.link.description} /> : null}

      <div className="flex flex-wrap items-center gap-1.5">
        {tallies.map((tally) => (
          <button
            key={tally.emoji}
            type="button"
            onClick={() => react(tally.emoji)}
            aria-pressed={tally.mine}
            aria-label={`React with ${tally.emoji}, ${tally.count} ${tally.count === 1 ? 'reaction' : 'reactions'}${tally.mine ? ', yours' : ''}`}
            className={cn(
              SMALL_BTN,
              'gap-1 px-2 text-base',
              tally.mine ? 'border-accent bg-accent-soft text-text' : 'border-line bg-surface text-text hover:bg-surface-2',
            )}
          >
            <span aria-hidden="true">{tally.emoji}</span>
            <span className="text-meta font-semibold tabular-nums">{tally.count}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => (member ? setPickerOpen((open) => !open) : toast.show('Join the channel to react.'))}
          aria-label={mine ? `Change your reaction, now ${mine}` : 'Add a reaction'}
          aria-expanded={member ? pickerOpen : undefined}
          className={cn(SMALL_BTN, 'border-line bg-surface px-2 text-text-2 hover:bg-surface-2 hover:text-text')}
        >
          <SmilePlus size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
        {pickerOpen ? (
          <div role="group" aria-label="Pick a reaction" className="flex w-full flex-wrap items-center gap-1 pt-0.5">
            {CHANNEL_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => react(emoji)}
                aria-label={`React with ${emoji}`}
                aria-pressed={mine === emoji}
                className={cn(
                  'grid size-10 place-items-center rounded-sm border text-lg transition-colors duration-[120ms] ease-out hover:bg-surface-2',
                  mine === emoji ? 'border-accent bg-accent-soft' : 'border-line bg-surface',
                )}
              >
                <span aria-hidden="true">{emoji}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {!member && channel.ownerId !== meId ? (
        <p className="flex items-center gap-2 text-meta text-text-3">
          <Avatar name={owner?.name ?? channel.name} src={channel.avatarUrl ?? undefined} size={24} alt="" />
          Join to react and see older posts.
        </p>
      ) : null}
    </article>
  )
}
