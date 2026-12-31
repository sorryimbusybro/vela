import { Check, ChevronLeft, Image as ImageIcon, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button'
import { usePageTitle } from '../../hooks/usePageTitle'
import {
  COMMUNITY_COVERS,
  COMMUNITY_DESCRIPTION_MAX,
  COMMUNITY_NAME_MAX,
  COMMUNITY_RULE_MAX,
  COMMUNITY_RULES_MAX,
  COMMUNITY_TOPICS,
  coverUrlForFile,
  slugifyCommunity,
} from '../../lib/communities'
import { cn } from '../../lib/cn'
import { actions, getState, useAppState } from '../../store/appStore'
import type { CommunityPrivacy } from '../../types/models'

const STEP_TITLES = ['Name and topic', 'Description and rules', 'Cover and privacy'] as const
const INPUT =
  'h-11 w-full rounded-sm border border-line bg-surface-2 px-3 text-body text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
const TEXTAREA =
  'w-full resize-none rounded-sm border border-line bg-surface-2 px-3 py-2.5 text-body leading-[1.35] text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
const LABEL = 'block text-body-sm font-semibold text-text'

/** /c/new: three short steps: name and topic, description and rules, cover and privacy. */
export function CommunityNewPage() {
  usePageTitle('New community')
  const state = useAppState()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [topic, setTopic] = useState<string>(COMMUNITY_TOPICS[0])
  const [description, setDescription] = useState('')
  const [rules, setRules] = useState<string[]>([''])
  const [coverFile, setCoverFile] = useState<string | null>(null)
  const [privacy, setPrivacy] = useState<CommunityPrivacy>('public')
  const [error, setError] = useState<string | null>(null)

  const cleanName = name.trim()
  const slugPreview = useMemo(() => slugifyCommunity(cleanName || 'your-community'), [cleanName])
  const nameTaken = state.communities.some((entry) => entry.name.toLowerCase() === cleanName.toLowerCase())
  const stepOneOk = cleanName.length >= 3 && !nameTaken

  const goBack = () => {
    setError(null)
    if (step === 0) {
      navigate('/communities')
      return
    }
    setStep((current) => Math.max(0, current - 1))
  }

  const next = () => {
    setError(null)
    if (step === 0) {
      if (cleanName.length < 3) {
        setError('Add a name with at least 3 characters.')
        return
      }
      if (nameTaken) {
        setError('A community with this name already exists. Pick another name.')
        return
      }
    }
    setStep((current) => Math.min(2, current + 1))
  }

  const create = () => {
    setError(null)
    if (!stepOneOk) {
      setStep(0)
      setError(nameTaken ? 'A community with this name already exists. Pick another name.' : 'Add a name with at least 3 characters.')
      return
    }
    const id = actions.createCommunity({
      name: cleanName,
      topic,
      description: description.slice(0, COMMUNITY_DESCRIPTION_MAX),
      rules,
      coverUrl: coverUrlForFile(coverFile),
      privacy,
    })
    if (!id) {
      setError('Could not create the community. You can join up to 20 communities, and the name must be new.')
      return
    }
    const created = getState().communities.find((entry) => entry.id === id)
    navigate(`/c/${created ? created.slug : slugPreview}`)
  }

  return (
    <div className="mx-auto w-full max-w-[620px] pb-28">
      <div className="px-4 pt-3 md:px-6">
        <button type="button" onClick={goBack} className="inline-flex h-11 items-center gap-1 text-body-sm font-semibold text-text-2 transition-colors hover:text-text">
          <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
          {step === 0 ? 'Communities' : 'Back'}
        </button>

        <div className="mt-1 flex items-center gap-2">
          {STEP_TITLES.map((title, index) => (
            <span key={title} className="flex min-w-0 flex-1 items-center gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-6 shrink-0 place-items-center rounded-full border text-meta font-semibold tabular-nums',
                  index < step ? 'border-accent bg-accent-fill text-on-accent' : index === step ? 'border-accent text-accent' : 'border-line text-text-3',
                )}
              >
                {index < step ? <Check size={13} strokeWidth={2.4} /> : index + 1}
              </span>
              <span className={cn('hidden truncate text-meta sm:block', index === step ? 'font-semibold text-text' : 'text-text-2')}>{title}</span>
              {index < 2 ? <span aria-hidden="true" className={cn('h-px min-w-2 flex-1', index < step ? 'bg-accent' : 'bg-line')} /> : null}
            </span>
          ))}
        </div>
        <p role="status" className="mt-2 text-meta text-text-2">
          Step {step + 1} of 3 · {STEP_TITLES[step]}
        </p>
        <h1 className="mt-1 text-title-1 text-text md:text-display">{step === 0 ? 'Name your community' : step === 1 ? 'Describe it and set rules' : 'Pick a cover and privacy'}</h1>
      </div>

      <div className="px-4 pt-4 md:px-6">
        {step === 0 ? (
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="community-name" className={LABEL}>
                Name
              </label>
              <input
                id="community-name"
                value={name}
                onChange={(event) => setName(event.target.value.slice(0, COMMUNITY_NAME_MAX))}
                maxLength={COMMUNITY_NAME_MAX}
                placeholder="Slow Coffee Club"
                autoComplete="off"
                aria-describedby="community-name-help"
                className={cn(INPUT, 'mt-1.5')}
              />
              <div id="community-name-help" className="mt-1 flex items-center justify-between gap-2 text-meta text-text-2">
                <span className="truncate">Link: /c/{slugPreview}</span>
                <span className="shrink-0 tabular-nums">
                  {name.length}/{COMMUNITY_NAME_MAX}
                </span>
              </div>
            </div>
            <div>
              <label htmlFor="community-topic" className={LABEL}>
                Topic
              </label>
              <select id="community-topic" value={topic} onChange={(event) => setTopic(event.target.value)} className={cn(INPUT, 'mt-1.5')}>
                {COMMUNITY_TOPICS.map((entry) => (
                  <option key={entry} value={entry}>
                    {entry}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-meta text-text-2">Topic helps people find the community in Explore and Search.</p>
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="community-description" className={LABEL}>
                Description
              </label>
              <textarea
                id="community-description"
                value={description}
                onChange={(event) => setDescription(event.target.value.slice(0, COMMUNITY_DESCRIPTION_MAX))}
                maxLength={COMMUNITY_DESCRIPTION_MAX}
                rows={4}
                placeholder="What happens here, and who is it for?"
                className={cn(TEXTAREA, 'mt-1.5')}
              />
              <p className="mt-1 text-right text-meta tabular-nums text-text-2">
                {description.length}/{COMMUNITY_DESCRIPTION_MAX}
              </p>
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className={LABEL}>Rules</span>
                <span className="text-meta tabular-nums text-text-2">
                  {rules.filter((rule) => rule.trim()).length}/{COMMUNITY_RULES_MAX}
                </span>
              </div>
              <p className="mt-0.5 text-meta text-text-2">Members read these once before their first post. Moderators use them as removal reasons.</p>
              <ul className="mt-2 flex flex-col gap-2">
                {rules.map((rule, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="mt-3 w-4 shrink-0 text-right text-meta tabular-nums text-text-3">{index + 1}.</span>
                    <span className="min-w-0 flex-1">
                      <input
                        value={rule}
                        onChange={(event) =>
                          setRules((current) => current.map((entry, entryIndex) => (entryIndex === index ? event.target.value.slice(0, COMMUNITY_RULE_MAX) : entry)))
                        }
                        maxLength={COMMUNITY_RULE_MAX}
                        placeholder={index === 0 ? 'Be kind to beginners.' : 'Keep it on topic.'}
                        aria-label={`Rule ${index + 1}`}
                        className={INPUT}
                      />
                      <span className="mt-0.5 block text-right text-meta tabular-nums text-text-3">
                        {rule.length}/{COMMUNITY_RULE_MAX}
                      </span>
                    </span>
                    {rules.length > 1 ? (
                      <button
                        type="button"
                        aria-label={`Remove rule ${index + 1}`}
                        onClick={() => setRules((current) => current.filter((_, entryIndex) => entryIndex !== index))}
                        className="grid size-11 shrink-0 place-items-center rounded-sm text-text-2 transition-colors hover:bg-surface-2 hover:text-text"
                      >
                        <Trash2 size={16} strokeWidth={1.9} aria-hidden="true" />
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={rules.length >= COMMUNITY_RULES_MAX}
                onClick={() => setRules((current) => [...current, ''])}
                className="mt-2 inline-flex h-11 items-center gap-1.5 rounded-sm border border-line bg-surface px-3.5 text-body-sm font-semibold text-text transition-colors hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-40"
              >
                <Plus size={16} strokeWidth={2} aria-hidden="true" />
                Add rule
              </button>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="flex flex-col gap-4">
            <div>
              <span className={LABEL}>Cover</span>
              <p className="mt-0.5 text-meta text-text-2">Pick one of the bundled photos, or skip for a plain cover.</p>
              <div role="group" aria-label="Cover photo" className="mt-2 grid grid-cols-4 gap-2">
                <button
                  type="button"
                  aria-pressed={coverFile === null}
                  onClick={() => setCoverFile(null)}
                  className={cn(
                    'grid aspect-[4/3] place-items-center rounded-sm border text-meta',
                    coverFile === null ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface-2 text-text-2',
                  )}
                >
                  Plain
                </button>
                {COMMUNITY_COVERS.map((entry) => {
                  const selected = coverFile === entry.file
                  return (
                    <button
                      key={entry.file}
                      type="button"
                      aria-pressed={selected}
                      aria-label={`Cover: ${entry.label}`}
                      onClick={() => setCoverFile(entry.file)}
                      className={cn('relative overflow-hidden rounded-sm border-2', selected ? 'border-accent' : 'border-transparent')}
                    >
                      <img src={coverUrlForFile(entry.file) ?? ''} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
                      {selected ? (
                        <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-accent-fill text-on-accent" aria-hidden="true">
                          <Check size={12} strokeWidth={2.6} />
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            </div>
            <div>
              <span className={LABEL}>Privacy</span>
              <div role="radiogroup" aria-label="Privacy" className="mt-1.5 flex flex-col gap-2">
                {(
                  [
                    { id: 'public', title: 'Public', help: 'Anyone can find it, open it and join right away.' },
                    { id: 'request', title: 'Request to join', help: 'The Join button says Request to join. This local demo adds you right away.' },
                  ] as Array<{ id: CommunityPrivacy; title: string; help: string }>
                ).map((option) => {
                  const selected = privacy === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPrivacy(option.id)}
                      className={cn(
                        'flex min-h-11 items-start gap-3 rounded-md border p-3 text-left transition-colors duration-[120ms]',
                        selected ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:bg-surface-2',
                      )}
                    >
                      <span aria-hidden="true" className={cn('mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border', selected ? 'border-accent' : 'border-line-strong')}>
                        {selected ? <span className="size-2 rounded-full bg-accent" /> : null}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-body-sm font-semibold text-text">{option.title}</span>
                        <span className="block text-meta text-text-2">{option.help}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
            <p className="flex items-start gap-2 text-meta text-text-2">
              <ImageIcon size={14} strokeWidth={1.9} aria-hidden="true" className="mt-0.5 shrink-0" />
              You become the owner and first moderator. You can change any of this later in Settings.
            </p>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-3 text-body-sm text-danger">
            {error}
          </p>
        ) : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5 md:sticky md:bottom-0 md:mx-auto md:border-0 md:bg-transparent md:px-6 md:pb-4">
        <div className="mx-auto flex max-w-[620px] items-center gap-2 md:px-0">
          <Button type="button" variant="secondary" size="lg" onClick={goBack} className="h-11 flex-1">
            {step === 0 ? 'Cancel' : 'Back'}
          </Button>
          {step < 2 ? (
            <Button type="button" size="lg" onClick={next} className="h-11 flex-1" disabled={step === 0 && !stepOneOk}>
              Next
            </Button>
          ) : (
            <Button type="button" size="lg" onClick={create} className="h-11 flex-1" disabled={!stepOneOk}>
              Create community
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
