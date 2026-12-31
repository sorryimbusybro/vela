import { Check, ChevronLeft, Plus, ShieldCheck, Trash2, UserMinus, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import {
  COMMUNITY_COVERS,
  COMMUNITY_DESCRIPTION_MAX,
  COMMUNITY_NAME_MAX,
  COMMUNITY_RULE_MAX,
  COMMUNITY_RULES_MAX,
  COMMUNITY_TOPICS,
  coverFileFromUrl,
  coverUrlForFile,
} from '../../lib/communities'
import { cn } from '../../lib/cn'
import { actions, useAppState } from '../../store/appStore'
import { getCommunityBySlug, getCommunityMembers, getUser, isCommunityModerator } from '../../store/selectors'
import type { Community } from '../../types/models'
import { memberCountLabel, moderatorsOf } from './communityUi'

const INPUT =
  'h-11 w-full rounded-sm border border-line bg-surface-2 px-3 text-body text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
const TEXTAREA =
  'w-full resize-none rounded-sm border border-line bg-surface-2 px-3 py-2.5 text-body leading-[1.35] text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
const LABEL = 'block text-body-sm font-semibold text-text'
const CARD = 'rounded-md border border-line bg-surface p-3.5'

function ToggleRow({ label, help, on, onToggle }: { label: string; help: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className="flex min-h-11 w-full items-center gap-3 rounded-sm px-1 py-2 text-left transition-colors hover:bg-surface-2"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-body-sm font-medium text-text">{label}</span>
        <span className="block text-meta text-text-2">{help}</span>
      </span>
      <span aria-hidden="true" className={cn('relative h-6 w-10 shrink-0 rounded-full border transition-colors', on ? 'border-accent bg-accent-fill' : 'border-line-strong bg-surface-2')}>
        <span className={cn('absolute top-1/2 size-4 -translate-y-1/2 rounded-full transition-all', on ? 'left-[calc(100%-18px)] bg-on-accent' : 'left-0.5 bg-text-3')} />
      </span>
    </button>
  )
}

function DetailsSection({ community }: { community: Community }) {
  const toast = useToast()
  const [name, setName] = useState(community.name)
  const [topic, setTopic] = useState(community.topic)
  const [description, setDescription] = useState(community.description)
  const [coverFile, setCoverFile] = useState<string | null>(coverFileFromUrl(community.coverUrl))
  const [error, setError] = useState<string | null>(null)

  // Keep local fields in step when the stored community changes after a save or reset.
  useEffect(() => {
    setName(community.name)
    setTopic(community.topic)
    setDescription(community.description)
    setCoverFile(coverFileFromUrl(community.coverUrl))
  }, [community.id, community.name, community.topic, community.description, community.coverUrl])

  const save = () => {
    setError(null)
    const clean = name.trim()
    if (clean.length < 3) {
      setError('Add a name with at least 3 characters.')
      return
    }
    const ok = actions.updateCommunity(community.id, {
      name: clean,
      topic,
      description: description.slice(0, COMMUNITY_DESCRIPTION_MAX),
      coverUrl: coverUrlForFile(coverFile),
    })
    toast.show(ok ? 'Community details saved' : 'Could not save the details. Only the owner and moderators can change them.', ok ? { tone: 'success' } : { tone: 'error' })
  }

  return (
    <section aria-label="Details" className={CARD}>
      <h2 className="text-body font-semibold text-text">Details</h2>
      <div className="mt-2.5 flex flex-col gap-3">
        <div>
          <label htmlFor="settings-name" className={LABEL}>
            Name
          </label>
          <input
            id="settings-name"
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, COMMUNITY_NAME_MAX))}
            maxLength={COMMUNITY_NAME_MAX}
            className={cn(INPUT, 'mt-1.5')}
            autoComplete="off"
          />
          <p className="mt-1 text-right text-meta tabular-nums text-text-2">
            {name.length}/{COMMUNITY_NAME_MAX}
          </p>
        </div>
        <div>
          <label htmlFor="settings-topic" className={LABEL}>
            Topic
          </label>
          <select id="settings-topic" value={COMMUNITY_TOPICS.includes(topic as (typeof COMMUNITY_TOPICS)[number]) ? topic : 'Other'} onChange={(event) => setTopic(event.target.value)} className={cn(INPUT, 'mt-1.5')}>
            {!COMMUNITY_TOPICS.includes(topic as (typeof COMMUNITY_TOPICS)[number]) ? <option value="Other">{topic}</option> : null}
            {COMMUNITY_TOPICS.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="settings-description" className={LABEL}>
            Description
          </label>
          <textarea
            id="settings-description"
            value={description}
            onChange={(event) => setDescription(event.target.value.slice(0, COMMUNITY_DESCRIPTION_MAX))}
            maxLength={COMMUNITY_DESCRIPTION_MAX}
            rows={4}
            className={cn(TEXTAREA, 'mt-1.5')}
          />
          <p className="mt-1 text-right text-meta tabular-nums text-text-2">
            {description.length}/{COMMUNITY_DESCRIPTION_MAX}
          </p>
        </div>
        <div>
          <span className={LABEL}>Cover</span>
          <div role="group" aria-label="Cover photo" className="mt-1.5 grid grid-cols-5 gap-2">
            <button
              type="button"
              aria-pressed={coverFile === null}
              onClick={() => setCoverFile(null)}
              className={cn('grid min-h-11 aspect-[4/3] place-items-center rounded-sm border text-meta', coverFile === null ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface-2 text-text-2')}
            >
              Plain
            </button>
            {COMMUNITY_COVERS.map((entry) => {
              const selected = coverFile === entry.file
              return (
                <button
                  key={entry.file}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`Cover: ${entry.label}`}
                  onClick={() => setCoverFile(entry.file)}
                  className={cn('relative min-h-11 overflow-hidden rounded-sm border-2', selected ? 'border-accent' : 'border-transparent')}
                >
                  <img src={coverUrlForFile(entry.file) ?? ''} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
                  {selected ? (
                    <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-accent-fill text-on-accent" aria-hidden="true">
                      <Check size={12} strokeWidth={2.6} />
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>
        {error ? (
          <p role="alert" className="text-body-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="button" size="lg" onClick={save} className="h-11 self-start px-5">
          Save details
        </Button>
      </div>
    </section>
  )
}

function RulesSection({ community }: { community: Community }) {
  const toast = useToast()
  const [rules, setRules] = useState<Array<{ id: string; text: string }>>(() => community.rules.map((rule) => ({ ...rule })))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setRules(community.rules.map((rule) => ({ ...rule })))
  }, [community.id, community.rules])

  const nonEmpty = rules.filter((rule) => rule.text.trim()).length
  const save = () => {
    setError(null)
    const ok = actions.setCommunityRules(community.id, rules)
    if (!ok) {
      setError('Could not save the rules. Only the owner and moderators can change them.')
      return
    }
    toast.show(nonEmpty === 0 ? 'Rules saved. The community has no rules right now.' : `Rules saved (${Math.min(nonEmpty, COMMUNITY_RULES_MAX)})`, { tone: 'success' })
  }

  return (
    <section aria-label="Rules" className={CARD}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-body font-semibold text-text">Rules</h2>
        <span className="text-meta tabular-nums text-text-2">
          {nonEmpty}/{COMMUNITY_RULES_MAX}
        </span>
      </div>
      <p className="mt-1 text-meta text-text-2">Each rule is at most {COMMUNITY_RULE_MAX} characters. Moderators pick a rule as the reason when they remove a post.</p>
      <ul className="mt-2.5 flex flex-col gap-2">
        {rules.map((rule, index) => (
          <li key={rule.id} className="flex items-start gap-2">
            <span className="mt-3 w-4 shrink-0 text-right text-meta tabular-nums text-text-3">{index + 1}.</span>
            <span className="min-w-0 flex-1">
              <input
                value={rule.text}
                onChange={(event) =>
                  setRules((current) => current.map((entry) => (entry.id === rule.id ? { ...entry, text: event.target.value.slice(0, COMMUNITY_RULE_MAX) } : entry)))
                }
                maxLength={COMMUNITY_RULE_MAX}
                aria-label={`Rule ${index + 1}`}
                className={INPUT}
              />
              <span className="mt-0.5 block text-right text-meta tabular-nums text-text-3">
                {rule.text.length}/{COMMUNITY_RULE_MAX}
              </span>
            </span>
            <button
              type="button"
              aria-label={`Remove rule ${index + 1}`}
              onClick={() => setRules((current) => current.filter((entry) => entry.id !== rule.id))}
              className="grid size-11 shrink-0 place-items-center rounded-sm text-text-2 transition-colors hover:bg-surface-2 hover:text-text"
            >
              <Trash2 size={16} strokeWidth={1.9} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {rules.length === 0 ? <p className="mt-2 text-body-sm text-text-2">No rules yet. Add one so members know what to expect.</p> : null}
      <button
        type="button"
        disabled={rules.length >= COMMUNITY_RULES_MAX}
        onClick={() => setRules((current) => [...current, { id: `r_${Date.now()}_${current.length}`, text: '' }])}
        className="mt-2 inline-flex h-11 items-center gap-1.5 rounded-sm border border-line bg-surface px-3.5 text-body-sm font-semibold text-text transition-colors hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-40"
      >
        <Plus size={16} strokeWidth={2} aria-hidden="true" />
        Add rule
      </button>
      {error ? (
        <p role="alert" className="mt-2 text-body-sm text-danger">
          {error}
        </p>
      ) : null}
      <div className="mt-3">
        <Button type="button" size="lg" onClick={save} className="h-11 px-5">
          Save rules
        </Button>
      </div>
    </section>
  )
}

function PostingSection({ community }: { community: Community }) {
  const toast = useToast()
  const set = (patch: Parameters<typeof actions.updateCommunity>[1], message: string) => {
    const ok = actions.updateCommunity(community.id, patch)
    toast.show(ok ? message : 'Could not save. Only the owner and moderators can change this.', ok ? { tone: 'success' } : { tone: 'error' })
  }
  return (
    <section aria-label="Posting and privacy" className={CARD}>
      <h2 className="text-body font-semibold text-text">Posting and privacy</h2>
      <div className="mt-1.5">
        <ToggleRow
          label="Posts wait for approval"
          help="New posts stay hidden until a moderator approves them."
          on={community.postApproval}
          onToggle={() => set({ postApproval: !community.postApproval }, community.postApproval ? 'Posts go up right away' : 'New posts now wait for approval')}
        />
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <label className="min-w-0 flex-1">
            <span className="block text-meta text-text-2">Who can post</span>
            <select
              value={community.whoCanPost}
              onChange={(event) => set({ whoCanPost: event.target.value === 'anyone' ? 'anyone' : 'members' }, 'Posting permission saved')}
              className={cn(INPUT, 'mt-1')}
            >
              <option value="members">Members only</option>
              <option value="anyone">Anyone</option>
            </select>
          </label>
          <label className="min-w-0 flex-1">
            <span className="block text-meta text-text-2">Privacy</span>
            <select
              value={community.privacy}
              onChange={(event) => set({ privacy: event.target.value === 'request' ? 'request' : 'public' }, 'Privacy saved')}
              className={cn(INPUT, 'mt-1')}
            >
              <option value="public">Public</option>
              <option value="request">Request to join</option>
            </select>
          </label>
        </div>
        <p className="mt-2 text-meta text-text-2">Request to join changes the Join button copy. This local demo adds you right away, because there is no server for a real request.</p>
      </div>
    </section>
  )
}

function ModeratorsSection({ community }: { community: Community }) {
  const state = useAppState()
  const toast = useToast()
  const mods = moderatorsOf(state, community)
  const candidates = getCommunityMembers(state, community).filter((user) => !community.moderatorIds.includes(user.id))
  return (
    <section aria-label="Moderators" className={CARD}>
      <h2 className="text-body font-semibold text-text">Moderators</h2>
      <p className="mt-1 text-meta text-text-2">Moderators can edit rules and details, pin and remove posts, and add other moderators.</p>
      <ul className="mt-2.5 flex flex-col gap-1">
        {mods.map((entry) => (
          <li key={entry.id} className="flex min-h-11 items-center gap-2.5 py-1">
            <Avatar name={entry.user.name} src={entry.user.avatarUrl} size={32} alt="" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body-sm font-medium text-text">{entry.user.name}</span>
              <span className="block truncate text-meta text-text-2">@{entry.user.handle}</span>
            </span>
            {entry.owner ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-meta font-semibold text-accent">
                <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
                Owner
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const ok = actions.removeCommunityModerator(community.id, entry.id)
                  toast.show(ok ? `${entry.user.name} is no longer a moderator` : 'Could not remove this moderator. The owner stays.')
                }}
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-sm border border-line bg-surface px-3 text-meta font-semibold text-text transition-colors hover:bg-surface-2"
              >
                <UserMinus size={15} strokeWidth={1.9} aria-hidden="true" />
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-2 border-t border-line pt-2.5">
        <h3 className="text-body-sm font-semibold text-text">Add a moderator</h3>
        {candidates.length === 0 ? (
          <p className="mt-1 text-meta text-text-2">Every member is already a moderator. Invite someone to join first.</p>
        ) : (
          <ul className="mt-1.5 flex flex-col gap-1">
            {candidates.map((user) => (
              <li key={user.id} className="flex min-h-11 items-center gap-2.5 py-1">
                <Avatar name={user.name} src={user.avatarUrl} size={32} alt="" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body-sm font-medium text-text">{user.name}</span>
                  <span className="block truncate text-meta text-text-2">@{user.handle}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const ok = actions.addCommunityModerator(community.id, user.id)
                    toast.show(ok ? `${user.name} is now a moderator` : 'Could not add this moderator', ok ? { tone: 'success' } : { tone: 'error' })
                  }}
                  className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-sm border border-line bg-surface px-3 text-meta font-semibold text-text transition-colors hover:bg-surface-2"
                >
                  <UserPlus size={15} strokeWidth={1.9} aria-hidden="true" />
                  Make moderator
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

/** /c/:slug/settings: owner and moderators only. Everyone else gets one plain line and a way back. */
export function CommunitySettingsPage() {
  const state = useAppState()
  const { slug = '' } = useParams()
  const community = getCommunityBySlug(state, slug)
  usePageTitle(community ? `${community.name} settings` : 'Community settings')

  if (!community) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="Community not found"
        help="This community may have a different link, or it was never created on this device."
        action={
          <ButtonLink to="/communities" variant="secondary" size="sm" className="h-11">
            See communities
          </ButtonLink>
        }
      />
    )
  }

  if (!isCommunityModerator(state, community)) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="Moderators only"
        help="Only the owner and moderators can open community settings."
        action={
          <ButtonLink to={`/c/${community.slug}`} variant="secondary" size="sm" className="h-11">
            Back to {community.name}
          </ButtonLink>
        }
      />
    )
  }

  const owner = getUser(state, community.ownerId)
  return (
    <div className="mx-auto w-full max-w-[760px] pb-20">
      <div className="px-4 pt-3 md:px-6">
        <Link to={`/c/${community.slug}`} className="inline-flex h-11 items-center gap-1 text-body-sm font-semibold text-text-2 transition-colors hover:text-text">
          <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
          Back to {community.name}
        </Link>
        <h1 className="mt-1 text-title-1 text-text md:text-display">Settings</h1>
        <p className="mt-0.5 text-body-sm text-text-2">
          {community.name} · {memberCountLabel(community)} · Owner {owner?.name ?? 'unknown'}
        </p>
      </div>
      <div className="flex flex-col gap-3 px-4 pt-4 md:px-6">
        <DetailsSection community={community} />
        <RulesSection community={community} />
        <PostingSection community={community} />
        <ModeratorsSection community={community} />
      </div>
    </div>
  )
}
