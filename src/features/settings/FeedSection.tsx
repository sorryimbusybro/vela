import { Plus, RotateCcw, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { useToast } from '../../components/ui/Toast'
import { TOPIC_OPTIONS } from '../../config'
import { cn } from '../../lib/cn'
import { actions, useAppState } from '../../store/appStore'
import type { FeedMode } from '../../types/models'
import { SegmentedRow, SettingsCard } from './controls'

const FEED_OPTIONS: Array<{ value: FeedMode; label: string }> = [
  { value: 'foryou', label: 'For You' },
  { value: 'following', label: 'Following' },
]

const MAX_WORDS = 30
const MAX_WORD_LENGTH = 24

/** Clean a typed hidden word. Empty string means "not usable". */
function cleanWord(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, MAX_WORD_LENGTH)
}

/** Feed controls: For You / Following default, muted topics, hidden words and restart. */
export function FeedSection() {
  const { settings, notInterested, lessTopics } = useAppState()
  const toast = useToast()
  const [word, setWord] = useState('')
  const words = settings.hiddenWords

  const toggleTopic = (topic: string) => {
    const muted = settings.mutedTopics.includes(topic)
    actions.updateSettings({
      mutedTopics: muted ? settings.mutedTopics.filter((entry) => entry !== topic) : [...settings.mutedTopics, topic],
    })
    toast.show(muted ? `${topic} will show up again` : `${topic} is muted in your feeds`)
  }

  const addWord = (event: FormEvent) => {
    event.preventDefault()
    const clean = cleanWord(word)
    if (!clean) return
    if (words.includes(clean)) {
      toast.show('That word is already hidden', { tone: 'error' })
      return
    }
    if (words.length >= MAX_WORDS) {
      toast.show(`You can hide up to ${MAX_WORDS} words`, { tone: 'error' })
      return
    }
    actions.updateSettings({ hiddenWords: [...words, clean] })
    setWord('')
    toast.show(`"${clean}" is hidden from your feeds`, { tone: 'success' })
  }

  const removeWord = (clean: string) => {
    actions.updateSettings({ hiddenWords: words.filter((entry) => entry !== clean) })
    toast.show(`"${clean}" is visible again`)
  }

  return (
    <div className="flex flex-col gap-3">
      <SettingsCard>
        <SegmentedRow<FeedMode>
          name="feedMode"
          label="Home opens on"
          description="For You is ranked from your likes, saves, watch time and feedback. Following is people you follow, newest first. Home remembers this choice."
          value={settings.feedMode}
          options={FEED_OPTIONS}
          onChange={(next) => actions.updateSettings({ feedMode: next })}
        />
        <div className="flex flex-col gap-3 px-4 py-3.5">
          <div>
            <p className="text-body text-text">Topics you see less of</p>
            <p className="mt-0.5 text-meta text-text-2">
              Muted topics are left out of For You, Following, Posts and Videos. Tap again to bring a topic back.
            </p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Topics you see less of">
            {TOPIC_OPTIONS.map((topic) => {
              const muted = settings.mutedTopics.includes(topic)
              return (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={muted}
                  onClick={() => toggleTopic(topic)}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-body-sm font-medium transition-colors duration-[120ms] ease-out',
                    muted
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line bg-surface-2 text-text hover:bg-surface-3',
                  )}
                >
                  {muted ? <X size={14} strokeWidth={2} aria-hidden="true" /> : null}
                  {topic}
                  {muted ? <span className="sr-only">muted. Tap to show again</span> : null}
                </button>
              )
            })}
          </div>
          <p className="text-meta text-text-2" aria-live="polite">
            {settings.mutedTopics.length === 0
              ? 'No topics muted.'
              : `${settings.mutedTopics.length} ${settings.mutedTopics.length === 1 ? 'topic is' : 'topics are'} muted: ${settings.mutedTopics.join(', ')}.`}
          </p>
        </div>
        <div className="flex flex-col gap-3 px-4 py-3.5">
          <div>
            <p className="text-body text-text">Hidden words</p>
            <p className="mt-0.5 text-meta text-text-2">
              A post, Short or video is hidden when the word is in its caption, title, tags or topic. Up to {MAX_WORDS} words.{' '}
              {settings.hiddenWords.length > 0 ? `${settings.hiddenWords.length} of ${MAX_WORDS} used.` : ''}
            </p>
          </div>
          <form onSubmit={addWord} className="flex items-center gap-2">
            <input
              type="text"
              value={word}
              onChange={(event) => setWord(event.target.value)}
              maxLength={MAX_WORD_LENGTH}
              placeholder="For example: spoilers"
              aria-label="Add a hidden word"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="h-10 min-w-0 flex-1 rounded-sm border border-line bg-surface-2 px-3 text-body-sm text-text placeholder:text-text-3"
            />
            <Button type="submit" variant="secondary" size="sm" disabled={!cleanWord(word)}>
              <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
              Add word
            </Button>
          </form>
          {words.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label="Hidden words">
              {words.map((entry) => (
                <li key={entry}>
                  <button
                    type="button"
                    onClick={() => removeWord(entry)}
                    aria-label={`Remove hidden word ${entry}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 text-body-sm font-medium text-text transition-colors duration-[120ms] ease-out hover:bg-surface-3"
                  >
                    {entry}
                    <X size={14} strokeWidth={2} aria-hidden="true" className="text-text-2" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-meta text-text-2">No hidden words yet.</p>
          )}
        </div>
      </SettingsCard>

      <SettingsCard>
        <div className="flex flex-col gap-3 px-4 py-3.5">
          <div>
            <p className="text-body text-text">Restart my recommendations</p>
            <p className="mt-0.5 text-meta text-text-2">
              Clears your Not interested choices, Show fewer topics and recently seen marks, then reshuffles For You. Likes, saves,
              comments, follows and watch history stay.
            </p>
            <p className="mt-1 text-meta text-text-2">
              {notInterested.length === 0 && lessTopics.length === 0
                ? 'Nothing is tuning For You right now.'
                : `${notInterested.length} hidden ${notInterested.length === 1 ? 'item' : 'items'} and ${lessTopics.length} ${lessTopics.length === 1 ? 'topic' : 'topics'} are tuning For You.`}
            </p>
          </div>
          <div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                actions.restartRecommendations()
                toast.show('Recommendations restarted', { tone: 'success' })
              }}
            >
              <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
              Restart my recommendations
            </Button>
          </div>
        </div>
      </SettingsCard>
    </div>
  )
}
