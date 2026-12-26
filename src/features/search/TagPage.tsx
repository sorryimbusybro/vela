import { Hash } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { actions, useAppState } from '../../store/appStore'
import { hasShape } from '../../lib/shapes'
import { getContentByTag, isTagFollowed } from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { PostCard } from '../home/PostCard'
import { ProfileGrid } from '../profiles/ProfileGrid'
import { ProfileTabBar } from '../profiles/ProfileTabBar'

/** Hashtag page: count, Follow button, tab bar and the same square grid as a profile. */
export function TagPage() {
  const params = useParams()
  const tag = decodeURIComponent(params.tag ?? '').trim().replace(/^#/, '').toLowerCase()
  const state = useAppState()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [openPost, setOpenPost] = useState<ContentItem | null>(null)
  const closePost = useCallback(() => setOpenPost(null), [])
  const items = useMemo(() => getContentByTag(state, tag), [state, tag])
  usePageTitle(`#${tag}`)

  const following = isTagFollowed(state, tag)
  const posts = useMemo(() => items.filter((item) => hasShape(item, 'post')), [items])
  const shorts = useMemo(() => items.filter((item) => hasShape(item, 'short')), [items])
  const videos = useMemo(() => items.filter((item) => hasShape(item, 'video')), [items])

  const tabs = useMemo(() => {
    const list: { id: string; label: string; items: ContentItem[] }[] = []
    if (posts.length > 0) list.push({ id: 'posts', label: 'Posts', items: posts })
    if (shorts.length > 0) list.push({ id: 'shorts', label: 'Shorts', items: shorts })
    if (videos.length > 0) list.push({ id: 'videos', label: 'Videos', items: videos })
    return list
  }, [posts, shorts, videos])

  const tabParam = searchParams.get('tab')
  const activeTab = tabs.find((tab) => tab.id === tabParam) ?? tabs[0]

  const setTab = (id: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('tab', id)
        return next
      },
      { replace: true },
    )
  }

  const toggleFollow = () => {
    if (!tag) return
    actions.toggleTagFollow(tag)
    toast.show(following ? `Unfollowed #${tag}` : `Following #${tag}`, { tone: 'success' })
  }

  if (!tag) {
    return <p className="px-4 py-14 text-center text-body-sm text-text-2">No hashtag here.</p>
  }

  const emptyText =
    activeTab?.id === 'shorts' ? 'No shorts with this hashtag yet.' : activeTab?.id === 'videos' ? 'No videos with this hashtag yet.' : 'No posts with this hashtag yet.'

  return (
    <div className="mx-auto w-full max-w-[720px] pb-10">
      <header className="flex flex-col items-center px-4 pt-5 text-center">
        <span className="grid size-[72px] place-items-center rounded-md border border-line bg-surface-2 text-text">
          <Hash size={32} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h1 className="mt-3 text-title-2 text-text">#{tag}</h1>
        <p className="mt-0.5 text-body-sm text-text-2">
          {items.length} {items.length === 1 ? 'post' : 'posts'}
        </p>
        <Button
          variant={following ? 'secondary' : 'primary'}
          aria-pressed={following}
          onClick={toggleFollow}
          className="mt-3 h-11 w-[200px] rounded-sm"
        >
          {following ? 'Following' : 'Follow'}
        </Button>
      </header>

      {tabs.length === 0 || !activeTab ? (
        <p className="px-4 py-14 text-center text-body-sm text-text-2">No posts with this hashtag yet.</p>
      ) : (
        <div className="mt-4">
          <ProfileTabBar
            tabs={tabs.map((tab) => ({ id: tab.id, label: tab.label }))}
            active={activeTab.id}
            onChange={setTab}
            label={`#${tag} content`}
          />
          <div className="flex items-center justify-between px-4 pb-1 pt-2 md:px-3">
            <p className="text-meta text-text-2" aria-live="polite">
              {activeTab.items.length} {activeTab.items.length === 1 ? 'item' : 'items'}
            </p>
          </div>
          <ProfileGrid
            items={activeTab.items}
            shape={activeTab.id === 'shorts' ? 'short' : activeTab.id === 'videos' ? 'video' : 'post'}
            emptyText={emptyText}
            onOpenPost={setOpenPost}
          />
        </div>
      )}

      <Sheet open={openPost !== null} onClose={closePost} className="md:max-w-[520px]">
        {openPost ? <PostCard item={openPost} eager /> : null}
      </Sheet>
    </div>
  )
}
