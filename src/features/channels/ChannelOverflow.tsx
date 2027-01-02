import { Bell, BellOff, BellRing, Check, Copy, Flag, Info, LogOut, MoreHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import {
  CHANNEL_BELLS,
  channelMemberCount,
  channelsActions,
  type ChannelsData,
} from '../../lib/channels'
import { cn } from '../../lib/cn'
import { absoluteUrl } from '../../lib/links'
import type { Channel, ChannelBell, ChannelMember } from '../../types/models'

const BELL_LABEL: Record<ChannelBell, string> = { all: 'All', some: 'Some', none: 'None' }

const MENU_ITEM =
  'flex h-10 w-full items-center gap-2 rounded-sm px-2.5 text-left text-body-sm text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2'

/** Overflow menu for a channel: alerts, mute, leave, report, copy link, and a plain local demo note. */
export function ChannelOverflow({
  channel,
  data,
  membership,
  isOwner,
  onLeaveRequest,
  onBellChange,
}: {
  channel: Channel
  data: ChannelsData
  membership: ChannelMember | undefined
  isOwner: boolean
  onLeaveRequest: () => void
  onBellChange?: (bell: ChannelBell) => void
}) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  const isMember = !!membership
  const reported = data.reportedChannelIds.includes(channel.id)
  const memberCount = channelMemberCount(data, channel)

  const setBell = (bell: ChannelBell) => {
    const result = channelsActions.setBell(channel.id, membership?.userId ?? '', bell)
    setOpen(false)
    if (!result.ok) {
      toast.show(result.reason, { tone: 'error' })
      return
    }
    onBellChange?.(bell)
    toast.show(`Channel alerts: ${BELL_LABEL[bell]}`, { tone: 'success' })
  }

  const toggleMute = () => {
    if (!membership) return
    const result = channelsActions.setMuted(channel.id, membership.userId, !membership.muted)
    setOpen(false)
    if (!result.ok) {
      toast.show(result.reason, { tone: 'error' })
      return
    }
    toast.show(result.ok && !membership.muted ? 'Channel muted' : 'Channel unmuted', { tone: 'success' })
  }

  const copyLink = async () => {
    const url = absoluteUrl(`/channel/${channel.handle}`)
    try {
      await navigator.clipboard.writeText(url)
      toast.show('Channel link copied', { tone: 'success' })
    } catch {
      toast.show('Could not copy the link.', { tone: 'error' })
    }
    setOpen(false)
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`More actions for ${channel.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="grid size-8 shrink-0 place-items-center rounded-sm border border-line bg-surface text-text-2 transition-colors duration-[120ms] ease-out hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <MoreHorizontal size={18} strokeWidth={1.8} aria-hidden="true" />
      </button>
      {open ? (
        <>
          <button type="button" tabIndex={-1} aria-label="Close menu" onClick={() => setOpen(false)} className="fixed inset-0 z-30 cursor-default" />
          <div role="menu" aria-label={`Channel actions for ${channel.name}`} className="absolute right-0 top-full z-40 mt-1 w-56 rounded-md border border-line bg-surface p-1">
            {isMember ? (
              <>
                <p className="px-2.5 pb-1 pt-1.5 text-micro font-medium text-text-3">Channel alerts</p>
                {CHANNEL_BELLS.map((level) => (
                  <button
                    key={level}
                    role="menuitemradio"
                    aria-checked={membership?.bell === level}
                    type="button"
                    onClick={() => setBell(level)}
                    className={MENU_ITEM}
                  >
                    {level === 'all' ? (
                      <BellRing size={17} strokeWidth={1.8} aria-hidden="true" />
                    ) : level === 'some' ? (
                      <Bell size={17} strokeWidth={1.8} aria-hidden="true" />
                    ) : (
                      <BellOff size={17} strokeWidth={1.8} aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1">
                      {BELL_LABEL[level]}
                      {level === 'all' ? <span className="block text-micro text-text-3">Every new post</span> : null}
                      {level === 'some' ? <span className="block text-micro text-text-3">Highlights only (default)</span> : null}
                      {level === 'none' ? <span className="block text-micro text-text-3">No alerts</span> : null}
                    </span>
                    {membership?.bell === level ? <Check size={16} strokeWidth={2} aria-hidden="true" className="shrink-0 text-accent" /> : null}
                  </button>
                ))}
                <div className="my-1 border-t border-line" role="separator" />
                <button role="menuitem" type="button" onClick={toggleMute} className={MENU_ITEM}>
                  {membership?.muted ? <Bell size={17} strokeWidth={1.8} aria-hidden="true" /> : <BellOff size={17} strokeWidth={1.8} aria-hidden="true" />}
                  {membership?.muted ? 'Unmute channel' : 'Mute channel'}
                </button>
                <button role="menuitem" type="button" onClick={() => { setOpen(false); onLeaveRequest() }} className={MENU_ITEM}>
                  <LogOut size={17} strokeWidth={1.8} aria-hidden="true" />
                  Leave channel
                </button>
                <div className="my-1 border-t border-line" role="separator" />
              </>
            ) : null}
            {!isOwner ? (
              <button
                role="menuitem"
                type="button"
                onClick={() => {
                  channelsActions.report(channel.id)
                  setOpen(false)
                  toast.show(reported ? 'Already reported on this device.' : 'Channel reported. Reports stay on this device.', { tone: 'success' })
                }}
                className={cn(MENU_ITEM, reported && 'text-text-2')}
              >
                <Flag size={17} strokeWidth={1.8} aria-hidden="true" />
                {reported ? 'Reported' : 'Report channel'}
              </button>
            ) : null}
            <button role="menuitem" type="button" onClick={() => void copyLink()} className={MENU_ITEM}>
              <Copy size={17} strokeWidth={1.8} aria-hidden="true" />
              Copy link
            </button>
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false)
                setInfoOpen(true)
              }}
              className={MENU_ITEM}
            >
              <Info size={17} strokeWidth={1.8} aria-hidden="true" />
              About this channel
            </button>
          </div>
        </>
      ) : null}

      <Sheet open={infoOpen} onClose={() => setInfoOpen(false)} title={channel.name} description={`@${channel.handle} · ${memberCount} ${memberCount === 1 ? 'member' : 'members'}`}>
        <div className="flex flex-col gap-2 text-body-sm text-text-2">
          {channel.description ? <p className="text-text">{channel.description}</p> : null}
          <p>
            This is a local demo channel. Channels, posts, members, reactions, poll votes and invites are stored in this browser only under{' '}
            <code className="rounded-sm bg-surface-2 px-1 text-meta">vela:channels:v1</code>. Nothing is sent anywhere.
          </p>
          <p>The creator is the only one who can post. Followers join by tapping Join and can leave at any time.</p>
        </div>
      </Sheet>
    </div>
  )
}
