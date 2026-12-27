import { EyeOff, HelpCircle, ThumbsDown } from 'lucide-react'
import { useMemo } from 'react'
import { NOT_INTERESTED_REASONS } from '../../config'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { whySeeing } from '../../lib/rank'
import { actions, useAppState } from '../../store/appStore'
import { getAllContent, getFeedSignals, getUser } from '../../store/selectors'
import type { ContentItem, NotInterestedReason } from '../../types/models'

const ROW =
  'flex min-h-12 w-full items-center gap-3 rounded-sm px-2 py-2 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2'

function reasonToast(reason: NotInterestedReason, authorName: string, topic: string | null): string {
  const topicPhrase = topic ? `less ${topic}` : 'fewer posts like this'
  if (reason === 'not_for_me') return `Hidden. We'll show fewer posts from ${authorName} and ${topicPhrase}.`
  if (reason === 'repetitive') return `Hidden. We'll show ${topicPhrase} for a while.`
  if (reason === 'already_seen') return "Hidden. It's marked as already seen."
  return 'Hidden for now. You can undo it from the end of the feed.'
}

/**
 * "Not interested" asks why once: four plain reasons, one tap, stored on this device.
 * The reason changes the ranking: Not for me lowers the author and topic, Too repetitive lowers the topic.
 */
export function NotInterestedSheet({
  item,
  open,
  onClose,
}: {
  item: ContentItem
  open: boolean
  onClose: () => void
}) {
  const state = useAppState()
  const toast = useToast()
  const author = getUser(state, item.authorId)
  const authorName = author?.name ?? 'this person'
  if (!open) return null
  return (
    <Sheet open={open} onClose={onClose} title="Why not?" description={`@${author?.handle ?? 'unknown'} · ${item.topic ?? 'No topic'}`}>
      <div className="flex flex-col pb-1">
        <p className="px-2 pb-2 text-body-sm text-text-2">Pick one reason. It takes one tap and helps tune your feed.</p>
        {NOT_INTERESTED_REASONS.map((reason) => (
          <button
            key={reason.id}
            type="button"
            className={ROW}
            onClick={() => {
              actions.markNotInterested(item.id, reason.id)
              onClose()
              toast.show(reasonToast(reason.id, authorName, item.topic), { tone: 'success' })
            }}
          >
            <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-text-2" />
            <span className="min-w-0">
              <span className="block font-medium">{reason.label}</span>
              <span className="block text-meta text-text-2">{reason.help}</span>
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

/**
 * "Why am I seeing this?": one plain line from real signals, plus one button to show fewer like it.
 */
export function WhyThisSheet({
  item,
  open,
  onClose,
}: {
  item: ContentItem
  open: boolean
  onClose: () => void
}) {
  const state = useAppState()
  const toast = useToast()
  const line = useMemo(() => {
    const signals = getFeedSignals(state)
    const author = getUser(state, item.authorId)
    return whySeeing(item, signals, getAllContent(state), author?.name)
  }, [state, item])
  if (!open) return null
  const topic = item.topic
  return (
    <Sheet open={open} onClose={onClose} title="Why am I seeing this?" description={item.title ?? item.caption.slice(0, 80)}>
      <div className="flex flex-col gap-4 px-2 pb-2 pt-1">
        <p className="flex items-start gap-2.5 text-body text-text">
          <HelpCircle size={18} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
          <span>{line}</span>
        </p>
        <button
          type="button"
          className="flex h-11 w-full items-center justify-center gap-2 rounded-md border border-line bg-surface-2 px-4 text-body-sm font-semibold text-text transition-colors duration-[120ms] ease-out hover:bg-surface-3"
          onClick={() => {
            actions.showFewerLikeThis(item.id, topic)
            onClose()
            toast.show(topic ? `You'll see fewer ${topic} posts.` : "You'll see fewer posts like this.", { tone: 'success' })
          }}
        >
          <ThumbsDown size={18} strokeWidth={1.75} aria-hidden="true" />
          Show fewer like this
        </button>
        <p className="text-meta text-text-2">
          {topic ? `This hides this item and moves ${topic} lower in For You. ` : 'This hides this item and moves similar posts lower in For You. '}
          You can change this in Settings, Feed.
        </p>
      </div>
    </Sheet>
  )
}
