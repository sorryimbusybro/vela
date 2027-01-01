import { Bell, BellOff, Check, CheckCheck, Copy, Send, ShieldAlert, UsersRound, X } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { repository } from '../../data/repository'
import { COMMUNITY_JOINED_MAX, communityMemberCount, joinedCommunityIds } from '../../lib/communities'
import { cn } from '../../lib/cn'
import { relativeTime } from '../../lib/format'
import { absoluteUrl, copyText } from '../../lib/links'
import { actions, useAppState } from '../../store/appStore'
import { getCommunityById, getCommunityMembership, getCommunityMembers, getSessionUser, getUser, isCommunityMember } from '../../store/selectors'
import type { Community, ContentItem } from '../../types/models'

/** 44px tap rows for menus and option lists inside community sheets. */
export const OPTION_ROW =
  'flex min-h-11 w-full items-center gap-3 rounded-sm px-2 py-2 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2'

/**
 * Join and leave with the quiet confirmation: Join flips to Joined, a toast names the community
 * and Undo puts it back. The cap of 20 joined communities is enforced here with a plain message.
 */
export function useCommunityJoin() {
  const toast = useToast()
  const state = useAppState()
  const toggle = useCallback(
    (community: Community) => {
      const joined = isCommunityMember(state, community.id)
      const owner = community.ownerId === state.sessionUserId
      if (joined) {
        if (owner) {
          toast.show('You own this community, so you cannot leave it.')
          return
        }
        const left = actions.leaveCommunity(community.id)
        if (left) {
          toast.show(`Left ${community.name}`, {
            action: {
              label: 'Undo',
              onClick: () => {
                actions.joinCommunity(community.id)
              },
            },
          })
        }
        return
      }
      if (joinedCommunityIds(state).length >= COMMUNITY_JOINED_MAX) {
        toast.show(`You can join up to ${COMMUNITY_JOINED_MAX} communities. Leave one first.`, { tone: 'error' })
        return
      }
      const ok = actions.joinCommunity(community.id)
      if (!ok) return
      toast.show(
        community.privacy === 'request' ? `Asked to join ${community.name}. This local demo adds you right away.` : `Joined ${community.name}`,
        {
          tone: 'success',
          action: {
            label: 'Undo',
            onClick: () => {
              actions.leaveCommunity(community.id)
            },
          },
        },
      )
    },
    [state, toast],
  )
  return { state, toast, toggle }
}

/** Join pill: Join, then Joined with a check, like the follow pill. 44px tall. */
export function JoinButton({ community, className, compact = false }: { community: Community; className?: string; compact?: boolean }) {
  const { state, toggle } = useCommunityJoin()
  const joined = isCommunityMember(state, community.id)
  return (
    <button
      type="button"
      aria-pressed={joined}
      aria-label={joined ? `Leave ${community.name}` : community.privacy === 'request' ? `Request to join ${community.name}` : `Join ${community.name}`}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        toggle(community)
      }}
      className={cn(
        compact
          ? 'inline-flex h-9 min-w-[76px] shrink-0 items-center justify-center gap-1 rounded-sm border px-3 text-body-sm font-semibold transition-[background-color,border-color,color,transform] duration-[120ms] ease-out active:scale-[0.97]'
          : 'inline-flex h-11 min-w-[92px] shrink-0 items-center justify-center gap-1.5 rounded-sm border px-4 text-body-sm font-semibold transition-[background-color,border-color,color,transform] duration-[120ms] ease-out active:scale-[0.97]',
        joined
          ? 'border-line bg-surface-2 text-text hover:bg-surface-3'
          : 'border-accent bg-accent-fill text-on-accent hover:bg-accent-fill-hover active:bg-accent-fill-press',
        className,
      )}
    >
      {joined ? <Check size={16} strokeWidth={2.2} aria-hidden="true" /> : null}
      {joined ? 'Joined' : community.privacy === 'request' ? 'Request to join' : 'Join'}
    </button>
  )
}

/** Small 12px tappable community tag used on posts everywhere. */
export function CommunityTag({ communityId, className }: { communityId: string; className?: string }) {
  const state = useAppState()
  const community = getCommunityById(state, communityId)
  if (!community) return null
  return (
    <Link
      to={`/c/${community.slug}`}
      onClick={(event) => event.stopPropagation()}
      aria-label={`Community: ${community.name}`}
      className={cn('inline-flex max-w-full items-center gap-1 text-meta font-medium leading-4 text-accent hover:underline', className)}
    >
      <UsersRound size={12} strokeWidth={2} aria-hidden="true" className="shrink-0" />
      <span className="truncate">{community.name}</span>
    </Link>
  )
}

export function memberCountLabel(community: Community): string {
  const count = communityMemberCount(community)
  return `${count} ${count === 1 ? 'member' : 'members'}`
}

/**
 * One community row, name only: small cover thumb, name at 15px bold (two lines allowed instead
 * of cutting the name off), topic and member count in one 13px line, and a normal 36px Join pill.
 * The description lives in the community About tab, not on the card.
 */
export function CommunityRow({ community }: { community: Community }) {
  return (
    <li className="flex min-h-[68px] items-center gap-3 py-2">
      <Link
        to={`/c/${community.slug}`}
        aria-label={`${community.name} cover`}
        className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {community.coverUrl ? (
          <img src={community.coverUrl} alt="" width={48} height={48} loading="lazy" decoding="async" className="size-12 rounded-sm border border-line object-cover" />
        ) : (
          <span className="grid size-12 place-items-center rounded-sm border border-line bg-surface-2 text-text-2" aria-hidden="true">
            <UsersRound size={20} strokeWidth={1.8} />
          </span>
        )}
      </Link>
      <Link to={`/c/${community.slug}`} className="min-w-0 flex-1 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        <span className="line-clamp-2 break-words text-body font-semibold leading-5 text-text">{community.name}</span>
        <span className="mt-0.5 block truncate text-meta text-text-2">
          {community.topic} · {memberCountLabel(community)}
          {community.privacy === 'request' ? ' · Request' : ''}
        </span>
      </Link>
      <JoinButton community={community} compact />
    </li>
  )
}

/** Community bell toggle. On means each new post adds one Inbox row. */
export function BellButton({ community, className }: { community: Community; className?: string }) {
  const state = useAppState()
  const toast = useToast()
  const membership = getCommunityMembership(state, community.id)
  if (!membership) return null
  const on = membership.notify
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        actions.setCommunityBell(community.id, !on)
        toast.show(on ? `Notifications off for ${community.name}` : `You will get one Inbox row for each new post in ${community.name}`)
      }}
      className={cn(
        'inline-flex h-11 shrink-0 items-center gap-1.5 rounded-sm border border-line bg-surface px-3.5 text-body-sm font-semibold transition-colors duration-[120ms] ease-out hover:bg-surface-2',
        on ? 'text-accent' : 'text-text-2',
        className,
      )}
    >
      {on ? <Bell size={16} strokeWidth={1.9} aria-hidden="true" /> : <BellOff size={16} strokeWidth={1.9} aria-hidden="true" />}
      {on ? 'Bell on' : 'Bell off'}
    </button>
  )
}

/**
 * Rules card. Shown in the community feed before the first post and in About. The local member
 * accepts the rules once; the acceptance time is saved in the membership.
 */
export function RulesCard({ community, variant, className }: { community: Community; variant: 'feed' | 'about'; className?: string }) {
  const state = useAppState()
  const toast = useToast()
  const membership = getCommunityMembership(state, community.id)
  const accepted = Boolean(membership?.rulesAcceptedAt)
  if (community.rules.length === 0 && accepted) return null
  return (
    <section
      aria-label={`Rules for ${community.name}`}
      className={cn('rounded-md border border-line bg-surface p-3.5', className)}
    >
      <div className="flex items-center gap-2">
        <ShieldAlert size={16} strokeWidth={1.9} className="shrink-0 text-accent" aria-hidden="true" />
        <h2 className="text-title-3 text-text">Community rules</h2>
        {accepted ? (
          <span className="ml-auto inline-flex items-center gap-1 text-meta text-text-2">
            <CheckCheck size={14} strokeWidth={2} aria-hidden="true" className="text-accent" />
            Accepted
          </span>
        ) : null}
      </div>
      {variant === 'feed' && !accepted ? (
        <p className="mt-1 text-body-sm leading-[1.35] text-text-2">Read these once before your first post in {community.name}.</p>
      ) : null}
      {community.rules.length > 0 ? (
        <ol className="mt-2 flex list-none flex-col gap-1.5 p-0">
          {community.rules.map((rule, index) => (
            <li key={rule.id} className="flex gap-2 text-body-sm leading-[1.35] text-text">
              <span className="w-4 shrink-0 text-right text-meta tabular-nums leading-5 text-text-3">{index + 1}.</span>
              <span className="min-w-0 break-words">{rule.text}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-body-sm leading-[1.35] text-text-2">No rules yet. The moderators keep things civil.</p>
      )}
      {membership ? (
        accepted ? (
          variant === 'about' ? (
            <p className="mt-3 text-meta text-text-2">You accepted these rules on this device {relativeTime(membership.rulesAcceptedAt ?? '')}.</p>
          ) : null
        ) : (
          <button
            type="button"
            onClick={() => {
              actions.acceptCommunityRules(community.id)
              toast.show('Rules accepted', { tone: 'success' })
            }}
            className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-sm bg-accent-fill px-4 text-body-sm font-semibold text-on-accent transition-[background-color,transform] duration-[120ms] ease-out hover:bg-accent-fill-hover active:scale-[0.97]"
          >
            I agree to these rules
          </button>
        )
      ) : (
        <p className="mt-3 text-meta text-text-2">Join the community to accept the rules.</p>
      )}
    </section>
  )
}

/** Invite link with copy and send to chat. Says plainly that the link works on this device only. */
export function InvitePanel({ community, className }: { community: Community; className?: string }) {
  const state = useAppState()
  const toast = useToast()
  const [shareOpen, setShareOpen] = useState(false)
  const me = getSessionUser(state)
  const url = absoluteUrl(`/c/${community.slug}?invite=1`)
  const people = useMemo(
    () =>
      repository
        .getUsers()
        .filter((user) => user.id !== me.id)
        .map((user) => getUser(state, user.id) ?? user),
    [state, me.id],
  )
  const sendTo = (userId: string, name: string) => {
    actions.sendChat({ userId, kind: 'text', text: `Join me in ${community.name} on Vela: ${url}` })
    toast.show(`Invite sent to ${name}`, { tone: 'success' })
    setShareOpen(false)
  }
  return (
    <section aria-label={`Invite people to ${community.name}`} className={cn('rounded-md border border-line bg-surface p-3.5', className)}>
      <h2 className="text-title-3 text-text">Invite people</h2>
      <p className="mt-1 text-body-sm leading-[1.35] text-text-2">This local demo link only works on this device. No server holds the community yet, so a friend on another phone cannot open it.</p>
      <div className="mt-2.5 flex items-center gap-2">
        <input
          readOnly
          aria-label="Invite link"
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="h-11 min-w-0 flex-1 rounded-sm border border-line bg-surface-2 px-3 text-body-sm text-text-2"
        />
        <button
          type="button"
          onClick={async () => {
            const ok = await copyText(url)
            toast.show(ok ? 'Invite link copied. It works on this device only.' : 'Could not copy the link', ok ? { tone: 'success' } : { tone: 'error' })
          }}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-sm border border-line bg-surface px-3.5 text-body-sm font-semibold text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2"
        >
          <Copy size={16} strokeWidth={1.9} aria-hidden="true" />
          Copy
        </button>
      </div>
      <button
        type="button"
        onClick={() => setShareOpen(true)}
        className="mt-2 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-sm border border-line bg-surface px-4 text-body-sm font-semibold text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2"
      >
        <Send size={16} strokeWidth={1.9} aria-hidden="true" />
        Share to a chat
      </button>
      <Sheet open={shareOpen} onClose={() => setShareOpen(false)} title="Send invite in chat" description={`Invite to ${community.name}`}>
        <ul className="-mx-2 flex max-h-[46dvh] flex-col overflow-y-auto">
          {people.map((person) => (
            <li key={person.id}>
              <button type="button" onClick={() => sendTo(person.id, person.name)} className="flex min-h-11 w-full items-center gap-3 rounded-sm px-2 py-2.5 text-left transition-colors duration-[120ms] ease-out hover:bg-surface-2">
                <Avatar name={person.name} src={person.avatarUrl} size={40} alt="" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body-sm font-medium text-text">{person.name}</span>
                  <span className="block truncate text-meta text-text-2">@{person.handle}</span>
                </span>
                <Send size={18} strokeWidth={1.8} className="shrink-0 text-text-2" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <p className="px-2 pt-2 text-meta text-text-2">The message carries the same local demo link. It opens only on this device.</p>
      </Sheet>
    </section>
  )
}

/** Report sheet for community posts: reasons include the community's own rules. */
export function ReportCommunitySheet({ item, open, onClose }: { item: ContentItem | null; open: boolean; onClose: () => void }) {
  const state = useAppState()
  const toast = useToast()
  const community = getCommunityById(state, item?.communityId)
  if (!item || !open || !community) return null
  const reasons = [
    ...community.rules.map((rule, index) => ({ id: `rule_${rule.id}`, label: `Breaks rule ${index + 1}`, detail: rule.text })),
    { id: 'spam', label: 'Spam or selling', detail: 'Repeated links, ads or a shop post.' },
    { id: 'harassment', label: 'Harassment or bullying', detail: 'Attacks a person or a group.' },
    { id: 'other', label: 'Something else', detail: 'The moderators of this community look at it.' },
  ]
  return (
    <Sheet open={open} onClose={onClose} title="Report post" description={`In ${community.name}`}>
      <p className="px-2 pb-2 text-body-sm leading-[1.35] text-text-2">Pick the reason that fits best. Reports stay on this device for the moderators.</p>
      <div className="flex flex-col pb-1">
        {reasons.map((reason) => (
          <button
            key={reason.id}
            type="button"
            className={OPTION_ROW}
            onClick={() => {
              actions.reportCommunityPost(item.id, `${reason.label}: ${reason.detail}`)
              onClose()
              toast.show('Reported. It is saved on this device for the moderators.', { tone: 'success' })
            }}
          >
            <span className="min-w-0">
              <span className="block font-medium">{reason.label}</span>
              <span className="block break-words text-meta text-text-2">{reason.detail}</span>
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

/** Moderator remove sheet: the reason comes from the community rules, or a short custom note. */
export function RemovePostSheet({
  community,
  post,
  open,
  onClose,
}: {
  community: Community
  post: ContentItem | null
  open: boolean
  onClose: () => void
}) {
  const toast = useToast()
  const [choice, setChoice] = useState<string>('')
  const [custom, setCustom] = useState('')
  if (!open || !post) return null
  const useCustom = choice === 'custom'
  const reason = useCustom ? custom.trim() : choice
  const close = () => {
    setChoice('')
    setCustom('')
    onClose()
  }
  return (
    <Sheet
      open={open}
      onClose={close}
      title="Remove post"
      description={`The author is not told on this device. Pick the rule it breaks.`}
      footer={
        <Button
          variant="danger"
          size="lg"
          className="h-11 w-full"
          disabled={!reason}
          onClick={() => {
            actions.removeCommunityPost(community.id, post.id, reason)
            toast.show('Post removed', { tone: 'success' })
            close()
          }}
        >
          Remove post
        </Button>
      }
    >
      <div className="flex flex-col pb-1" role="radiogroup" aria-label="Removal reason">
        {community.rules.map((rule, index) => {
          const id = `rule_${rule.id}`
          return (
            <button
              key={rule.id}
              type="button"
              role="radio"
              aria-checked={choice === id}
              onClick={() => setChoice(id)}
              className={cn(OPTION_ROW, choice === id && 'bg-surface-2')}
            >
              <span
                aria-hidden="true"
                className={cn('grid size-4 shrink-0 place-items-center rounded-full border', choice === id ? 'border-accent' : 'border-line-strong')}
              >
                {choice === id ? <span className="size-2 rounded-full bg-accent" /> : null}
              </span>
              <span className="min-w-0">
                <span className="block text-meta text-text-2">Rule {index + 1}</span>
                <span className="block break-words">{rule.text}</span>
              </span>
            </button>
          )
        })}
        <button
          type="button"
          role="radio"
          aria-checked={choice === 'custom'}
          onClick={() => setChoice('custom')}
          className={cn(OPTION_ROW, choice === 'custom' && 'bg-surface-2')}
        >
          <span
            aria-hidden="true"
            className={cn('grid size-4 shrink-0 place-items-center rounded-full border', choice === 'custom' ? 'border-accent' : 'border-line-strong')}
          >
            {choice === 'custom' ? <span className="size-2 rounded-full bg-accent" /> : null}
          </span>
          <span className="font-medium">Other reason</span>
        </button>
        {choice === 'custom' ? (
          <textarea
            value={custom}
            onChange={(event) => setCustom(event.target.value.slice(0, 200))}
            maxLength={200}
            rows={2}
            placeholder="Short reason for the removal"
            aria-label="Removal reason"
            className="mt-1 min-h-[64px] w-full resize-none rounded-sm border border-line bg-surface-2 px-3 py-2 text-body-sm leading-[1.35] text-text placeholder:text-text-3"
          />
        ) : null}
      </div>
    </Sheet>
  )
}

/** Small inline note used by pages to keep errors and empty states to one line. */
export function CommunityNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('text-body-sm leading-[1.35] text-text-2', className)}>{children}</p>
}

/** Close icon re-export for pages that need a plain text button. */
export function ClearButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-11 shrink-0 place-items-center rounded-sm text-text-2 transition-colors hover:text-text"
    >
      <X size={16} strokeWidth={1.9} aria-hidden="true" />
    </button>
  )
}

export function moderatorsOf(state: Parameters<typeof getCommunityMembers>[0], community: Community) {
  return community.moderatorIds
    .map((id) => ({ id, user: getUser(state, id), owner: id === community.ownerId }))
    .filter((entry): entry is { id: string; user: NonNullable<ReturnType<typeof getUser>>; owner: boolean } => Boolean(entry.user))
}
