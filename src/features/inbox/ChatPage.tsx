import { ArrowLeft, Check, CheckCheck, Copy, MessageCircle, Reply, Send, Smile, Trash2, X } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconButton } from '../../components/ui/IconButton'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isTouchKeyboard } from '../../lib/async'
import { cn } from '../../lib/cn'
import { copyText } from '../../lib/links'
import { dayKey, shiftDay } from '../../lib/time'
import { actions, useAppState } from '../../store/appStore'
import { getConversation, getSessionUser, type ConversationMessage } from '../../store/selectors'
import type { User } from '../../types/models'

const CHAT_MAX = 1000
const SWIPE_TRIGGER = 48
const SWIPE_MAX = 72
const EMOJIS = ['😀', '😂', '🥹', '❤️', '🔥', '👏', '✨', '😊', '😭', '🙌', '👍', '☕']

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

/** First unread incoming message: Nth incoming message from the end, where N is the stored unread count. */
function findUnreadBoundary(messages: ConversationMessage[], meId: string, unread: number): string | null {
  if (unread <= 0) return null
  let seen = 0
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]
    if (message.senderId === meId) continue
    seen += 1
    if (seen === unread) return message.id
  }
  return null
}

function MessageBubble({
  message,
  mine,
  quoted,
  quotedName,
  other,
  onReply,
  onMenu,
}: {
  message: ConversationMessage
  mine: boolean
  quoted: ConversationMessage | null
  quotedName: string
  other: User
  onReply: (message: ConversationMessage) => void
  onMenu: (message: ConversationMessage) => void
}) {
  const [swipeX, setSwipeX] = useState(0)
  const swipe = useRef<{ id: number; x: number; y: number; active: boolean } | null>(null)
  const pressTimer = useRef<number | null>(null)
  const pressStart = useRef<{ x: number; y: number } | null>(null)
  const movedRef = useRef(false)

  const clearPress = () => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current)
    pressTimer.current = null
    pressStart.current = null
  }

  useEffect(() => clearPress, [])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') return
    movedRef.current = false
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false }
    pressStart.current = { x: event.clientX, y: event.clientY }
    if (pressTimer.current) window.clearTimeout(pressTimer.current)
    pressTimer.current = window.setTimeout(() => {
      pressTimer.current = null
      if (!movedRef.current) onMenu(message)
    }, 520)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = swipe.current
    if (!state || state.id !== event.pointerId) return
    const dx = event.clientX - state.x
    const dy = event.clientY - state.y
    if (!state.active) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      if (Math.abs(dy) > Math.abs(dx) || dx < 0) {
        // Vertical scroll or left drag: cancel the press and let the page scroll.
        movedRef.current = true
        clearPress()
        swipe.current = null
        return
      }
      state.active = true
      movedRef.current = true
      clearPress()
    }
    setSwipeX(Math.min(SWIPE_MAX, Math.max(0, dx)))
  }

  const endSwipe = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = swipe.current
    if (!state || state.id !== event.pointerId) return
    swipe.current = null
    const dx = event.clientX - state.x
    setSwipeX(0)
    if (state.active && dx >= SWIPE_TRIGGER) onReply(message)
    clearPress()
  }

  return (
    <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div className="relative max-w-[78%]">
        {swipeX > 16 ? (
          <Reply
            size={16}
            strokeWidth={2}
            aria-hidden="true"
            className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 text-text-3"
            style={{ opacity: Math.min(1, swipeX / SWIPE_TRIGGER) }}
          />
        ) : null}
        <div
          role="article"
          aria-label={`${mine ? 'You' : other.name}: ${message.text}`}
          data-message-id={message.id}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endSwipe}
          onPointerCancel={() => {
            swipe.current = null
            setSwipeX(0)
            clearPress()
          }}
          onContextMenu={(event) => {
            event.preventDefault()
            onMenu(message)
          }}
          style={{ transform: swipeX > 0 ? `translateX(${swipeX}px)` : undefined }}
          className={cn(
            'rounded-md px-3.5 py-2 text-body-sm',
            mine ? 'bg-accent-soft text-text' : 'bg-surface-2 text-text',
            swipeX === 0 && 'transition-transform duration-150 ease-out',
          )}
        >
          {quoted ? (
            <div className="mb-1.5 rounded-sm border-l-2 border-accent/70 bg-surface/60 py-1 pl-2 pr-2">
              <p className="text-meta font-semibold text-text-2">{quotedName}</p>
              <p className="line-clamp-2 text-meta text-text-2">{quoted.text}</p>
            </div>
          ) : null}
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
            {mine ? <span className="sr-only">{message.read ? 'Read' : 'Delivered'}</span> : null}
          </p>
        </div>
      </div>
    </div>
  )
}

function ChatHeaderSub({ other, typing, online, activity }: { other: User; typing: boolean; online: boolean; activity: boolean }) {
  if (typing) return <span className="text-accent">typing…</span>
  if (online) return <>Active now</>
  return (
    <>
      @{other.handle}
      {activity ? ' · Active recently' : ''}
    </>
  )
}

/**
 * Chat built to match iMessage / Instagram DMs: day groups, single tick = Delivered, double accent
 * tick = Read, a "New messages" unread divider, typing dots, swipe right or long press for message
 * actions, a quoted reply preview above the composer, and a flat textarea composer with Enter to send.
 */
export function ChatPage() {
  const { chatId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const compose = searchParams.get('compose') === '1'
  const navigate = useNavigate()
  const state = useAppState()
  const toast = useToast()
  const conversation = getConversation(state, chatId)
  const me = getSessionUser(state)
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState<ConversationMessage | null>(null)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [menuId, setMenuId] = useState<string | null>(null)
  const [typing, setTyping] = useState(false)
  const typingTimer = useRef<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  // Unread divider is captured on first render of a chat, before opening marks it read.
  const unreadRef = useRef<{ chatId: string; id: string | null } | null>(null)
  if (unreadRef.current?.chatId !== chatId) {
    unreadRef.current = {
      chatId,
      id: conversation ? findUnreadBoundary(conversation.messages, me.id, conversation.unread) : null,
    }
  }
  const [unreadBoundary, setUnreadBoundary] = useState<{ chatId: string; id: string } | null>(() =>
    unreadRef.current?.id ? { chatId, id: unreadRef.current.id } : null,
  )
  // Reset the divider state when the route switches to another chat.
  useEffect(() => {
    const current = unreadRef.current
    setUnreadBoundary(current && current.chatId === chatId && current.id ? { chatId, id: current.id } : null)
    setReplyTo(null)
    setText('')
    setEmojiOpen(false)
    setMenuId(null)
    setTyping(false)
    if (typingTimer.current) window.clearTimeout(typingTimer.current)
  }, [chatId])

  usePageTitle(conversation ? conversation.user.name : 'Chat')

  const messageCount = conversation?.messages.length ?? 0
  const hasUnreadOwn = conversation?.messages.some((message) => message.senderId === me.id && !message.read) ?? false

  const goBack = useCallback(() => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/inbox?tab=messages')
  }, [navigate])

  // Escape closes the chat, unless a sheet is open on top of it.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent | globalThis.KeyboardEvent) => {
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

  // The camera shortcut on a message row opens the chat with the composer ready.
  useEffect(() => {
    if (!compose) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80)
    return () => window.clearTimeout(timer)
  }, [compose, chatId])

  // Read receipts: a sent message gets its double tick shortly after it lands.
  useEffect(() => {
    if (!chatId || !hasUnreadOwn) return
    const timer = window.setTimeout(() => actions.markMyChatMessagesRead(chatId), 700)
    return () => window.clearTimeout(timer)
  }, [chatId, hasUnreadOwn, messageCount])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messageCount, typing])

  useEffect(
    () => () => {
      if (typingTimer.current) window.clearTimeout(typingTimer.current)
    },
    [],
  )

  // Auto-grow the composer.
  useEffect(() => {
    const area = inputRef.current
    if (!area) return
    area.style.height = 'auto'
    area.style.height = `${Math.min(120, Math.max(40, area.scrollHeight))}px`
  }, [text])

  const messageNodes: ReactNode[] = useMemo(() => {
    if (!conversation) return []
    const byId = new Map(conversation.messages.map((message) => [message.id, message]))
    const nodes: ReactNode[] = []
    let lastDay = ''
    const boundary = unreadBoundary && unreadBoundary.chatId === chatId ? unreadBoundary.id : null
    for (const message of conversation.messages) {
      if (boundary && message.id === boundary) {
        nodes.push(
          <div key={`unread-${message.id}`} className="flex items-center gap-2 py-1" role="separator" aria-label="New messages">
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
            <button
              type="button"
              onClick={() => {
                actions.markChatRead(chatId)
                setUnreadBoundary(null)
                toast.show('Marked as read', { tone: 'success' })
              }}
              className="shrink-0 rounded-sm px-1 text-meta font-medium text-accent hover:underline"
            >
              New messages · Mark as read
            </button>
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
          </div>,
        )
      }
      const key = dayKey(new Date(message.createdAt))
      if (key !== lastDay) {
        lastDay = key
        nodes.push(
          <p key={`day-${key}-${message.id}`} className="self-center py-1 text-meta text-text-3">
            {dayLabel(message.createdAt)}
          </p>,
        )
      }
      const mine = message.senderId === me.id
      const quoted = message.replyToId ? byId.get(message.replyToId) ?? null : null
      const quotedName = quoted ? (quoted.senderId === me.id ? 'You' : conversation.user.name) : ''
      nodes.push(
        <MessageBubble
          key={message.id}
          message={message}
          mine={mine}
          quoted={quoted}
          quotedName={quotedName}
          other={conversation.user}
          onReply={startReply}
          onMenu={(target) => setMenuId(target.id)}
        />,
      )
    }
    return nodes
  }, [conversation, chatId, me.id, unreadBoundary, toast])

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

  const menuMessage = menuId ? conversation.messages.find((message) => message.id === menuId) ?? null : null
  const quotedForComposer = replyTo ? conversation.messages.find((message) => message.id === replyTo.id) ?? replyTo : null
  const replyName = replyTo ? (replyTo.senderId === me.id ? 'yourself' : conversation.user.name) : ''

  function startReply(message: ConversationMessage) {
    setMenuId(null)
    setReplyTo(message)
    setEmojiOpen(false)
    window.setTimeout(() => inputRef.current?.focus(), 30)
  }

  const send = (event?: FormEvent) => {
    event?.preventDefault()
    const clean = text.trim()
    if (!clean) return
    actions.sendMessage(chatId, clean, replyTo?.id ?? null)
    actions.markChatRead(chatId)
    setText('')
    setReplyTo(null)
    setEmojiOpen(false)
    // The other side starts typing for a moment, like a real DM app.
    setTyping(true)
    if (typingTimer.current) window.clearTimeout(typingTimer.current)
    typingTimer.current = window.setTimeout(() => setTyping(false), 1600)
    inputRef.current?.focus()
  }

  const insertEmoji = (emoji: string) => {
    const area = inputRef.current
    const start = area?.selectionStart ?? text.length
    const end = area?.selectionEnd ?? text.length
    if (text.length - (end - start) + emoji.length > CHAT_MAX) return
    const next = `${text.slice(0, start)}${emoji}${text.slice(end)}`
    setText(next)
    window.requestAnimationFrame(() => {
      if (!area) return
      area.focus()
      area.setSelectionRange(start + emoji.length, start + emoji.length)
    })
  }

  const onTextareaKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape' && (replyTo || emojiOpen)) {
      event.preventDefault()
      event.stopPropagation()
      if (replyTo) setReplyTo(null)
      else setEmojiOpen(false)
      return
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !isTouchKeyboard()) {
      event.preventDefault()
      send()
    }
  }

  const copyMessage = async (message: ConversationMessage) => {
    setMenuId(null)
    const ok = await copyText(message.text)
    toast.show(ok ? 'Message copied' : 'Could not copy the message', ok ? { tone: 'success' } : { tone: 'error' })
  }

  const deleteMessage = (message: ConversationMessage) => {
    setMenuId(null)
    actions.removeChatMessage(message.id)
    if (replyTo?.id === message.id) setReplyTo(null)
    toast.show('Message deleted')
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
              <span className="block truncate text-meta text-text-2" aria-live="polite">
                <ChatHeaderSub
                  other={conversation.user}
                  typing={typing}
                  online={conversation.online && state.settings.showActivityStatus}
                  activity={state.settings.showActivityStatus}
                />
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
          <p className="pb-2 text-center text-meta text-text-3">
            Messages are kept on this device. Swipe right or hold a message to reply.
          </p>
          {messageNodes}
          {typing ? (
            <div className="flex justify-start">
              <div
                role="status"
                aria-label={`${conversation.user.name} is typing`}
                className="flex items-center gap-1 rounded-md bg-surface-2 px-3.5 py-3"
              >
                <span className="typing-dot size-1.5 rounded-full bg-text-3" aria-hidden="true" />
                <span className="typing-dot size-1.5 rounded-full bg-text-3" aria-hidden="true" />
                <span className="typing-dot size-1.5 rounded-full bg-text-3" aria-hidden="true" />
                <span className="sr-only">typing…</span>
              </div>
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>
      </div>

      <form
        onSubmit={send}
        className="mb-[var(--install-lift,0px)] shrink-0 border-t border-line bg-bg pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2.5 md:pb-3"
      >
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-2 px-4">
          {replyTo && quotedForComposer ? (
            <div className="flex items-center gap-2 rounded-md border border-line bg-surface-2 px-3 py-2">
              <Reply size={15} strokeWidth={1.75} className="shrink-0 text-accent" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-meta font-medium text-text">Replying to {replyName}</p>
                <p className="truncate text-meta text-text-2">{quotedForComposer.text}</p>
              </div>
              <button
                type="button"
                aria-label="Cancel reply"
                onClick={() => setReplyTo(null)}
                className="grid size-7 shrink-0 place-items-center rounded-full text-text-2 transition-colors duration-[120ms] hover:bg-surface-3 hover:text-text"
              >
                <X size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {emojiOpen ? (
            <div
              className="no-scrollbar flex items-center gap-0.5 overflow-x-auto rounded-md border border-line bg-surface-2 px-1.5 py-1"
              role="group"
              aria-label="Emoji"
            >
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`Insert ${emoji}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insertEmoji(emoji)}
                  className="grid size-9 shrink-0 place-items-center rounded-sm text-[20px] leading-none transition-colors duration-[120ms] hover:bg-surface-3"
                >
                  {emoji}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex items-end gap-1.5">
            <IconButton
              type="button"
              label="Insert emoji"
              aria-expanded={emojiOpen}
              onClick={() => setEmojiOpen((value) => !value)}
              className={cn('text-text-2', emojiOpen && 'bg-surface-2 text-text')}
            >
              <Smile size={22} strokeWidth={1.75} aria-hidden="true" />
            </IconButton>
            <textarea
              ref={inputRef}
              value={text}
              rows={1}
              onChange={(event) => setText(event.target.value.slice(0, CHAT_MAX))}
              onKeyDown={onTextareaKeyDown}
              placeholder={`Message ${conversation.user.name}`}
              aria-label={`Message ${conversation.user.name}`}
              maxLength={CHAT_MAX}
              className="min-h-[40px] max-h-[120px] min-w-0 flex-1 resize-none rounded-md border border-line bg-surface-2 px-4 py-2 text-body text-text placeholder:text-text-3"
            />
            <IconButton type="submit" label="Send message" variant="primary" disabled={!text.trim()} className="size-10">
              <Send size={18} strokeWidth={1.75} aria-hidden="true" />
            </IconButton>
          </div>
        </div>
      </form>

      <Sheet
        open={!!menuMessage}
        onClose={() => setMenuId(null)}
        title="Message"
        description={menuMessage ? clockTime(menuMessage.createdAt) : undefined}
      >
        {menuMessage ? (
          <div role="menu" aria-label="Message actions" className="flex flex-col pb-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => startReply(menuMessage)}
              className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] hover:bg-surface-2"
            >
              <Reply size={18} strokeWidth={1.75} aria-hidden="true" />
              Reply
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => void copyMessage(menuMessage)}
              className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] hover:bg-surface-2"
            >
              <Copy size={18} strokeWidth={1.75} aria-hidden="true" />
              Copy text
            </button>
            {menuMessage.senderId === me.id && menuMessage.id.startsWith('dm_local') ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => deleteMessage(menuMessage)}
                className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-danger transition-colors duration-[120ms] hover:bg-surface-2"
              >
                <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
                Delete message
              </button>
            ) : null}
          </div>
        ) : null}
      </Sheet>
    </div>
  )
}
