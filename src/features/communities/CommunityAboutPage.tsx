import { CalendarDays, ChevronLeft, Settings, UsersRound } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAppState } from '../../store/appStore'
import { getCommunityBySlug, getCommunityMembers, getCommunityPosts, isCommunityModerator } from '../../store/selectors'
import { BellButton, InvitePanel, JoinButton, RulesCard, memberCountLabel, moderatorsOf } from './communityUi'

function formatJoinDate(iso: string): string {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return 'recently'
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

/** /c/:slug/about: what the community is, its rules (accept once), moderators and the invite box. */
export function CommunityAboutPage() {
  const state = useAppState()
  const { slug = '' } = useParams()
  const community = getCommunityBySlug(state, slug)
  usePageTitle(community ? `About ${community.name}` : 'About community')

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

  const mod = isCommunityModerator(state, community)
  const mods = moderatorsOf(state, community)
  const members = getCommunityMembers(state, community)
  const posts = getCommunityPosts(state, community.id, false)
  const showMembers = community.memberIds.some((id) => id !== state.sessionUserId)

  return (
    <div className="mx-auto w-full max-w-[760px] pb-20">
      <div className="px-4 pt-3 md:px-6">
        <Link
          to={`/c/${community.slug}`}
          className="inline-flex h-11 items-center gap-1 text-body-sm font-semibold text-text-2 transition-colors hover:text-text"
        >
          <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
          Back to {community.name}
        </Link>
      </div>

      <header className="px-4 pt-1 md:px-6">
        {community.coverUrl ? (
          <img
            src={community.coverUrl}
            alt=""
            className="h-24 w-full rounded-md border border-line object-cover md:h-40"
            decoding="async"
          />
        ) : null}
        <div className="mt-3 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-title-1 leading-6 text-text md:text-display md:leading-7">{community.name}</h1>
            <p className="mt-0.5 text-meta text-text-2">
              {community.topic} · {memberCountLabel(community)} · {posts.length} {posts.length === 1 ? 'post' : 'posts'}
            </p>
          </div>
          <JoinButton community={community} />
        </div>
        <p className="mt-2.5 max-w-[62ch] whitespace-pre-line break-words text-body leading-[1.35] text-text">
          {community.description || 'No description yet.'}
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-text-2">
          <span className="inline-flex items-center gap-1">
            <CalendarDays size={13} strokeWidth={1.9} aria-hidden="true" />
            Started {formatJoinDate(community.createdAt)}
          </span>
          <span>{community.privacy === 'request' ? 'Request to join' : 'Public'}</span>
          <span>{community.postApproval ? 'Posts wait for approval' : 'Posts go up right away'}</span>
          <span>{community.whoCanPost === 'anyone' ? 'Anyone can post' : 'Members can post'}</span>
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <BellButton community={community} />
          {mod ? (
            <ButtonLink
              to={`/c/${community.slug}/settings`}
              variant="secondary"
              size="md"
              icon={<Settings size={16} strokeWidth={1.9} aria-hidden="true" />}
              className="h-11"
            >
              Settings
            </ButtonLink>
          ) : null}
        </div>
      </header>

      <div className="flex flex-col gap-3 px-4 pt-4 md:px-6">
        <RulesCard community={community} variant="about" />

        <section aria-label="Moderators" className="rounded-md border border-line bg-surface p-3.5">
          <h2 className="text-body font-semibold text-text">Moderators</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {mods.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2.5">
                <Avatar name={entry.user.name} src={entry.user.avatarUrl} size={32} alt="" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body-sm font-medium text-text">{entry.user.name}</span>
                  <span className="block truncate text-meta text-text-2">@{entry.user.handle}</span>
                </span>
                {entry.owner ? <span className="shrink-0 text-meta font-semibold text-accent">Owner</span> : <span className="shrink-0 text-meta text-text-2">Moderator</span>}
              </li>
            ))}
          </ul>
        </section>

        {showMembers ? (
          <section aria-label="Members" className="rounded-md border border-line bg-surface p-3.5">
            <h2 className="text-body font-semibold text-text">Members</h2>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
              {members
                .filter((user) => user.id !== state.sessionUserId)
                .map((user) => (
                  <li key={user.id} className="flex items-center gap-2">
                    <Avatar name={user.name} src={user.avatarUrl} size={24} alt="" />
                    <span className="max-w-[140px] truncate text-body-sm text-text">{user.name}</span>
                  </li>
                ))}
            </ul>
            <p className="mt-2 text-meta text-text-2">Counts come from the real member list on this device. No inflated numbers.</p>
          </section>
        ) : null}

        <InvitePanel community={community} />
      </div>
    </div>
  )
}
