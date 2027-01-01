import { ArrowDownWideNarrow, Flame, Info, PenLine, Settings, Share2, UsersRound } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Sheet } from '../../components/ui/Sheet'
import { usePageTitle } from '../../hooks/usePageTitle'
import { seedLikeCount } from '../../lib/rank'
import { cn } from '../../lib/cn'
import { actions, useAppState } from '../../store/appStore'
import { getCommunityBySlug, getCommunityMembership, getCommunityPosts, isCommunityMember, isCommunityModerator, isScheduled } from '../../store/selectors'
import type { Community, ContentItem } from '../../types/models'
import { PostCard } from '../home/PostCard'
import { BellButton, InvitePanel, JoinButton, RemovePostSheet, RulesCard, memberCountLabel } from './communityUi'

type Sort = 'new' | 'top'

const SORT_OPTIONS: Array<{ id: Sort; label: string }> = [
  { id: 'new', label: 'New' },
  { id: 'top', label: 'Top' },
]

function CommunityCoverBanner({ community }: { community: Community }) {
  return (
    <div className="relative h-24 w-full overflow-hidden bg-surface-2 md:h-40">
      {community.coverUrl ? (
        <img src={community.coverUrl} alt="" className="size-full object-cover" loading="eager" decoding="async" />
      ) : (
        <div className="grid size-full place-items-center text-text-3" aria-hidden="true">
          <UsersRound size={28} strokeWidth={1.6} />
        </div>
      )}
    </div>
  )
}

/** Feed order: pinned posts first, then New (newest first) or Top (most liked first). */
function orderPosts(community: Community, posts: ContentItem[], sort: Sort): ContentItem[] {
  const pinned = community.pinnedPostIds
  const rank = (item: ContentItem) => {
    const index = pinned.indexOf(item.id)
    return index === -1 ? Number.MAX_SAFE_INTEGER : index
  }
  return [...posts].sort((a, b) => {
    const pinDiff = rank(a) - rank(b)
    if (pinDiff !== 0) return pinDiff
    if (sort === 'top') return seedLikeCount(b.id) - seedLikeCount(a.id) || b.createdAt.localeCompare(a.createdAt)
    return b.createdAt.localeCompare(a.createdAt)
  })
}

/**
 * /c/:slug: cover, name, real member count, Join pill, bell, composer, rules card before the
 * first post, New/Top sort, and the same PostCard used everywhere. Moderators get pin, remove and
 * approval tools in the post menu.
 */
export function CommunityPage() {
  const state = useAppState()
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const community = getCommunityBySlug(state, slug)
  const [sort, setSort] = useState<Sort>('new')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [removing, setRemoving] = useState<ContentItem | null>(null)
  usePageTitle(community ? community.name : 'Community')

  const membership = community ? getCommunityMembership(state, community.id) : undefined
  const mod = community ? isCommunityModerator(state, community) : false
  const joined = community ? isCommunityMember(state, community.id) : false
  const posts = useMemo(() => {
    if (!community) return []
    const list = getCommunityPosts(state, community.id, mod).filter((item) => !isScheduled(item))
    return orderPosts(community, list, sort)
  }, [community, state, mod, sort])

  if (!community) {
    return (
      <EmptyState
        icon={UsersRound}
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

  const canPost = joined || community.whoCanPost === 'anyone'
  const inviteBanner = params.get('invite') === '1'

  return (
    <div className="mx-auto w-full max-w-[760px] pb-20">
      {inviteBanner ? (
        <div className="flex items-start gap-2 border-b border-line bg-accent-soft px-4 py-2.5 text-body-sm leading-[1.35] text-text md:px-6">
          <Info size={16} strokeWidth={1.9} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
          <span>You opened an invite link. This is a local demo link, so it only works on this device.</span>
        </div>
      ) : null}

      <div className="md:overflow-hidden md:rounded-md md:border md:border-line">
        <CommunityCoverBanner community={community} />
      </div>

      <header className="px-4 pt-3 md:px-0">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-title-1 leading-6 text-text md:text-display md:leading-7">{community.name}</h1>
            <p className="mt-0.5 text-meta text-text-2">
              {community.topic} · {memberCountLabel(community)}
              {community.privacy === 'request' ? ' · Request to join' : ' · Public'}
            </p>
          </div>
          <JoinButton community={community} />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {joined ? <BellButton community={community} /> : null}
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex h-11 items-center gap-1.5 rounded-sm border border-line bg-surface px-3.5 text-body-sm font-semibold text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2"
          >
            <Share2 size={16} strokeWidth={1.9} aria-hidden="true" />
            Invite
          </button>
          <Link
            to={`/c/${community.slug}/about`}
            className="inline-flex h-11 items-center gap-1.5 rounded-sm px-3.5 text-body-sm font-semibold text-text-2 transition-colors duration-[120ms] ease-out hover:bg-surface-2 hover:text-text"
          >
            <Info size={16} strokeWidth={1.9} aria-hidden="true" />
            About
          </Link>
          {mod ? (
            <Link
              to={`/c/${community.slug}/settings`}
              className="inline-flex h-11 items-center gap-1.5 rounded-sm px-3.5 text-body-sm font-semibold text-accent transition-colors duration-[120ms] ease-out hover:bg-accent-soft"
            >
              <Settings size={16} strokeWidth={1.9} aria-hidden="true" />
              Settings
            </Link>
          ) : null}
        </div>
      </header>

      {/* Composer: names the community and opens the same Create post screen. */}
      <div className="px-4 pt-3 md:px-0">
        {canPost ? (
          <Link
            to={`/upload?community=${community.slug}`}
            className="flex min-h-11 w-full items-center gap-2.5 rounded-md border border-line bg-surface px-3.5 py-2.5 text-left transition-colors duration-[120ms] ease-out hover:bg-surface-2"
          >
            <PenLine size={18} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-accent" />
            <span className="min-w-0 flex-1 truncate text-body-sm text-text-2">
              Post in <span className="font-semibold text-text">{community.name}</span>
            </span>
            <span className="shrink-0 text-meta font-semibold text-accent">Write</span>
          </Link>
        ) : (
          <p className="flex min-h-11 items-center rounded-md border border-line bg-surface px-3.5 py-2.5 text-body-sm text-text-2">
            {joined ? 'Only moderators can post here right now.' : `Join ${community.name} to post.`}
          </p>
        )}
        {membership && !membership.rulesAcceptedAt && community.rules.length > 0 ? (
          <p className="mt-1 text-meta text-text-2">
            <Link to={`/c/${community.slug}/about`} className="font-medium text-accent hover:underline">
              Read the community rules
            </Link>{' '}
            once before your first post.
          </p>
        ) : null}
        {community.postApproval && !mod ? (
          <p className="mt-1.5 text-meta text-text-2">New posts wait for a moderator to approve them.</p>
        ) : null}
      </div>

      {/* Rules card before the first post, until the local member accepts it once. */}
      {membership && !membership.rulesAcceptedAt ? <RulesCard community={community} variant="feed" className="mx-4 mt-3 md:mx-0" /> : null}
      {!membership && community.rules.length > 0 ? <RulesCard community={community} variant="feed" className="mx-4 mt-3 md:mx-0" /> : null}

      <div className="mt-3 flex items-center gap-1 border-b border-line px-4 md:px-0">
        {SORT_OPTIONS.map((option) => {
          const selected = sort === option.id
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setSort(option.id)}
              className={cn(
                'relative inline-flex h-11 items-center gap-1.5 px-3 text-body-sm transition-colors duration-[120ms] ease-out',
                selected ? 'font-semibold text-text after:absolute after:bottom-0 after:left-2 after:right-2 after:h-[2px] after:rounded-full after:bg-accent' : 'font-medium text-text-2 hover:text-text',
              )}
            >
              {option.id === 'new' ? <ArrowDownWideNarrow size={15} strokeWidth={1.9} aria-hidden="true" /> : <Flame size={15} strokeWidth={1.9} aria-hidden="true" />}
              {option.label}
            </button>
          )
        })}
        <span className="ml-auto text-meta text-text-2">{posts.length} {posts.length === 1 ? 'post' : 'posts'}</span>
      </div>

      {posts.length === 0 ? (
        <EmptyState
          icon={PenLine}
          title="No posts yet"
          help={canPost ? `Be the first to post in ${community.name}.` : 'Join and start the first conversation.'}
          action={
            canPost ? (
              <ButtonLink to={`/upload?community=${community.slug}`} size="sm" className="h-11">
                Write the first post
              </ButtonLink>
            ) : undefined
          }
        />
      ) : (
        <div className="pt-1 md:px-1.5">
          {posts.map((item, index) => {
            const pinned = community.pinnedPostIds.includes(item.id)
            const pending = item.communityPending === true
            return (
              <div key={item.id}>
                {pending ? (
                  <div className="mx-4 mt-3 flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface-2 px-3.5 py-2.5 md:mx-0">
                    <span className="min-w-0 flex-1 text-body-sm text-text">Waiting for a moderator to approve this post.</span>
                    <button
                      type="button"
                      onClick={() => {
                        actions.approveCommunityPost(item.id)
                      }}
                      className="inline-flex h-11 items-center rounded-sm bg-accent-fill px-3.5 text-body-sm font-semibold text-on-accent hover:bg-accent-fill-hover"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemoving(item)}
                      className="inline-flex h-11 items-center rounded-sm border border-line bg-surface px-3.5 text-body-sm font-semibold text-text hover:bg-surface-2"
                    >
                      Remove
                    </button>
                  </div>
                ) : null}
                <PostCard
                  item={item}
                  eager={index === 0}
                  moderation={
                    mod
                      ? {
                          pinned,
                          onPin: () => {
                            actions.toggleCommunityPin(community.id, item.id)
                          },
                          onRemove: () => setRemoving(item),
                        }
                      : undefined
                  }
                />
              </div>
            )
          })}
        </div>
      )}

      <Sheet open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite people" description={community.name}>
        <InvitePanel community={community} className="border-0 p-0" />
      </Sheet>

      <RemovePostSheet community={community} post={removing} open={removing !== null} onClose={() => setRemoving(null)} />
    </div>
  )
}
