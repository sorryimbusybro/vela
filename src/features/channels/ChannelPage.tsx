import { Bell, BellOff, BellRing, ChevronLeft, Lock, UserPlus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { useChannels } from '../../hooks/useChannels'
import { usePageTitle } from '../../hooks/usePageTitle'
import { repository } from '../../data/repository'
import {
  CHANNEL_INVITES_MAX,
  channelHasInvited,
  channelMemberCount,
  channelPanelStats,
  channelsActions,
  getChannelByHandle,
  getMembership,
  isChannelsDataCorrupt,
  postPreview,
  visiblePosts,
} from '../../lib/channels'
import { cn } from '../../lib/cn'
import { formatCount } from '../../lib/format'
import { useAppState } from '../../store/appStore'
import { getSessionUser, resolveUser } from '../../store/selectors'
import type { Channel, ChannelBell } from '../../types/models'
import { ChannelComposer } from './ChannelComposer'
import { ChannelOverflow } from './ChannelOverflow'
import { ChannelPostCard } from './ChannelPostCard'

const BELL_LABEL: Record<ChannelBell, string> = { all: 'All', some: 'Some', none: 'None' }
const NEXT_BELL: Record<ChannelBell, ChannelBell> = { some: 'all', all: 'none', none: 'some' }
const HEADER_BTN =
  'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-sm border px-2.5 text-meta font-semibold leading-none transition-colors duration-[120ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function BellIcon({ bell, size = 15 }: { bell: ChannelBell; size?: number }) {
  if (bell === 'all') return <BellRing size={size} strokeWidth={1.8} aria-hidden="true" />
  if (bell === 'none') return <BellOff size={size} strokeWidth={1.8} aria-hidden="true" />
  return <Bell size={size} strokeWidth={1.8} aria-hidden="true" />
}

function InviteSheet({ channel, data, open, onClose }: { channel: Channel; data: ReturnType<typeof useChannels>; open: boolean; onClose: () => void }) {
  const toast = useToast()
  const [selected, setSelected] = useState<string | null>(null)
  const sent = channelHasInvited(data, channel.id)
  const people = useMemo(
    () => repository.getUsers().filter((user) => user.id !== channel.ownerId && user.id !== 'u_me').slice(0, 12),
    [channel.ownerId],
  )

  const send = () => {
    if (!selected) return
    const result = channelsActions.sendInvite(channel.id, channel.ownerId, selected)
    if (!result.ok) {
      toast.show(result.reason, { tone: 'error' })
      return
    }
    const person = people.find((user) => user.id === selected)
    toast.show(`Invite sent to ${person?.name ?? 'them'}. This channel can send one invite, ever.`, { tone: 'success' })
    setSelected(null)
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Invite someone"
      description="One invite per channel, ever. Pick the person carefully."
      footer={
        sent ? (
          <p className="text-meta text-text-2">This channel has used its one invite. No more invites can be sent.</p>
        ) : (
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={send} disabled={!selected}>
              Send invite
            </Button>
          </div>
        )
      }
    >
      {sent ? (
        <div className="flex flex-col gap-1.5 text-body-sm text-text-2">
          <p className="font-medium text-text">Invite sent</p>
          <p>The invite is in their channel list. A channel never sends a second invite to anyone.</p>
        </div>
      ) : (
        <div role="radiogroup" aria-label="Pick a person to invite" className="flex flex-col gap-1">
          {people.map((person) => {
            const active = selected === person.id
            return (
              <button
                key={person.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSelected(person.id)}
                className={cn(
                  'flex h-12 items-center gap-2.5 rounded-sm border px-2 text-left transition-colors duration-[120ms] ease-out',
                  active ? 'border-accent bg-accent-soft' : 'border-transparent hover:bg-surface-2',
                )}
              >
                <Avatar name={person.name} src={person.avatarUrl} size={32} alt="" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body-sm font-semibold text-text">{person.name}</span>
                  <span className="block truncate text-meta text-text-2">@{person.handle}</span>
                </span>
                {active ? <span className="text-micro font-semibold text-accent">Selected</span> : null}
              </button>
            )
          })}
        </div>
      )}
    </Sheet>
  )
}

function CreatorPanel({ channel, data, onInvite }: { channel: Channel; data: ReturnType<typeof useChannels>; onInvite: () => void }) {
  const stats = channelPanelStats(data, channel)
  const sent = channelHasInvited(data, channel.id)
  const cells = [
    { label: 'Members', value: formatCount(stats.members) },
    { label: 'Joined last 7 days', value: formatCount(stats.joinedLast7Days) },
    { label: 'Join rate, 7 days', value: stats.joinRatePercent === null ? 'No base yet' : `${stats.joinRatePercent}%` },
    { label: 'Posts this week', value: String(stats.postsThisWeek) },
  ]
  return (
    <section aria-label="Creator panel" className="border-b border-line px-4 py-3 md:px-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-body font-semibold text-text">Creator panel</h2>
        <button
          type="button"
          onClick={onInvite}
          className={cn(HEADER_BTN, 'border-line bg-surface text-text hover:bg-surface-2')}
          aria-label={sent ? 'Invite sent. Open invite details' : 'Invite someone to this channel'}
        >
          <UserPlus size={15} strokeWidth={1.8} aria-hidden="true" />
          {sent ? 'Invite sent' : 'Invite'}
        </button>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {cells.map((cell) => (
          <div key={cell.label} className="rounded-md border border-line bg-surface-2 px-2.5 py-2">
            <dt className="text-micro font-medium text-text-3">{cell.label}</dt>
            <dd className="mt-0.5 truncate text-body font-semibold tabular-nums text-text">{cell.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 rounded-md border border-line px-2.5 py-2">
        <p className="text-micro font-medium text-text-3">Top post by reactions</p>
        {stats.topPost ? (
          <p className="mt-0.5 text-body-sm text-text">
            <span className="line-clamp-2">{postPreview(stats.topPost)}</span>
            <span className="mt-0.5 block text-meta text-text-2">
              {stats.topPostReactions} {stats.topPostReactions === 1 ? 'person reacted' : 'people reacted'}
            </span>
          </p>
        ) : (
          <p className="mt-0.5 text-body-sm text-text-2">No reactions yet.</p>
        )}
      </div>
      <p className="mt-2 text-micro text-text-3">Numbers come from this device only. One invite per channel, ever (store hard cap {CHANNEL_INVITES_MAX}).</p>
    </section>
  )
}

export function ChannelPage() {
  const { handle = '' } = useParams()
  const state = useAppState()
  const data = useChannels()
  const toast = useToast()
  const me = getSessionUser(state)
  const channel = getChannelByHandle(data, handle)
  usePageTitle(channel ? `${channel.name} · Channel` : 'Channel')

  const [menuLeaveOpen, setMenuLeaveOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  const channelId = channel?.id
  const membership = channel ? getMembership(data, channelId ?? '', me.id) : undefined
  const isMember = !!membership
  const isOwner = !!channel && channel.ownerId === me.id

  // Mark the channel page as seen while it is open for a member.
  useEffect(() => {
    if (!channelId || !isMember) return
    channelsActions.markRead(channelId, me.id)
  }, [channelId, isMember, me.id])

  if (!channel) {
    return (
      <div className="px-4 py-14 text-center md:px-6">
        <h1 className="text-title-3 font-semibold text-text">Channel not found</h1>
        <p className="mx-auto mt-1 max-w-sm text-body-sm text-text-2">This channel does not exist on this device, or its data was reset.</p>
        <Link to="/channels" className={cn(HEADER_BTN, 'mt-4 border-line bg-surface text-text hover:bg-surface-2')}>
          <ChevronLeft size={15} strokeWidth={1.8} aria-hidden="true" />
          All channels
        </Link>
      </div>
    )
  }

  const owner = resolveUser(state, channel.ownerId)
  const memberCount = channelMemberCount(data, channel)
  const { visible, hiddenCount } = visiblePosts(data, channel, me.id)
  const corrupt = isChannelsDataCorrupt()

  const announce = (message: string) => {
    setAnnouncement(message)
    window.setTimeout(() => setAnnouncement(''), 1500)
  }

  const join = () => {
    const result = channelsActions.join(channel.id, me.id)
    if (!result.ok) {
      toast.show(result.reason, { tone: 'error' })
      return
    }
    announce(`Joined ${channel.name}. Channel alerts: Some.`)
    toast.show(`Joined ${channel.name}. Channel alerts default to Some.`, { tone: 'success' })
  }

  const cycleBell = () => {
    if (!membership) return
    const next = NEXT_BELL[membership.bell]
    const result = channelsActions.setBell(channel.id, membership.userId, next)
    if (!result.ok) {
      toast.show(result.reason, { tone: 'error' })
      return
    }
    announce(`Channel alerts: ${BELL_LABEL[next]}`)
    toast.show(`Channel alerts: ${BELL_LABEL[next]}`, { tone: 'success' })
  }

  const changeBell = (bell: ChannelBell) => {
    announce(`Channel alerts: ${BELL_LABEL[bell]}`)
  }

  const toggleMute = () => {
    if (!membership) return
    const next = !membership.muted
    const result = channelsActions.setMuted(channel.id, membership.userId, next)
    if (!result.ok) {
      toast.show(result.reason, { tone: 'error' })
      return
    }
    announce(next ? 'Channel muted' : 'Channel unmuted')
    toast.show(next ? 'Channel muted. No unread and no alerts.' : 'Channel unmuted', { tone: 'success' })
  }

  const leave = () => {
    const result = channelsActions.leave(channel.id, me.id)
    setMenuLeaveOpen(false)
    if (!result.ok) {
      toast.show(result.reason, { tone: 'error' })
      return
    }
    announce(`Left ${channel.name}`)
    toast.show(`Left ${channel.name}. Posts stay.`, { tone: 'success' })
  }

  return (
    <div>
      <section aria-label={`${channel.name} channel header`} className="border-b border-line px-4 pb-3 pt-2 md:px-6">
        <div className="flex items-start gap-3">
          <Avatar name={owner?.name ?? channel.name} src={channel.avatarUrl ?? owner?.avatarUrl} size={48} alt="" />
          <div className="min-w-0 flex-1">
            <h1 className="flex flex-wrap items-center gap-1.5 text-body font-semibold leading-5 text-text">
              <span className="truncate">{channel.name}</span>
              {channel.isSeed ? (
                <span className="shrink-0 rounded-sm border border-line px-1.5 py-0.5 text-micro font-medium text-text-3">Demo</span>
              ) : null}
              {isOwner ? (
                <span className="shrink-0 rounded-sm border border-accent px-1.5 py-0.5 text-micro font-medium text-accent">Your channel</span>
              ) : null}
            </h1>
            <p className="mt-0.5 flex min-h-8 flex-wrap items-center gap-x-1.5 text-meta text-text-2">
              <Link to={`/u/${owner?.handle ?? channel.handle}`} className="inline-flex h-8 items-center font-medium text-text hover:underline">
                @{channel.handle}
              </Link>
              <span aria-hidden="true">·</span>
              <span>
                {formatCount(memberCount)} {memberCount === 1 ? 'member' : 'members'}
              </span>
            </p>
            {channel.description ? <p className="mt-1 text-body-sm leading-[1.4] text-text-2">{channel.description}</p> : null}
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {isOwner ? null : isMember ? (
            <>
              <button
                type="button"
                onClick={cycleBell}
                aria-label={`Channel alerts: ${BELL_LABEL[membership.bell]}. Change alert level`}
                className={cn(HEADER_BTN, 'border-line bg-surface text-text hover:bg-surface-2')}
              >
                <BellIcon bell={membership.bell} />
                Alerts: {BELL_LABEL[membership.bell]}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-pressed={membership.muted}
                aria-label={membership.muted ? 'Unmute channel' : 'Mute channel'}
                className={cn(HEADER_BTN, membership.muted ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-text hover:bg-surface-2')}
              >
                {membership.muted ? <Bell size={15} strokeWidth={1.8} aria-hidden="true" /> : <BellOff size={15} strokeWidth={1.8} aria-hidden="true" />}
                {membership.muted ? 'Muted' : 'Mute'}
              </button>
              <button type="button" onClick={() => setMenuLeaveOpen(true)} className={cn(HEADER_BTN, 'border-line bg-surface text-text hover:bg-surface-2')}>
                Leave
              </button>
            </>
          ) : (
            <Button variant="primary" size="sm" onClick={join}>
              Join channel
            </Button>
          )}
          <span className="ml-auto">
            <ChannelOverflow
              channel={channel}
              data={data}
              membership={membership}
              isOwner={isOwner}
              onLeaveRequest={() => setMenuLeaveOpen(true)}
              onBellChange={changeBell}
            />
          </span>
        </div>

        {!isOwner && !isMember ? (
          <p className="mt-2 text-meta text-text-3">Anyone can read the last 30 days. Join to see older posts, react and vote. Alerts start at Some.</p>
        ) : null}
        <p aria-live="polite" role="status" className="sr-only">
          {announcement}
        </p>
      </section>

      {corrupt ? (
        <p className="border-b border-line bg-accent-soft px-4 py-2 text-meta text-text md:px-6">
          Channel data on this device was unreadable and was replaced with an empty list. Reset it in Settings, Data.
        </p>
      ) : null}

      {isOwner ? (
        <>
          <CreatorPanel channel={channel} data={data} onInvite={() => setInviteOpen(true)} />
          <ChannelComposer channelId={channel.id} userId={me.id} />
        </>
      ) : null}

      {visible.length === 0 && hiddenCount === 0 ? (
        <p className="px-4 py-12 text-center text-body-sm text-text-2 md:px-6">
          {isOwner ? 'No posts yet. Post your first update above.' : `No posts yet from ${channel.name}. Join to get updates.`}
        </p>
      ) : (
        <section aria-label={`Posts from ${channel.name}`} className="pb-2">
          {visible.map((post) => (
            <ChannelPostCard key={post.id} post={post} channel={channel} data={data} />
          ))}
          {hiddenCount > 0 ? (
            <div className="mx-4 mt-2 rounded-md border border-line bg-surface-2 px-3 py-4 text-center md:mx-6">
              <Lock size={18} strokeWidth={1.8} aria-hidden="true" className="mx-auto text-text-3" />
              <p className="mt-1.5 text-body font-semibold text-text">
                {hiddenCount} older {hiddenCount === 1 ? 'post is' : 'posts are'} hidden
              </p>
              <p className="mx-auto mt-0.5 max-w-xs text-body-sm text-text-2">
                Non-members see the last 30 days of {channel.name}. Join to read the full history.
              </p>
              <Button variant="primary" size="sm" onClick={join} className="mt-2.5">
                Join to see older posts
              </Button>
            </div>
          ) : null}
        </section>
      )}

      <p className="px-4 pb-6 pt-3 text-center text-micro text-text-3 md:px-6">
        Local demo data on this device. Channels never send real notifications. One invite per channel, ever. No replies.
      </p>

      <Sheet
        open={menuLeaveOpen}
        onClose={() => setMenuLeaveOpen(false)}
        title={`Leave ${channel.name}?`}
        description="You can join again at any time. Your posts and reactions stay."
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setMenuLeaveOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={leave}>
              Leave channel
            </Button>
          </div>
        }
      >
        <p className="text-body-sm text-text-2">After you leave, the channel moves out of your joined list and stops counting unread posts. History older than 30 days is hidden again.</p>
      </Sheet>

      <InviteSheet channel={channel} data={data} open={inviteOpen} onClose={() => setInviteOpen(false)} />
    </div>
  )
}

