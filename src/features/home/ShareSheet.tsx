import { Bookmark, Check, Columns2, Link2, MessageCircle, Quote, Repeat2, Scissors, Send } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { repository } from '../../data/repository'
import { simulateRequest } from '../../lib/async'
import { cn } from '../../lib/cn'
import { recordShare } from '../../lib/analytics'
import { absoluteUrl, contentPath, copyText } from '../../lib/links'
import { contentShareLabel } from '../inbox/chat/chatUtils'
import { seedRepostCount } from '../../lib/rank'
import { actions, useAppState } from '../../store/appStore'
import { getSessionUser, getUser, isReposted, isSaved } from '../../store/selectors'
import type { ContentItem } from '../../types/models'

function Row({
  icon,
  label,
  hint,
  active = false,
  danger = false,
  disabled = false,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  hint?: string
  active?: boolean
  danger?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-sm px-2 py-3 text-left transition-colors duration-[120ms] ease-out hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-[0.38]',
        danger ? 'text-danger' : active ? 'text-accent' : 'text-text',
      )}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2" aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-medium">{label}</span>
        {hint ? <span className="mt-0.5 block text-meta text-text-2">{hint}</span> : null}
      </span>
      {active ? <Check size={18} strokeWidth={2} className="shrink-0 text-accent" aria-hidden="true" /> : null}
    </button>
  )
}

type Mode = 'menu' | 'send' | 'quote'

/**
 * X / TikTok style share sheet: Copy link, Send in chat, Save, Repost, Quote.
 * Send in chat and Quote swap the sheet body in place, so the user never loses context.
 */
export function ShareSheet({ item, open, onClose }: { item: ContentItem | null; open: boolean; onClose: () => void }) {
  const state = useAppState()
  const toast = useToast()
  const [mode, setMode] = useState<Mode>('menu')
  const [peopleQuery, setPeopleQuery] = useState('')
  const [sendingTo, setSendingTo] = useState<string | null>(null)
  const [quoteText, setQuoteText] = useState('')
  const [quoting, setQuoting] = useState(false)
  const [quoteError, setQuoteError] = useState<string | null>(null)
  const quoteRef = useRef<HTMLTextAreaElement>(null)
  const me = getSessionUser(state)
  const orderRef = useRef(0)

  useEffect(() => {
    if (open) {
      setMode('menu')
      setPeopleQuery('')
      setQuoteText('')
      setQuoteError(null)
      setSendingTo(null)
      orderRef.current += 1
    }
  }, [open, item?.id])

  const navigate = useNavigate()

  const people = useMemo(() => {
    const clean = peopleQuery.trim().toLowerCase()
    return repository
      .getUsers()
      .filter((user) => user.id !== me.id)
      .map((user) => getUser(state, user.id) ?? user)
      .filter((user) => !clean || user.name.toLowerCase().includes(clean) || user.handle.toLowerCase().includes(clean))
  }, [state, me.id, peopleQuery])

  if (!item) return null
  const url = absoluteUrl(contentPath(item))
  const saved = isSaved(state, item.id)
  const reposted = isReposted(state, item.id)
  const repostCount = seedRepostCount(item.id) + (reposted ? 1 : 0)
  const author = getUser(state, item.authorId)
  const isVideoItem = item.media.some((entry) => entry.type === 'video')
  const goDuet = () => {
    close()
    navigate(`/upload?duet=${item.id}`)
  }
  const goStitch = () => {
    close()
    navigate(`/upload?stitch=${item.id}&s=0&e=${Math.max(2, Math.min(5, Math.round(item.durationSec ?? 5))) }`)
  }

  const close = () => {
    onClose()
    setMode('menu')
  }

  const doCopy = async () => {
    const ok = await copyText(url)
    toast.show(ok ? 'Link copied' : 'Could not copy the link', ok ? { tone: 'success' } : { tone: 'error' })
    if (ok) {
      recordShare(item.id, item.authorId, 'copy_link')
      close()
    }
  }

  const doSave = () => {
    try {
      actions.toggleSave(item.id)
      toast.show(saved ? 'Removed from Saved' : 'Saved', { tone: saved ? 'default' : 'success' })
      close()
    } catch {
      toast.show('Could not save. Try again.', { tone: 'error' })
    }
  }

  const doRepost = () => {
    const next = actions.toggleRepost(item.id)
    toast.show(next ? 'Reposted to your followers' : 'Repost removed', { tone: next ? 'success' : 'default' })
    close()
  }

  const sendTo = async (userId: string, name: string) => {
    if (sendingTo) return
    const order = orderRef.current
    setSendingTo(userId)
    try {
      await simulateRequest(260)
      if (order !== orderRef.current) return
      actions.sendChat({ userId, text: contentShareLabel(item.kind), kind: 'content', contentId: item.id })
      recordShare(item.id, item.authorId, 'chat')
      toast.show(`Sent to ${name}`, { tone: 'success' })
      close()
    } catch {
      if (order !== orderRef.current) return
      toast.show('Could not send. Check your connection and try again.', { tone: 'error' })
    } finally {
      setSendingTo(null)
    }
  }

  const postQuote = async () => {
    if (quoting) return
    const clean = quoteText.trim().slice(0, 500)
    const order = orderRef.current
    setQuoteError(null)
    if (!clean && !author) return
    setQuoting(true)
    try {
      await simulateRequest(300)
      if (order !== orderRef.current) return
      const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? `c_quote_${crypto.randomUUID().slice(0, 8)}` : `c_quote_${Date.now().toString(36)}`
      const now = new Date().toISOString()
      actions.addUpload({
        id,
        kind: 'post',
        authorId: state.sessionUserId,
        media: [],
        title: null,
        caption: clean,
        hashtags: [],
        mood: [],
        durationSec: null,
        aspect: '1:1',
        topic: null,
        soundId: item.soundId,
        threadId: id,
        groupId: null,
        sourceItemId: item.id,
        visibility: 'public',
        createdAt: now,
        status: 'ready',
      })
      recordShare(item.id, item.authorId, 'quote')
      toast.show('Quote posted', { tone: 'success' })
      close()
    } catch {
      if (order !== orderRef.current) return
      setQuoteError('Could not post. Check your connection and try again.')
    } finally {
      setQuoting(false)
    }
  }

  const title = mode === 'send' ? 'Send in chat' : mode === 'quote' ? 'Quote post' : 'Share'
  const description =
    mode === 'menu'
      ? (author ? `@${author.handle}` : undefined)
      : mode === 'send'
        ? 'Pick a person. They get a card with the post.'
        : 'Add a thought above the original post.'

  return (
    <Sheet open={open} onClose={close} title={title} description={description}>
      {mode === 'menu' ? (
        <div role="menu" aria-label="Share options" className="flex flex-col pb-1">
          <Row icon={<Link2 size={17} strokeWidth={1.8} />} label="Copy link" hint={url.replace(/^https?:\/\//, '')} onClick={doCopy} />
          <Row icon={<Send size={17} strokeWidth={1.8} />} label="Send in chat" onClick={() => setMode('send')} />
          <Row icon={<Bookmark size={17} strokeWidth={1.8} fill={saved ? 'currentColor' : 'none'} />} label={saved ? 'Saved' : 'Save'} active={saved} onClick={doSave} />
          <Row
            icon={<Repeat2 size={17} strokeWidth={1.8} />}
            label={reposted ? 'Reposted' : 'Repost'}
            hint={`${repostCount} ${repostCount === 1 ? 'repost' : 'reposts'}`}
            active={reposted}
            onClick={doRepost}
          />
          {isVideoItem ? (
            <>
              <Row icon={<Columns2 size={17} strokeWidth={1.8} />} label="Duet" hint="Your clip beside this video" onClick={goDuet} />
              <Row icon={<Scissors size={17} strokeWidth={1.8} />} label="Stitch" hint="A segment of this video, then your clip" onClick={goStitch} />
            </>
          ) : null}
          <Row
            icon={<Quote size={17} strokeWidth={1.8} />}
            label="Quote post"
            hint="Share it with your own caption"
            onClick={() => {
              setMode('quote')
              window.setTimeout(() => quoteRef.current?.focus(), 40)
            }}
          />
        </div>
      ) : null}

      {mode === 'send' ? (
        <div className="flex flex-col gap-3 pt-1">
          <input
            value={peopleQuery}
            onChange={(event) => setPeopleQuery(event.target.value)}
            placeholder="Search people"
            aria-label="Search people to send to"
            autoComplete="off"
            className="h-10 w-full rounded-md border border-line bg-surface-2 px-3.5 text-body text-text placeholder:text-text-3"
          />
          {people.length === 0 ? (
            <p className="py-6 text-center text-body-sm text-text-2">No people match that name.</p>
          ) : (
            <ul className="-mx-2 flex max-h-[46dvh] flex-col overflow-y-auto">
              {people.map((person) => (
                <li key={person.id}>
                  <button
                    type="button"
                    disabled={sendingTo !== null}
                    onClick={() => void sendTo(person.id, person.name)}
                    className="flex w-full items-center gap-3 rounded-sm px-2 py-2.5 text-left transition-colors duration-[120ms] ease-out hover:bg-surface-2 disabled:opacity-[0.55]"
                  >
                    <Avatar name={person.name} src={person.avatarUrl} size={40} alt="" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body-sm font-medium text-text">{person.name}</span>
                      <span className="block truncate text-meta text-text-2">@{person.handle}</span>
                    </span>
                    {sendingTo === person.id ? (
                      <span className="shrink-0 text-meta text-text-2">Sending…</span>
                    ) : (
                      <MessageCircle size={18} strokeWidth={1.8} className="shrink-0 text-text-2" aria-hidden="true" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={() => setMode('menu')} className="self-start rounded-sm px-1 py-1 text-meta font-medium text-accent hover:underline">
            Back
          </button>
        </div>
      ) : null}

      {mode === 'quote' ? (
        <div className="flex flex-col gap-3 pt-1">
          <textarea
            ref={quoteRef}
            value={quoteText}
            onChange={(event) => setQuoteText(event.target.value.slice(0, 500))}
            maxLength={500}
            rows={3}
            placeholder="Add a thought…"
            aria-label="Quote caption"
            className="min-h-[88px] w-full resize-none rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-body text-text placeholder:text-text-3"
          />
          {author ? (
            <div className="rounded-md border border-line bg-surface-2/60 p-3">
              <div className="flex items-center gap-2">
                <Avatar name={author.name} src={author.avatarUrl} size={24} alt="" />
                <span className="truncate text-meta font-semibold text-text">{author.name}</span>
                <span className="truncate text-meta text-text-2">@{author.handle}</span>
              </div>
              <p className="mt-1.5 line-clamp-3 text-body-sm text-text">{(item.title ?? item.caption).trim() || 'Photo post'}</p>
            </div>
          ) : null}
          <p className="text-right text-meta tabular-nums text-text-3">{quoteText.length}/500</p>
          {quoteError ? (
            <p role="alert" className="text-meta text-danger">
              {quoteError}
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setMode('menu')} className="rounded-sm px-1 py-1 text-meta font-medium text-accent hover:underline">
              Back
            </button>
            <Button type="button" size="md" onClick={() => void postQuote()} disabled={quoting || !quoteText.trim()} className="h-10 px-4">
              {quoting ? 'Posting…' : 'Post quote'}
            </Button>
          </div>
        </div>
      ) : null}
    </Sheet>
  )
}
