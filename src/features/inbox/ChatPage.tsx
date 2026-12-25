import { ArrowLeft, Copy, Forward, MessageCircle, Phone, Reply, Search, Trash2, Video } from 'lucide-react'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconButton } from '../../components/ui/IconButton'
import { Input } from '../../components/ui/Input'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { repository } from '../../data/repository'
import { usePageTitle } from '../../hooks/usePageTitle'
import { simulateRequest } from '../../lib/async'
import { cn } from '../../lib/cn'
import { absoluteUrl, contentPath, copyText } from '../../lib/links'
import { dayKey } from '../../lib/time'
import { actions, useAppState } from '../../store/appStore'
import {
  getContentById,
  getConversation,
  getSessionUser,
  getUser,
  type ConversationMessage,
} from '../../store/selectors'
import type { User } from '../../types/models'
import { PresenceDot } from './PresenceDot'
import { ChatComposer, type OutgoingChatMessage } from './chat/ChatComposer'
import { MessageBubble, type PendingState } from './chat/MessageBubble'
import { dayLabel, findChatGif, messagePreview, REACTION_EMOJIS } from './chat/chatUtils'

const GROUP_GAP_MS = 5 * 60 * 1000
const MENU_ROW =
  'flex items-center gap-3 rounded-[14px] px-3 py-3 text-left text-body text-text transition-colors duration-100 hover:bg-surface-2'

interface PendingItem {
  tempId: string
  payload: OutgoingChatMessage
  replyToId: string | null
  createdAt: string
  status: PendingState
}

function toDisplayMessage(item: PendingItem, senderId: string): ConversationMessage {
  return {
    id: item.tempId,
    senderId,
    text: item.payload.text,
    createdAt: item.createdAt,
    read: false,
    replyToId: item.replyToId,
    kind: item.payload.kind,
    contentId: item.payload.contentId ?? null,
    mediaUrl: item.payload.mediaUrl ?? null,
    posterUrl: item.payload.posterUrl ?? null,
    durationSec: item.payload.durationSec ?? null,
    reactionMine: null,
    reactionTheirs: null,
  }
}

function nearInTime(a: ConversationMessage | undefined, b: ConversationMessage | undefined): boolean {
  if (!a || !b) return false
  return Math.abs(new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) <= GROUP_GAP_MS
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

function ChatHeaderSub({ other, typing, online, activity }: { other: User; typing: boolean; online: boolean; activity: boolean }) {
  if (typing) return <span className="font-medium text-accent">typing…</span>
  if (online) return <>Active now</>
  if (!activity) return <>@{other.handle}</>
  return (
    <>
      @{other.handle} <span className="text-text-3">·</span> Active recently
    </>
  )
}

function isCopyable(message: ConversationMessage): boolean {
  const kind = message.kind ?? 'text'
  return kind === 'text' || kind === 'sticker' || kind === 'content' || kind === 'gif'
}

/**
 * Instagram style chat: burgundy bubbles on the right, grey bubbles on the left, grouped rows,
 * double tap to like, long press for React, Reply, Copy, Forward and Delete, typing indicator,
 * date separators, the New messages divider, rich shared cards, stickers, GIFs, photos and voice notes.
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
  const [replyTarget, setReplyTarget] = useState<ConversationMessage | null>(null)
  const [focusKey, setFocusKey] = useState(0)
  const [menuId, setMenuId] = useState<string | null>(null)
  const [forwardId, setForwardId] = useState<string | null>(null)
  const [forwardQuery, setForwardQuery] = useState('')
  const [callKind, setCallKind] = useState<'voice' | 'video' | null>(null)
  const [pending, setPending] = useState<PendingItem[]>([])
  const [typing, setTyping] = useState(false)
  const typingTimer = useRef<number | null>(null)
  const threadRef = useRef<HTMLDivElement>(null)
  const mountedChat = useRef<string | null>(null)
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

  // Reset per-chat state when the route switches to another person.
  useEffect(() => {
    const current = unreadRef.current
    setUnreadBoundary(current && current.chatId === chatId && current.id ? { chatId, id: current.id } : null)
    setReplyTarget(null)
    setMenuId(null)
    setForwardId(null)
    setForwardQuery('')
    setCallKind(null)
    setPending([])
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
    const timer = window.setTimeout(() => setFocusKey((value) => value + 1), 80)
    return () => window.clearTimeout(timer)
  }, [compose, chatId])

  // Read receipts: a sent message gets its double tick shortly after it lands.
  useEffect(() => {
    if (!chatId || !hasUnreadOwn) return
    const timer = window.setTimeout(() => actions.markMyChatMessagesRead(chatId), 700)
    return () => window.clearTimeout(timer)
  }, [chatId, hasUnreadOwn, messageCount])

  useEffect(
    () => () => {
      if (typingTimer.current) window.clearTimeout(typingTimer.current)
    },
    [],
  )

  const scrollToNewest = useCallback((smooth: boolean) => {
    const thread = threadRef.current
    if (!thread) return
    thread.scrollTo({ top: thread.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
  }, [])

  // Jump to the newest message when a chat opens, then glide down as new messages arrive.
  useEffect(() => {
    const first = mountedChat.current !== chatId
    mountedChat.current = chatId
    const frame = window.requestAnimationFrame(() => scrollToNewest(!first))
    return () => window.cancelAnimationFrame(frame)
  }, [chatId, messageCount, pending.length, typing, scrollToNewest])

  const displayMessages = useMemo<ConversationMessage[]>(() => {
    if (!conversation) return []
    return [...conversation.messages, ...pending.map((item) => toDisplayMessage(item, me.id))]
  }, [conversation, pending, me.id])

  const pendingById = useMemo(() => new Map(pending.map((item) => [item.tempId, item])), [pending])

  const byId = useMemo(() => new Map(displayMessages.map((message) => [message.id, message])), [displayMessages])

  const forwardPeople = useMemo(() => {
    const clean = forwardQuery.trim().toLowerCase()
    return repository
      .getUsers()
      .filter((user) => user.id !== me.id)
      .map((user) => getUser(state, user.id) ?? user)
      .filter((user) => !clean || user.name.toLowerCase().includes(clean) || user.handle.toLowerCase().includes(clean))
  }, [state, me.id, forwardQuery])

  const startTyping = () => {
    setTyping(true)
    if (typingTimer.current) window.clearTimeout(typingTimer.current)
    typingTimer.current = window.setTimeout(() => setTyping(false), 1600)
  }

  const deliver = async (item: PendingItem) => {
    try {
      await simulateRequest(260)
      const id = actions.sendChat({
        userId: chatId,
        text: item.payload.text,
        kind: item.payload.kind,
        contentId: item.payload.contentId ?? null,
        mediaUrl: item.payload.mediaUrl ?? null,
        posterUrl: item.payload.posterUrl ?? null,
        durationSec: item.payload.durationSec ?? null,
        replyToId: item.replyToId,
      })
      if (!id) throw new Error('send-failed')
      actions.markChatRead(chatId)
      setPending((current) => current.filter((entry) => entry.tempId !== item.tempId))
    } catch {
      setPending((current) =>
        current.map((entry) => (entry.tempId === item.tempId ? { ...entry, status: 'failed' } : entry)),
      )
    }
  }

  const sendPayload = (payload: OutgoingChatMessage) => {
    const tempId = `pending_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    const item: PendingItem = {
      tempId,
      payload,
      replyToId: replyTarget?.id ?? null,
      createdAt: new Date().toISOString(),
      status: 'sending',
    }
    setPending((current) => [...current, item])
    setReplyTarget(null)
    if (payload.kind === 'text') startTyping()
    void deliver(item)
  }

  const retryPending = (id: string) => {
    const item = pendingById.get(id)
    if (!item) return
    const next: PendingItem = { ...item, status: 'sending' }
    setPending((current) => current.map((entry) => (entry.tempId === id ? next : entry)))
    void deliver(next)
  }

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

  const other = conversation.user
  const showPresence = state.settings.showActivityStatus
  const online = conversation.online && showPresence

  const menuMessage = menuId ? byId.get(menuId) ?? null : null
  const forwardMessage = forwardId ? byId.get(forwardId) ?? null : null
  const replyPreview = replyTarget
    ? {
        name: replyTarget.senderId === me.id ? 'yourself' : other.name,
        preview: messagePreview(replyTarget),
      }
    : null
  const boundary = unreadBoundary && unreadBoundary.chatId === chatId ? unreadBoundary.id : null

  const startReply = (message: ConversationMessage) => {
    if (pendingById.has(message.id)) return
    setMenuId(null)
    setForwardId(null)
    setReplyTarget(message)
    setFocusKey((value) => value + 1)
  }

  const openMenu = (message: ConversationMessage) => {
    if (pendingById.has(message.id)) return
    setMenuId(message.id)
  }

  const likeMessage = (message: ConversationMessage) => {
    if ((message.reactionMine ?? null) === '❤️') return
    actions.toggleChatReaction(message.id, '❤️')
  }

  const reactTo = (message: ConversationMessage, emoji: string) => {
    setMenuId(null)
    actions.toggleChatReaction(message.id, emoji)
  }

  const copyMessage = async (message: ConversationMessage) => {
    setMenuId(null)
    let value = message.text
    const kind = message.kind ?? 'text'
    if (kind === 'content') {
      const item = message.contentId ? getContentById(state, message.contentId) : undefined
      if (item) value = absoluteUrl(contentPath(item))
    } else if (kind === 'gif') {
      const gif = findChatGif(message.text)
      if (gif) {
        value = gif.src.startsWith('http')
          ? gif.src
          : `${window.location.origin}${gif.src.startsWith('/') ? '' : '/'}${gif.src}`
      }
    }
    const ok = await copyText(value)
    toast.show(ok ? 'Copied' : 'Could not copy', ok ? { tone: 'success' } : { tone: 'error' })
  }

  const deleteMessage = (message: ConversationMessage) => {
    setMenuId(null)
    actions.deleteChatMessage(message.id)
    if (replyTarget?.id === message.id) setReplyTarget(null)
    toast.show('Message deleted')
  }

  const forwardTo = (person: User) => {
    if (!forwardMessage) return
    const id = actions.sendChat({
      userId: person.id,
      text: forwardMessage.text,
      kind: forwardMessage.kind ?? 'text',
      contentId: forwardMessage.contentId,
      mediaUrl: forwardMessage.mediaUrl,
      posterUrl: forwardMessage.posterUrl,
      durationSec: forwardMessage.durationSec,
    })
    if (!id) {
      toast.show('Could not forward this message', { tone: 'error' })
      return
    }
    setForwardId(null)
    setForwardQuery('')
    toast.show(`Forwarded to ${person.name}`, { tone: 'success' })
  }

  const firstName = other.name.split(' ')[0]
  const showEmpty = displayMessages.length === 0 && !typing

  const messageNodes: ReactNode[] = displayMessages.map((message, index) => {
    const prev = displayMessages[index - 1]
    const next = displayMessages[index + 1]
    const mine = message.senderId === me.id
    const messageDay = dayKey(new Date(message.createdAt))
    const startsDay = !prev || dayKey(new Date(prev.createdAt)) !== messageDay
    const isBoundary = boundary === message.id
    const samePrev = !startsDay && !isBoundary && !!prev && prev.senderId === message.senderId && nearInTime(prev, message)
    const sameNext =
      !!next &&
      next.senderId === message.senderId &&
      nearInTime(message, next) &&
      dayKey(new Date(next.createdAt)) === messageDay &&
      boundary !== next.id
    const quoted = message.replyToId ? byId.get(message.replyToId) ?? null : null
    const quotedName = quoted ? (quoted.senderId === me.id ? 'You' : other.name) : ''
    return (
      <Fragment key={message.id}>
        {isBoundary ? (
          <div className="mt-3 flex items-center gap-2 py-1" role="separator" aria-label="New messages">
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
            <button
              type="button"
              onClick={() => {
                actions.markChatRead(chatId)
                setUnreadBoundary(null)
                toast.show('Marked as read', { tone: 'success' })
              }}
              className="shrink-0 rounded-full px-2 py-1 text-meta font-medium text-accent transition-colors duration-100 hover:bg-surface-2"
            >
              New messages · Mark as read
            </button>
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
          </div>
        ) : null}
        {startsDay ? (
          <div className="mt-3 flex justify-center">
            <span className="rounded-full bg-surface-2 px-3 py-1 text-[11px] font-medium leading-4 text-text-2">
              {dayLabel(message.createdAt)}
            </span>
          </div>
        ) : null}
        <div className={samePrev ? 'mt-0.5' : 'mt-3'}>
          <MessageBubble
            message={message}
            mine={mine}
            other={other}
            quoted={quoted}
            quotedName={quotedName}
            showMeta={!sameNext}
            showAvatar={!mine && !sameNext}
            pending={pendingById.get(message.id)?.status}
            onReply={startReply}
            onMenu={openMenu}
            onDoubleLike={likeMessage}
            onRetry={(target) => retryPending(target.id)}
          />
        </div>
      </Fragment>
    )
  })

  return (
    <div className="flex h-dvh flex-col">
      <header className="shrink-0 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 w-full max-w-[720px] items-center gap-0.5 px-1 md:gap-1 md:px-3">
          <IconButton label="Go back" onClick={goBack} className="size-10 text-text">
            <ArrowLeft size={24} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
          <Link to={`/u/${other.handle}`} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[14px] py-1 pl-0.5 pr-1">
            <span className="relative shrink-0">
              <Avatar name={other.name} src={other.avatarUrl} size={32} alt="" />
              <PresenceDot online={online && !typing} size="sm" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2">
                <span className="min-w-0 truncate text-body-sm font-semibold leading-5 text-text">{other.name}</span>
                <span className="ml-auto shrink-0 text-[12px] font-medium leading-4 text-accent">View profile</span>
              </span>
              <span className="block truncate text-[12px] leading-4 text-text-2" aria-live="polite">
                <ChatHeaderSub other={other} typing={typing} online={online} activity={showPresence} />
              </span>
            </span>
          </Link>
          <IconButton label={`Call ${other.name}`} size="sm" aria-haspopup="dialog" onClick={() => setCallKind('voice')} className="text-text">
            <Phone size={20} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
          <IconButton label={`Video call ${other.name}`} size="sm" aria-haspopup="dialog" onClick={() => setCallKind('video')} className="text-text">
            <Video size={21} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
        </div>
      </header>

      <div ref={threadRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto flex w-full max-w-[720px] flex-col px-3 pb-5 pt-1 md:px-4">
          {showEmpty ? (
            <div className="flex flex-col items-center px-4 py-10 text-center">
              <Avatar name={other.name} src={other.avatarUrl} size={96} alt="" />
              <p className="mt-3 text-title-3 text-text">{other.name}</p>
              <p className="text-meta text-text-2">@{other.handle}</p>
              <p className="mt-4 max-w-[260px] text-body-sm text-text-2">
                No messages yet. Say hi to {firstName}.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {['👋 Hey', 'Hi! How are you?', 'Coffee this week?'].map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => sendPayload({ kind: 'text', text: idea })}
                    className="rounded-full border border-line bg-surface-2 px-3.5 py-2 text-body-sm text-text transition-colors duration-100 hover:bg-surface-3 active:scale-[0.97]"
                  >
                    {idea}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="pb-1 pt-2 text-center text-[11px] leading-4 text-text-3">
              Messages stay on this device. Double tap a message to like it, hold it for more.
            </p>
          )}

          {messageNodes}

          {typing ? (
            <div className="mt-3 flex items-end gap-2">
              <span className="w-7 shrink-0">
                <Avatar name={other.name} src={other.avatarUrl} size={28} alt="" />
              </span>
              <div
                role="status"
                aria-label={`${other.name} is typing`}
                className="flex items-center gap-1 rounded-[22px] rounded-bl-[6px] bg-surface-2 px-3.5 py-3"
              >
                <span className="typing-dot size-1.5 rounded-full bg-text-3" aria-hidden="true" />
                <span className="typing-dot size-1.5 rounded-full bg-text-3" aria-hidden="true" />
                <span className="typing-dot size-1.5 rounded-full bg-text-3" aria-hidden="true" />
                <span className="sr-only">typing…</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <ChatComposer
        name={other.name}
        replyTo={replyPreview}
        onCancelReply={() => setReplyTarget(null)}
        onSend={sendPayload}
        onError={(message) => toast.show(message, { tone: 'error' })}
        focusKey={focusKey}
      />

      <Sheet
        open={!!menuMessage}
        onClose={() => setMenuId(null)}
        title="Message"
        description={menuMessage ? messagePreview(menuMessage) : undefined}
      >
        {menuMessage ? (
          <div className="flex flex-col gap-1 pb-1">
            <div className="flex items-center justify-between gap-0.5 pb-2" role="group" aria-label="React to this message">
              {REACTION_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`React with ${emoji}`}
                  aria-pressed={menuMessage.reactionMine === emoji}
                  onClick={() => reactTo(menuMessage, emoji)}
                  className={cn(
                    'grid size-10 place-items-center rounded-full text-[24px] leading-none transition-[background-color,transform] duration-100 hover:bg-surface-2 active:scale-90',
                    menuMessage.reactionMine === emoji && 'bg-accent-soft ring-1 ring-accent/40',
                  )}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <div role="menu" aria-label="Message actions" className="flex flex-col">
              <button type="button" role="menuitem" onClick={() => startReply(menuMessage)} className={MENU_ROW}>
                <Reply size={18} strokeWidth={1.75} aria-hidden="true" />
                Reply
              </button>
              {isCopyable(menuMessage) ? (
                <button type="button" role="menuitem" onClick={() => void copyMessage(menuMessage)} className={MENU_ROW}>
                  <Copy size={18} strokeWidth={1.75} aria-hidden="true" />
                  Copy
                </button>
              ) : null}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuId(null)
                  setForwardId(menuMessage.id)
                  setForwardQuery('')
                }}
                className={MENU_ROW}
              >
                <Forward size={18} strokeWidth={1.75} aria-hidden="true" />
                Forward
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => deleteMessage(menuMessage)}
                className={cn(MENU_ROW, 'text-danger')}
              >
                <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
                Delete
              </button>
            </div>
          </div>
        ) : null}
      </Sheet>

      <Sheet
        open={!!forwardMessage}
        onClose={() => {
          setForwardId(null)
          setForwardQuery('')
        }}
        title="Forward to"
        description={forwardMessage ? messagePreview(forwardMessage) : undefined}
      >
        {forwardMessage ? (
          <div className="flex flex-col gap-3 pt-1">
            <Input
              icon={Search}
              value={forwardQuery}
              onChange={(event) => setForwardQuery(event.target.value)}
              placeholder="Search people"
              aria-label="Search people to forward to"
              autoComplete="off"
            />
            {forwardPeople.length === 0 ? (
              <p className="py-6 text-center text-body-sm text-text-2">No people match that name.</p>
            ) : (
              <ul className="-mx-2 flex max-h-[46dvh] flex-col overflow-y-auto">
                {forwardPeople.map((person) => (
                  <li key={person.id}>
                    <button
                      type="button"
                      onClick={() => forwardTo(person)}
                      className="flex w-full items-center gap-3 rounded-[14px] px-2 py-2.5 text-left transition-colors duration-100 hover:bg-surface-2"
                    >
                      <Avatar name={person.name} src={person.avatarUrl} size={40} alt="" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body-sm font-medium text-text">{person.name}</span>
                        <span className="block truncate text-meta text-text-2">@{person.handle}</span>
                      </span>
                      <Forward size={17} strokeWidth={1.75} className="shrink-0 text-text-2" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </Sheet>

      <Sheet
        open={!!callKind}
        onClose={() => setCallKind(null)}
        title={callKind === 'video' ? 'Video calls are coming' : 'Voice calls are coming'}
        description={other.name}
      >
        <div className="flex flex-col items-center gap-3 px-2 pb-2 pt-2 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent" aria-hidden="true">
            {callKind === 'video' ? <Video size={26} strokeWidth={1.75} /> : <Phone size={24} strokeWidth={1.75} />}
          </span>
          <p className="max-w-[300px] text-body-sm text-text-2">
            Calls are not in Vela yet. For now, send a message, a voice note, a photo or a clip.
          </p>
          <Button type="button" onClick={() => setCallKind(null)} className="mt-1 w-full">
            Got it
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
