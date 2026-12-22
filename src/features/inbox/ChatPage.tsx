import { ArrowLeft, Check, CheckCheck, MessageCircle, Send, Smile } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconButton } from '../../components/ui/IconButton'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { dayKey, shiftDay } from '../../lib/time'
import { actions, useAppState } from '../../store/appStore'
import { getConversation, getSessionUser } from '../../store/selectors'

function dayLabel(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Earlier'
  const key = dayKey(date)
  const today = dayKey()
  if (key === today) return 'Today'
  if (key === shiftDay(today, -1)) return 'Yesterday'
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  })
}

function clockTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

/**
 * Chat view: seed messages, accepted requests and locally sent messages. Bubbles are grouped by
 * day with a time under each one, own messages sit right in a burgundy tint with read ticks.
 */
export function ChatPage() {
  const { chatId = '' } = useParams()
  const navigate = useNavigate()
  const state = useAppState()
  const conversation = getConversation(state, chatId)
  const me = getSessionUser(state)
  const [text, setText] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  usePageTitle(conversation ? conversation.user.name : 'Chat')

  const messageCount = conversation?.messages.length ?? 0
  const hasUnreadOwn = conversation?.messages.some((message) => message.senderId === me.id && !message.read) ?? false

  const goBack = useCallback(() => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/inbox?tab=messages')
  }, [navigate])

  // Escape closes the chat, unless a sheet or dialog is open on top of it.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (document.querySelector('[role="dialog"]')) return
      goBack()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goBack])

  useEffect(() => {
    if (chatId) actions.markChatRead(chatId)
  }, [chatId])

  // Read receipts: a sent message gets its second tick shortly after it lands.
  useEffect(() => {
    if (!chatId || !hasUnreadOwn) return
    const timer = window.setTimeout(() => actions.markMyChatMessagesRead(chatId), 700)
    return () => window.clearTimeout(timer)
  }, [chatId, hasUnreadOwn, messageCount])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messageCount])

  if (!conversation) {
    return (
      <div className="flex h-dvh flex-col">
        <header className="flex h-14 shrink-0 items-center border-b border-line px-2">
          <IconButton label="Go back" onClick={goBack}>
            <ArrowLeft size={24} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
        </header>
        <EmptyState
          icon={MessageCircle}
          title="This chat is not here"
          help="The person may not have a conversation with you yet."
          action={
            <ButtonLink to="/inbox?tab=messages" variant="secondary" size="sm">
              Back to messages
            </ButtonLink>
          }
        />
      </div>
    )
  }

  const send = (event: FormEvent) => {
    event.preventDefault()
    const clean = text.trim()
    if (!clean) return
    actions.sendMessage(chatId, clean)
    actions.markChatRead(chatId)
    setText('')
  }

  // The emoji button inserts a plain-text face, never an image or a glyph.
  const insertEmoticon = () => {
    setText((prev) => {
      const needsSpace = prev.length > 0 && !/\s$/.test(prev)
      return `${prev}${needsSpace ? ' ' : ''}:)`
    })
    inputRef.current?.focus()
  }

  let lastDay = ''
  const messageNodes: ReactNode[] = []
  for (const message of conversation.messages) {
    const key = dayKey(new Date(message.createdAt))
    if (key !== lastDay) {
      lastDay = key
      messageNodes.push(
        <p key={`day-${key}-${message.id}`} className="self-center py-1 text-meta text-text-3">
          {dayLabel(message.createdAt)}
        </p>,
      )
    }
    const mine = message.senderId === me.id
    messageNodes.push(
      <div key={message.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
        <div
          className={cn(
            'max-w-[78%] rounded-md px-3.5 py-2 text-body-sm',
            mine ? 'bg-accent-soft text-text' : 'bg-surface-2 text-text',
          )}
        >
          <p className="whitespace-pre-wrap break-words">{message.text}</p>
          <p className={cn('mt-1 flex items-center gap-1 text-[11px] leading-4 text-text-3', mine && 'justify-end')}>
            <time dateTime={message.createdAt}>{clockTime(message.createdAt)}</time>
            {mine ? (
              message.read ? (
                <CheckCheck size={14} strokeWidth={2} aria-hidden="true" className="shrink-0 text-accent" />
              ) : (
                <Check size={14} strokeWidth={2} aria-hidden="true" className="shrink-0" />
              )
            ) : null}
            {mine ? <span className="sr-only">{message.read ? 'Read' : 'Sent'}</span> : null}
          </p>
        </div>
      </div>,
    )
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="shrink-0 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 w-full max-w-[720px] items-center gap-1 px-2">
          <IconButton label="Go back" onClick={goBack} className="text-text">
            <ArrowLeft size={24} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
          <Link to={`/u/${conversation.user.handle}`} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-sm py-1">
            <Avatar name={conversation.user.name} src={conversation.user.avatarUrl} size={32} alt="" />
            <span className="min-w-0">
              <span className="block truncate text-body-strong font-semibold text-text hover:underline">
                {conversation.user.name}
              </span>
              <span className="block truncate text-meta text-text-2">
                @{conversation.user.handle}
                {state.settings.showActivityStatus ? ' · Active recently' : ''}
              </span>
            </span>
          </Link>
          <Link
            to={`/u/${conversation.user.handle}`}
            className="shrink-0 rounded-sm px-2 py-1.5 text-meta font-medium text-accent hover:underline"
          >
            View profile
          </Link>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-2 px-4 py-4">
          <p className="pb-2 text-center text-meta text-text-3">Messages are kept on this device.</p>
          {messageNodes}
          <div ref={bottomRef} />
        </div>
      </div>

      <form
        onSubmit={send}
        className="shrink-0 border-t border-line bg-bg pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2.5 md:pb-3"
      >
        <div className="mx-auto flex w-full max-w-[720px] items-center gap-1.5 px-4">
          <IconButton type="button" label="Insert emoji" onClick={insertEmoticon} className="text-text-2">
            <Smile size={22} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
          <input
            ref={inputRef}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={`Message ${conversation.user.name}`}
            aria-label={`Message ${conversation.user.name}`}
            maxLength={1000}
            className="h-11 min-w-0 flex-1 rounded-full border border-line bg-surface-2 px-4 text-body text-text transition-colors duration-[120ms] ease-out placeholder:text-text-3 hover:border-line-strong focus:border-accent focus:bg-surface"
          />
          <IconButton type="submit" label="Send message" variant="primary" disabled={!text.trim()}>
            <Send size={18} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
        </div>
      </form>
    </div>
  )
}
