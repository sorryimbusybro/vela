import { ArrowLeft, MessageCircle, Send } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconButton } from '../../components/ui/IconButton'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { relativeTime } from '../../lib/format'
import { actions, useAppState } from '../../store/appStore'
import { getConversation, getSessionUser } from '../../store/selectors'

/** Chat view: seed messages plus locally sent messages. The composer appends to local state. */
export function ChatPage() {
  const { chatId = '' } = useParams()
  const navigate = useNavigate()
  const state = useAppState()
  const conversation = getConversation(state, chatId)
  const me = getSessionUser(state)
  const [text, setText] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  usePageTitle(conversation ? conversation.user.name : 'Chat')

  const messageCount = conversation?.messages.length ?? 0

  useEffect(() => {
    if (chatId) actions.markChatRead(chatId)
  }, [chatId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messageCount])

  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/inbox?tab=messages')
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

  const send = (event: FormEvent) => {
    event.preventDefault()
    const clean = text.trim()
    if (!clean) return
    actions.sendMessage(chatId, clean)
    actions.markChatRead(chatId)
    setText('')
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
              <span className="block truncate text-body-strong font-semibold text-text hover:underline">{conversation.user.name}</span>
              <span className="block truncate text-meta text-text-2">@{conversation.user.handle}</span>
            </span>
          </Link>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-2 px-4 py-4">
          <p className="pb-2 text-center text-meta text-text-3">Messages are kept on this device.</p>
          {conversation.messages.map((message) => {
            const mine = message.senderId === me.id
            return (
              <div key={message.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'max-w-[78%] rounded-md px-3.5 py-2 text-body-sm',
                    mine ? 'bg-accent-fill text-on-accent' : 'bg-surface-2 text-text',
                  )}
                >
                  <p className="whitespace-pre-wrap break-words">{message.text}</p>
                  <p className={cn('mt-1 text-[11px] leading-4', mine ? 'text-on-accent/75' : 'text-text-3')}>
                    <time dateTime={message.createdAt}>{relativeTime(message.createdAt)}</time>
                  </p>
                </div>
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      <form
        onSubmit={send}
        className="shrink-0 border-t border-line bg-bg pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2.5 md:pb-3"
      >
        <div className="mx-auto flex w-full max-w-[720px] items-center gap-2 px-4">
          <input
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
