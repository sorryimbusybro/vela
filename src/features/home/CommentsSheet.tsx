import { Heart, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Sheet } from '../../components/ui/Sheet'
import { repository } from '../../data/repository'
import { cn } from '../../lib/cn'
import { formatCount, relativeTime } from '../../lib/format'
import { actions, useAppState } from '../../store/appStore'
import { getCommentsFor } from '../../store/selectors'
import type { Comment, ContentItem } from '../../types/models'

function CommentRow({ comment, reply = false }: { comment: Comment; reply?: boolean }) {
  const state = useAppState()
  const author = repository.getUser(comment.authorId)
  const liked = state.commentLikes.includes(comment.id)
  if (!author) return null
  const likeCount = comment.likeCount + (liked ? 1 : 0)

  return (
    <li className={cn('flex items-start gap-2.5', reply && 'pl-11')}>
      <Link to={`/u/${author.handle}`} className="mt-0.5 rounded-full" aria-label={`${author.name} profile`}>
        <Avatar name={author.name} src={author.avatarUrl} size={32} alt="" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-body-sm text-text">
          <Link to={`/u/${author.handle}`} className="font-semibold hover:underline">
            {author.name}
          </Link>{' '}
          <span className="text-meta text-text-2">@{author.handle} · {relativeTime(comment.createdAt)}</span>
        </p>
        <p className="break-words text-body-sm text-text">{comment.text}</p>
      </div>
      <button
        type="button"
        aria-pressed={liked}
        aria-label={liked ? `Unlike comment by ${author.name}` : `Like comment by ${author.name}, ${formatCount(likeCount)} likes`}
        onClick={() => actions.toggleCommentLike(comment.id)}
        className={cn(
          'mt-0.5 inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-text-2 transition-colors duration-[120ms] hover:bg-surface-2 hover:text-text',
          liked && 'text-accent hover:text-accent',
        )}
      >
        <Heart size={15} strokeWidth={1.75} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
        {likeCount > 0 ? <span className="text-meta tabular-nums">{formatCount(likeCount)}</span> : null}
      </button>
    </li>
  )
}

export function CommentsSheet({
  open,
  onClose,
  item,
  authorName,
}: {
  open: boolean
  onClose: () => void
  item: ContentItem
  authorName: string
}) {
  const state = useAppState()
  const [text, setText] = useState('')
  const comments = getCommentsFor(state, item.threadId)
  const roots = comments.filter((comment) => !comment.parentId || !comments.some((parent) => parent.id === comment.parentId))
  const repliesOf = (commentId: string) => comments.filter((comment) => comment.parentId === commentId)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) return
    actions.addComment({ contentId: item.id, threadId: item.threadId, text })
    setText('')
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`Comments (${comments.length})`}
      description={`Post by ${authorName}`}
      footer={
        <form onSubmit={submit} className="flex items-center gap-2">
          <Input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Add a comment…"
            aria-label="Add a comment"
            autoComplete="off"
            maxLength={500}
            wrapperClassName="flex-1"
          />
          <Button type="submit" size="md" disabled={!text.trim()} icon={<Send size={16} aria-hidden="true" />} className="h-11 md:h-11">
            Post
          </Button>
        </form>
      }
    >
      {comments.length === 0 ? (
        <p className="px-1 py-8 text-center text-body-sm text-text-2">No comments yet. Be the first to say something.</p>
      ) : (
        <ul className="flex flex-col gap-4 py-1">
          {roots.map((comment) => (
            <li key={comment.id} className="flex flex-col gap-3">
              <ul className="flex flex-col gap-3">
                <CommentRow comment={comment} />
                {repliesOf(comment.id).map((reply) => (
                  <CommentRow key={reply.id} comment={reply} reply />
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}
