import { Columns2, MessageCircleQuestion, PenLine, Scissors, Send } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useToast } from '../../components/ui/Toast'
import { contentPath } from '../../lib/links'
import { actions, useAppState } from '../../store/appStore'
import { getCommentsFor, getContentById, getUser } from '../../store/selectors'
import type { ContentItem } from '../../types/models'

function tally(contentId: string, optionId: string): number {
  let hash = 7
  const seed = `${contentId}:${optionId}`
  for (let index = 0; index < seed.length; index += 1) hash = (hash * 31 + seed.charCodeAt(index)) % 100003
  return (hash % 17) + 2
}

/**
 * Post extras that sit under the caption: a poll (one vote per device, results after voting),
 * a Q&A question box, the quoted comment on a video reply, and duet/stitch links to the source.
 */
export function PostExtras({ item }: { item: ContentItem }) {
  const state = useAppState()
  const toast = useToast()
  const [question, setQuestion] = useState('')
  const poll = item.poll ?? null
  const qa = item.qa ?? null
  const source = item.duetOfId ? getContentById(state, item.duetOfId) : item.stitchOfId ? getContentById(state, item.stitchOfId) : undefined
  const replySource = item.replyToContentId && !item.replyToText ? getContentById(state, item.replyToContentId) : undefined
  const hasExtras = !!(poll || qa || item.replyToCommentId || item.duetOfId || item.stitchOfId)
  if (!hasExtras) return null

  const voted = poll ? state.pollVotes[item.id] : undefined
  const counts = poll ? poll.options.map((option) => tally(item.id, option.id) + (voted === option.id ? 1 : 0)) : []
  const total = counts.reduce((sum, count) => sum + count, 0) || 1
  const questions = qa ? getCommentsFor(state, item.id).filter((comment) => comment.isQuestion) : []

  return (
    <div className="flex flex-col gap-2 px-4 pt-2 md:px-0">
      {item.replyToCommentId ? (
        <div className="rounded-sm border-l-2 border-accent bg-surface-2 px-3 py-2">
          <p className="text-meta font-semibold text-accent">
            Video reply{item.replyToHandle ? ` to @${item.replyToHandle}` : ''}
            {item.replyToContentId ? (
              <>
                {' · '}
                <Link to={contentPath(getContentById(state, item.replyToContentId) ?? { id: item.replyToContentId, kind: 'post' })} className="font-medium hover:underline">
                  original post
                </Link>
              </>
            ) : null}
          </p>
          {item.replyToText ? <p className="mt-0.5 text-body-sm text-text-2">“{item.replyToText}”</p> : null}
        </div>
      ) : null}

      {item.duetOfId || item.stitchOfId ? (
        <Link
          to={source ? contentPath(source) : '#'}
          className="inline-flex w-fit max-w-full items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-meta font-semibold text-text-2 hover:text-text"
        >
          {item.duetOfId ? <Columns2 size={15} strokeWidth={1.75} aria-hidden="true" /> : <Scissors size={15} strokeWidth={1.75} aria-hidden="true" />}
          <span className="truncate">
            {item.duetOfId ? 'Duet' : 'Stitch'} with @{source ? (getUser(state, source.authorId)?.handle ?? 'creator') : 'creator'}
            {source ? ` · ${source.title ?? (source.caption.split('\n')[0] || 'Watch the source')}` : ' · source'}
          </span>
        </Link>
      ) : null}

      {poll ? (
        <section aria-label={`Poll: ${poll.question}`} className="rounded-md border border-line bg-surface p-3">
          <p className="text-meta font-medium text-text-2">Poll</p>
          <p className="mt-0.5 text-body-strong font-semibold text-text">{poll.question}</p>
          <div className="mt-2 flex flex-col gap-1.5">
            {poll.options.map((option, index) => {
              const pct = Math.round((counts[index] / total) * 100)
              return voted ? (
                <div key={option.id} className="relative overflow-hidden rounded-sm bg-surface-2 px-3 py-2 text-body-sm">
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-accent-soft" style={{ width: `${pct}%` }} />
                  <span className="relative flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-text">
                      {option.label}
                      {voted === option.id ? <span className="ml-1.5 text-meta font-semibold text-accent">Your vote</span> : null}
                    </span>
                    <span className="shrink-0 text-meta tabular-nums text-text-2">{pct}%</span>
                  </span>
                </div>
              ) : (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    if (actions.votePoll(item.id, option.id)) toast.show('Vote counted on this device', { tone: 'success' })
                  }}
                  className="h-11 w-full rounded-sm border border-line bg-surface-2 px-3 text-left text-body-sm font-medium text-text transition-colors duration-[120ms] hover:border-line-strong hover:bg-surface-3"
                >
                  {option.label}
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-meta text-text-3">
            {voted ? `Results shown after your vote · ${total} votes on this device` : 'One vote per person on this device. Results show after you vote.'}
          </p>
        </section>
      ) : null}

      {qa ? (
        <section aria-label="Q&A" className="rounded-md border border-line bg-surface p-3">
          <p className="flex items-center gap-1.5 text-meta font-medium text-text-2">
            <MessageCircleQuestion size={15} strokeWidth={1.75} aria-hidden="true" />
            Q&amp;A
          </p>
          {qa.prompt ? <p className="mt-0.5 text-body-sm text-text">{qa.prompt}</p> : null}
          <form
            className="mt-2 flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              const clean = question.trim()
              if (!clean) return
              actions.addComment({ contentId: item.id, text: clean.slice(0, 280), isQuestion: true })
              setQuestion('')
              toast.show('Question sent', { tone: 'success' })
            }}
          >
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={280}
              placeholder="Type your question…"
              aria-label="Ask a question"
              className="h-11 min-w-0 flex-1 rounded-md border border-line bg-surface-2 px-3 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={!question.trim()}
              aria-label="Send question"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-fill text-on-accent transition-colors duration-[120ms] hover:bg-accent-fill-hover disabled:opacity-40"
            >
              <Send size={17} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </form>
          {questions.length > 0 ? (
            <ul className="mt-2 flex flex-col gap-1.5 border-t border-line pt-2">
              {questions.slice(-3).map((entry) => (
                <li key={entry.id} className="flex items-start gap-1.5 text-body-sm text-text-2">
                  <PenLine size={14} strokeWidth={1.75} aria-hidden="true" className="mt-1 shrink-0 text-text-3" />
                  <span className="min-w-0 break-words">
                    <span className="font-medium text-text">{getUser(state, entry.authorId)?.handle ? `@${getUser(state, entry.authorId)?.handle}` : 'Someone'}:</span> {entry.text}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-2 text-meta text-text-3">{questions.length === 0 ? 'No questions yet. Answers show in the comments.' : `${questions.length} ${questions.length === 1 ? 'question' : 'questions'} · answers show in the comments`}</p>
        </section>
      ) : null}

      {replySource ? (
        <p className="text-meta text-text-3">
          In reply to{' '}
          <Link to={contentPath(replySource)} className="font-medium text-accent hover:underline">
            {replySource.title ?? 'this post'}
          </Link>
        </p>
      ) : null}
    </div>
  )
}
