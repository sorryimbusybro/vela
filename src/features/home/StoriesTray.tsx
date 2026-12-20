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
  const me = getSessionUser(state)

  if (stories.length === 0) return null

  return (
    <section aria-label="Stories" className="border-b border-line">
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 py-3 md:px-0">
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
              className="flex w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-lg px-0.5 py-1 transition-opacity duration-[120ms] hover:opacity-85 active:scale-[0.97]"
            >
              <StoryRing name={author.name} src={author.avatarUrl} size={64} seen={seen} own={own} />
              <span className="w-full truncate text-center text-[12px] leading-4 text-text-2">{own ? 'Your story' : author.name.split(' ')[0]}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
