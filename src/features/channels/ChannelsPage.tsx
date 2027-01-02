import { Bell, BellOff, BellRing, Check, ChevronRight, LogOut, MoreHorizontal, Plus, Radio, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { useChannels } from '../../hooks/useChannels'
import { usePageTitle } from '../../hooks/usePageTitle'
import {
  CHANNEL_BELLS,
  CHANNEL_DESCRIPTION_MAX,
  CHANNEL_MIN_FOLLOWERS,
  CHANNEL_NAME_MAX,
  channelMemberCount,
  channelUnreadCount,
  channelsActions,
  getChannelByOwner,
  getMembership,
  invitesFor,
  isChannelsDataCorrupt,
  joinableChannels,
  joinedChannels,
  lastPostFor,
  postPreview,
  type ChannelsData,
} from '../../lib/channels'
import { cn } from '../../lib/cn'
import { formatCount, relativeTime } from '../../lib/format'
import { useAppState } from '../../store/appStore'
import { followerCountWithLocal, getSessionUser, resolveUser } from '../../store/selectors'
import type { Channel, ChannelBell } from '../../types/models'

const BELL_LABEL: Record<ChannelBell, string> = { all: 'All', some: 'Some', none: 'None' }
const ROW_BTN =
  'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-sm border px-2.5 text-meta font-semibold leading-none transition-colors duration-[120ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
const MENU_ITEM =
  'flex h-10 w-full items-center gap-2 rounded-sm px-2.5 text-left text-body-sm text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2'
const FIELD =
  'h-9 w-full rounded-sm border border-line bg-surface px-2.5 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function BellIcon({ bell, size = 16 }: { bell: ChannelBell; size?: number }) {
  if (bell === 'all') return <BellRing size={size} strokeWidth={1.8} aria-hidden="true" />
  if (bell === 'none') return <BellOff size={size} strokeWidth={1.8} aria-hidden="true" />
  return <Bell size={size} strokeWidth={1.8} aria-hidden="true" />
}

/** Row menu: alerts All / Some / None, mute or unmute, leave. Escape closes it. */
function RowMenu({ channel, data, userId, onLeave }: { channel: Channel; data: ChannelsData; userId: string; onLeave: () => void }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const membership = getMembership(data, channel.id, userId)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  if (!membership) return null
  const bell = membership.bell

  const setBell = (level: ChannelBell) => {
    const result = channelsActions.setBell(channel.id, userId, level)
    setOpen(false)
    toast.show(result.ok ? `Channel alerts: ${BELL_LABEL[level]}` : result.reason, result.ok ? { tone: 'success' } : { tone: 'error' })
  }
  const toggleMute = () => {
    const next = !membership.muted
    const result = channelsActions.setMuted(channel.id, userId, next)
    setOpen(false)
    toast.show(result.ok ? (next ? 'Channel muted' : 'Channel unmuted') : result.reason, result.ok ? { tone: 'success' } : { tone: 'error' })
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Actions for ${channel.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="grid size-8 place-items-center rounded-sm text-text-2 transition-colors duration-[120ms] ease-out hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <MoreHorizontal size={18} strokeWidth={1.8} aria-hidden="true" />
      </button>
      {open ? (
        <>
          <button type="button" tabIndex={-1} aria-label="Close menu" onClick={() => setOpen(false)} className="fixed inset-0 z-30 cursor-default" />
          <div role="menu" aria-label={`Channel actions for ${channel.name}`} className="absolute right-0 top-full z-40 mt-1 w-56 rounded-md border border-line bg-surface p-1">
            <p className="px-2.5 pb-1 pt-1.5 text-micro font-medium text-text-3">Channel alerts</p>
            {CHANNEL_BELLS.map((level) => (
              <button key={level} role="menuitemradio" aria-checked={bell === level} type="button" onClick={() => setBell(level)} className={MENU_ITEM}>
                <BellIcon bell={level} size={17} />
                <span className="min-w-0 flex-1">
                  {BELL_LABEL[level]}
                  {level === 'some' ? <span className="block text-micro text-text-3">Default</span> : null}
                </span>
                {bell === level ? <Check size={16} strokeWidth={2} aria-hidden="true" className="shrink-0 text-accent" /> : null}
              </button>
            ))}
            <div className="my-1 border-t border-line" role="separator" />
            <button role="menuitem" type="button" onClick={toggleMute} className={MENU_ITEM}>
              {membership.muted ? <Bell size={17} strokeWidth={1.8} aria-hidden="true" /> : <BellOff size={17} strokeWidth={1.8} aria-hidden="true" />}
              {membership.muted ? 'Unmute channel' : 'Mute channel'}
            </button>
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false)
                onLeave()
              }}
              className={MENU_ITEM}
            >
              <LogOut size={17} strokeWidth={1.8} aria-hidden="true" />
              Leave channel
            </button>
          </div>
        </>
      ) : null}
    </div>
  )
}

function StartChannel({ data, existing }: { data: ChannelsData; existing: Channel | undefined }) {
  const state = useAppState()
  const toast = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const me = getSessionUser(state)
  const followers = followerCountWithLocal(state, me)
  const canStart = followers >= CHANNEL_MIN_FOLLOWERS
  const [formOpen, setFormOpen] = useState(params.get('start') === '1' && canStart && !existing)
  const [name, setName] = useState(me.name)
  const [handle, setHandle] = useState(me.handle)
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  if (existing) {
    return (
      <section aria-label="Your channel" className="px-4 pt-3 md:px-6">
        <h2 className="text-meta font-medium text-text-2">Your channel</h2>
        <div className="mt-1.5 flex h-14 items-center gap-3 rounded-md border border-line bg-surface-2 px-2.5">
          <Avatar name={me.name} src={me.avatarUrl} size={40} alt="" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-body font-semibold leading-5 text-text">{existing.name}</span>
            <span className="block truncate text-meta leading-4 text-text-2">
              @{existing.handle} · {formatCount(channelMemberCount(data, existing))} {channelMemberCount(data, existing) === 1 ? 'member' : 'members'}
            </span>
          </span>
          <Link to={`/channel/${existing.handle}`} className={cn(ROW_BTN, 'border-line bg-surface text-text hover:bg-surface-3')}>
            Open
          </Link>
        </div>
      </section>
    )
  }

  const submit = () => {
    const cleanName = name.trim()
    if (!cleanName) {
      setError('Add a channel name.')
      return
    }
    const result = channelsActions.createChannel(me.id, handle.trim() || me.handle, cleanName, description, followers)
    if (!result.ok) {
      setError(result.reason)
      return
    }
    toast.show('Channel opened. Post your first update.', { tone: 'success' })
    navigate(`/channel/${(handle.trim() || me.handle).replace(/^@/, '').toLowerCase()}`)
  }

  return (
    <section aria-label="Start a channel" className="px-4 pt-3 md:px-6">
      <h2 className="text-meta font-medium text-text-2">Start a channel</h2>
      {canStart ? (
        formOpen ? (
          <div className="mt-1.5 flex flex-col gap-2 rounded-md border border-line bg-surface-2 p-2.5">
            <label className="block text-meta font-medium text-text-2">
              Channel name
              <input type="text" value={name} maxLength={CHANNEL_NAME_MAX} onChange={(event) => setName(event.target.value.slice(0, CHANNEL_NAME_MAX))} className={cn(FIELD, 'mt-1')} />
            </label>
            <label className="block text-meta font-medium text-text-2">
              Handle
              <input
                type="text"
                value={handle}
                maxLength={30}
                onChange={(event) => setHandle(event.target.value.toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 30))}
                className={cn(FIELD, 'mt-1')}
              />
            </label>
            <label className="block text-meta font-medium text-text-2">
              One line about the channel
              <input
                type="text"
                value={description}
                maxLength={CHANNEL_DESCRIPTION_MAX}
                onChange={(event) => setDescription(event.target.value.slice(0, CHANNEL_DESCRIPTION_MAX))}
                placeholder="What will you share?"
                className={cn(FIELD, 'mt-1')}
              />
            </label>
            {error ? (
              <p role="alert" className="text-meta text-danger">
                {error}
              </p>
            ) : null}
            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={submit}>
                Create channel
              </Button>
            </div>
            <p className="text-micro text-text-3">Nothing is sent to followers. They see your channel under From people you follow and join by tap.</p>
          </div>
        ) : (
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-2 px-2.5 py-2.5">
            <p className="min-w-0 flex-1 text-body-sm text-text-2">
              You have {formatCount(followers)} followers. Share one way updates with them. Nobody is subscribed for you.
            </p>
            <button type="button" onClick={() => setFormOpen(true)} className={cn(ROW_BTN, 'border-accent bg-accent-fill text-on-accent hover:bg-accent-fill-hover')}>
              <Plus size={15} strokeWidth={2} aria-hidden="true" />
              Start a channel
            </button>
          </div>
        )
      ) : (
        <div className="mt-1.5 rounded-md border border-line bg-surface-2 px-2.5 py-2.5">
          <p className="text-body-sm text-text">
            You need {CHANNEL_MIN_FOLLOWERS} followers to start a channel. You have {formatCount(followers)}.
          </p>
          <p className="mt-0.5 text-meta text-text-2">You need {CHANNEL_MIN_FOLLOWERS - followers} more followers. This keeps channels from filling with empty broadcasts.</p>
        </div>
      )}
    </section>
  )
}

export function ChannelsPage() {
  usePageTitle('Channels')
  const state = useAppState()
  const data = useChannels()
  const toast = useToast()
  const me = getSessionUser(state)
  const [leaveTarget, setLeaveTarget] = useState<Channel | null>(null)

  const corrupt = isChannelsDataCorrupt()
  const invites = invitesFor(data, me.id)
  const joined = joinedChannels(data, me.id)
  const followedIds = state.follows.filter((follow) => follow.userId === me.id).map((follow) => follow.targetId)
  const discover = joinableChannels(data, me.id, followedIds)
  const myChannel = getChannelByOwner(data, me.id)

  const join = (channel: Channel) => {
    const result = channelsActions.join(channel.id, me.id)
    toast.show(result.ok ? `Joined ${channel.name}. Alerts start at Some.` : result.reason, result.ok ? { tone: 'success' } : { tone: 'error' })
  }

  const leave = () => {
    if (!leaveTarget) return
    const result = channelsActions.leave(leaveTarget.id, me.id)
    toast.show(result.ok ? `Left ${leaveTarget.name}. Posts stay.` : result.reason, result.ok ? { tone: 'success' } : { tone: 'error' })
    setLeaveTarget(null)
  }

  return (
    <div>
      <div className="px-4 pb-1 pt-3 md:px-6">
        <h1 className="text-title-3 font-semibold leading-6 text-text">Channels</h1>
        <p className="mt-0.5 text-body-sm text-text-2">One way updates from creators. Join by tap. Nobody is subscribed for you.</p>
      </div>

      {corrupt ? (
        <p role="status" className="mx-4 mt-2 rounded-md border border-line bg-accent-soft px-2.5 py-2 text-meta text-text md:mx-6">
          Channel data on this device was unreadable, so channels start empty. Reset channel data in Settings, Data.
        </p>
      ) : null}

      {invites.length > 0 ? (
        <section aria-label="Channel invites" className="px-4 pt-3 md:px-6">
          <h2 className="text-meta font-medium text-text-2">Invites</h2>
          <ul className="mt-1 flex flex-col">
            {invites.map((invite) => {
              const channel = data.channels.find((entry) => entry.id === invite.channelId)
              if (!channel) return null
              const owner = resolveUser(state, channel.ownerId)
              return (
                <li key={invite.id} className="flex min-h-16 items-center gap-3 border-b border-line py-2 last:border-b-0">
                  <Avatar name={owner?.name ?? channel.name} src={channel.avatarUrl ?? owner?.avatarUrl} size={40} alt="" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-semibold leading-5 text-text">{channel.name}</span>
                    <span className="mt-0.5 block truncate text-meta leading-4 text-text-2">
                      Invited you · @{channel.handle} · {relativeTime(invite.createdAt)}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <Button variant="primary" size="sm" onClick={() => join(channel)}>
                      Accept
                    </Button>
                    <button
                      type="button"
                      onClick={() => channelsActions.dismissInvite(invite.id)}
                      aria-label={`Dismiss invite to ${channel.name}`}
                      className="grid size-8 place-items-center rounded-sm border border-line bg-surface text-text-2 hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <X size={16} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      <section aria-label="Joined channels" className="px-4 pt-3 md:px-6">
        <h2 className="text-meta font-medium text-text-2">Joined</h2>
        {joined.length === 0 ? (
          <p className="mt-1.5 rounded-md border border-line bg-surface-2 px-2.5 py-3 text-body-sm text-text-2">
            You have not joined a channel yet. Join one below to see its updates here.
          </p>
        ) : (
          <ul className="mt-1 flex flex-col">
            {joined.map((channel) => {
              const owner = resolveUser(state, channel.ownerId)
              const membership = getMembership(data, channel.id, me.id)
              const unread = channelUnreadCount(data, channel.id, me.id)
              const last = lastPostFor(data, channel.id)
              const muted = !!membership?.muted
              return (
                <li key={channel.id} className="flex h-16 items-center gap-1 border-b border-line last:border-b-0">
                  <Link
                    to={`/channel/${channel.handle}`}
                    aria-label={`${channel.name}, ${unread > 0 ? `${unread} unread` : 'no unread'}${muted ? ', muted' : ''}`}
                    className="-mx-1 flex min-w-0 flex-1 items-center gap-3 rounded-sm px-1 py-1 transition-colors duration-[120ms] ease-out hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <Avatar name={owner?.name ?? channel.name} src={channel.avatarUrl ?? owner?.avatarUrl} size={40} alt="" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-body font-semibold leading-5 text-text">{channel.name}</span>
                        {channel.isSeed ? (
                          <span className="shrink-0 rounded-sm border border-line px-1 py-0.5 text-micro font-medium leading-none text-text-3">Demo</span>
                        ) : null}
                        {unread > 0 ? <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-accent" /> : null}
                      </span>
                      <span className="mt-0.5 block truncate text-meta leading-4 text-text-2">
                        {muted ? 'Muted · ' : ''}
                        {last ? postPreview(last) : 'No posts yet.'}
                        {last ? ` · ${relativeTime(last.createdAt)}` : ''}
                      </span>
                    </span>
                    {muted ? (
                      <span className="shrink-0 text-micro font-medium text-text-3">Muted</span>
                    ) : unread > 0 ? (
                      <span className="inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-sm bg-accent-fill px-1 text-micro font-semibold leading-none tabular-nums text-on-accent">
                        {unread > 99 ? '99+' : unread}
                        <span className="sr-only"> unread</span>
                      </span>
                    ) : null}
                  </Link>
                  <RowMenu channel={channel} data={data} userId={me.id} onLeave={() => setLeaveTarget(channel)} />
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {discover.length > 0 ? (
        <section aria-label="Channels from people you follow" className="px-4 pt-4 md:px-6">
          <h2 className="text-meta font-medium text-text-2">From people you follow</h2>
          <ul className="mt-1 flex flex-col">
            {discover.map((channel) => {
              const owner = resolveUser(state, channel.ownerId)
              const last = lastPostFor(data, channel.id)
              const members = channelMemberCount(data, channel)
              return (
                <li key={channel.id} className="flex min-h-16 items-center gap-3 border-b border-line py-2 last:border-b-0">
                  <Link
                    to={`/channel/${channel.handle}`}
                    aria-label={`Open ${channel.name} channel`}
                    className="-mx-1 flex min-w-0 flex-1 items-center gap-3 rounded-sm px-1 py-1 transition-colors duration-[120ms] ease-out hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <Avatar name={owner?.name ?? channel.name} src={channel.avatarUrl ?? owner?.avatarUrl} size={40} alt="" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-body font-semibold leading-5 text-text">{channel.name}</span>
                        {channel.isSeed ? (
                          <span className="shrink-0 rounded-sm border border-line px-1 py-0.5 text-micro font-medium leading-none text-text-3">Demo</span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block truncate text-meta leading-4 text-text-2">
                        @{channel.handle} · {formatCount(members)} {members === 1 ? 'member' : 'members'}
                        {last ? ` · ${postPreview(last)}` : ''}
                      </span>
                    </span>
                  </Link>
                  <Button variant="secondary" size="sm" onClick={() => join(channel)} aria-label={`Join ${channel.name}`}>
                    Join
                  </Button>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      <StartChannel data={data} existing={myChannel} />

      <section aria-label="Channel notes" className="px-4 pb-6 pt-4 md:px-6">
        <p className="flex items-start gap-1.5 text-micro leading-4 text-text-3">
          <Radio size={13} strokeWidth={1.8} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            Channels are a local demo on this device. Seed channels are marked Demo. No auto-subscribe, one invite per channel ever, alerts off until a post. Unread counts reset when you open the channel.
          </span>
        </p>
        <Link to="/channel/maya.brews" className="mt-2 inline-flex h-8 items-center gap-1 rounded-sm text-meta font-semibold text-accent hover:underline">
          Open demo channel: Maya Chen
          <ChevronRight size={15} strokeWidth={1.8} aria-hidden="true" />
        </Link>
      </section>

      <Sheet
        open={!!leaveTarget}
        onClose={() => setLeaveTarget(null)}
        title={leaveTarget ? `Leave ${leaveTarget.name}?` : 'Leave channel?'}
        description="You can join again at any time. Your posts and reactions stay."
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setLeaveTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={leave}>
              Leave channel
            </Button>
          </div>
        }
      >
        <p className="text-body-sm text-text-2">The channel leaves your joined list and stops counting unread posts. Posts older than 30 days are hidden from you again.</p>
      </Sheet>
    </div>
  )
}
