import { Plus } from 'lucide-react'
import { useNavigate } from 'react-router'
import { StoryRing } from '../../components/ui/StoryRing'
import { repository } from '../../data/repository'
import { actions, useAppState } from '../../store/appStore'
import { getSessionUser } from '../../store/selectors'
import type { ContentItem } from '../../types/models'

/**
 * Stories row at the top of Home: unseen ring in the accent gradient, seen ring in neutral.
 * The list arrives already ordered (own story first, then newest first), so the index matches the viewer.
 */
export function StoriesTray({ stories, onOpen }: { stories: ContentItem[]; onOpen: (index: number) => void }) {
  const state = useAppState()
  const navigate = useNavigate()
  const me = getSessionUser(state)

  return (
    <section aria-label="Stories" className="border-b border-line">
      <div className="no-scrollbar flex gap-1 overflow-x-auto px-3 py-2.5 md:px-0">
        {stories.map((story, index) => {
          const author = repository.getUser(story.authorId)
          if (!author) return null
          const own = author.id === me.id
          const seen = state.seen.includes(story.id)
          return (
            <button
              key={story.id}
              type="button"
              onClick={() => {
                actions.markSeen([story.id])
                onOpen(index)
              }}
              aria-label={`${own ? 'Your story' : `${author.name}'s story`}${seen ? ', seen' : ', new'}`}
              className="flex w-[68px] shrink-0 flex-col items-center gap-1 rounded-[10px] px-0.5 py-1 transition-opacity duration-[120ms] hover:opacity-85 active:scale-[0.97]"
            >
              <StoryRing name={author.name} src={author.avatarUrl} size={56} seen={seen} own={own} />
              <span className="w-full truncate text-center text-[12px] leading-4 text-text-2">{own ? 'Your story' : author.name.split(' ')[0]}</span>
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => navigate('/studio/story')}
          aria-label="New story"
          className="flex w-[68px] shrink-0 flex-col items-center gap-1 rounded-[10px] px-0.5 py-1 transition-opacity duration-[120ms] hover:opacity-85 active:scale-[0.97]"
        >
          <span className="grid size-9 place-items-center rounded-full border border-dashed border-line-strong bg-surface-2 text-text-2" aria-hidden="true">
            <Plus size={18} strokeWidth={1.8} />
          </span>
          <span className="w-full truncate text-center text-[12px] leading-4 text-text-2">New story</span>
        </button>
      </div>
    </section>
  )
}
