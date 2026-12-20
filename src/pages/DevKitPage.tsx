import {
  Bell,
  Bookmark,
  Check,
  CircleAlert,
  Flame,
  Heart,
  Info,
  Layers,
  Search,
  Snowflake,
  Sparkles,
  Upload,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Chip } from '../components/ui/Chip'
import { EmptyState } from '../components/ui/EmptyState'
import { IconButton } from '../components/ui/IconButton'
import { Input } from '../components/ui/Input'
import { Logo } from '../components/ui/Logo'
import { ProgressRing } from '../components/ui/ProgressRing'
import { Sheet } from '../components/ui/Sheet'
import { Skeleton, SkeletonCircle, SkeletonText } from '../components/ui/Skeleton'
import { Spinner } from '../components/ui/Spinner'
import { StoryRing } from '../components/ui/StoryRing'
import { Tabs } from '../components/ui/Tabs'
import { useToast } from '../components/ui/Toast'
import { useTheme } from '../hooks/useTheme'
import { actions, useAppState } from '../store/appStore'
import { isLiked, isSaved } from '../store/selectors'
import { USERS } from '../data/seed/users'

function Block({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line px-4 py-6 md:px-8">
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-title-3 text-text">{title}</h2>
        {note ? <p className="text-meta text-text-2">{note}</p> : null}
      </div>
      {children}
    </section>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 py-2">
      <span className="w-24 shrink-0 text-meta text-text-2">{label}</span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">{children}</div>
    </div>
  )
}

const SWATCHES = [
  { name: 'bg', cls: 'bg-bg border border-line' },
  { name: 'surface', cls: 'bg-surface border border-line' },
  { name: 'surface-2', cls: 'bg-surface-2' },
  { name: 'surface-3', cls: 'bg-surface-3' },
  { name: 'line', cls: 'bg-line' },
  { name: 'text', cls: 'bg-text' },
  { name: 'text-2', cls: 'bg-text-2' },
  { name: 'text-3', cls: 'bg-text-3' },
  { name: 'accent', cls: 'bg-accent' },
  { name: 'accent-soft', cls: 'bg-accent-soft border border-line' },
  { name: 'accent-fill', cls: 'bg-accent-fill' },
  { name: 'sun', cls: 'bg-sun' },
  { name: 'sea', cls: 'bg-sea' },
  { name: 'success', cls: 'bg-success' },
  { name: 'danger', cls: 'bg-danger' },
]

export function DevKitPage() {
  const { choice, resolved, setChoice } = useTheme()
  const toast = useToast()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [filter, setFilter] = useState('chill')
  const [tab, setTab] = useState('mix')
  const [notify, setNotify] = useState(true)
  const [search, setSearch] = useState('')
  const [email, setEmail] = useState('not-an-email')
  const people = USERS.slice(0, 6)
  const state = useAppState()

  return (
    <div className="min-h-dvh bg-bg text-text">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1100px] items-center gap-3 px-4 md:px-8">
          <Link to="/" aria-label="Vela home" className="rounded-md">
            <Logo size="sm" />
          </Link>
          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-micro uppercase tracking-wide text-text-2">Dev only</span>
          <span className="ml-auto hidden text-meta text-text-2 sm:inline">
            Theme: {resolved} ({choice})
          </span>
          <div className="flex items-center gap-1.5" role="group" aria-label="Theme">
            {(['light', 'dark', 'system'] as const).map((option) => (
              <Chip key={option} selected={choice === option} onClick={() => setChoice(option)}>
                {option[0].toUpperCase() + option.slice(1)}
              </Chip>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] pb-16">
        <div className="px-4 pt-6 md:px-8">
          <h1 className="text-title-1 text-text">Vela UI kit</h1>
          <p className="mt-1 max-w-[60ch] text-body-sm text-text-2">
            Every component and state on tokens only. Toggle the theme above to check dark and light. This page is
            available in development builds only.
          </p>
        </div>

        <Block title="Color tokens" note="Burgundy accent, neutral calm surfaces.">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-8">
            {SWATCHES.map((swatch) => (
              <div key={swatch.name}>
                <div className={`h-14 rounded-md ${swatch.cls}`} />
                <p className="mt-1.5 text-meta text-text-2">{swatch.name}</p>
              </div>
            ))}
          </div>
        </Block>

        <Block title="Button" note="primary, secondary, ghost, outline, danger. sm, md, lg.">
          <Row label="Variants">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="danger">Delete</Button>
          </Row>
          <Row label="Sizes">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
          </Row>
          <Row label="With icon">
            <Button icon={<Upload size={18} aria-hidden="true" />}>Upload</Button>
            <Button variant="secondary" icon={<Bookmark size={18} aria-hidden="true" />}>
              Save
            </Button>
          </Row>
          <Row label="Disabled">
            <Button disabled>Primary</Button>
            <Button variant="secondary" disabled>
              Secondary
            </Button>
            <Button variant="outline" disabled>
              Outline
            </Button>
          </Row>
          <Row label="Loading">
            <Button loading>Save</Button>
            <Button variant="secondary" loading loadingLabel="Saving">
              Save
            </Button>
            <Button size="sm" loading>
              Small
            </Button>
          </Row>
        </Block>

        <Block title="IconButton" note="44px touch area. ghost, tonal, primary.">
          <Row label="Variants">
            <IconButton label="Search">
              <Search size={24} strokeWidth={1.75} aria-hidden="true" />
            </IconButton>
            <IconButton label="Notifications" variant="tonal">
              <Bell size={24} strokeWidth={1.75} aria-hidden="true" />
            </IconButton>
            <IconButton label="Like" variant="primary">
              <Heart size={24} strokeWidth={1.75} aria-hidden="true" />
            </IconButton>
          </Row>
          <Row label="Sizes">
            <IconButton label="Small search" size="sm">
              <Search size={18} aria-hidden="true" />
            </IconButton>
            <IconButton label="Medium search">
              <Search size={22} aria-hidden="true" />
            </IconButton>
            <IconButton label="Large search" size="lg">
              <Search size={24} aria-hidden="true" />
            </IconButton>
          </Row>
          <Row label="Disabled / loading">
            <IconButton label="Disabled bell" disabled>
              <Bell size={24} aria-hidden="true" />
            </IconButton>
            <IconButton label="Loading" loading />
          </Row>
        </Block>

        <Block title="Chip" note="32px, full radius, 13px medium, 12px start padding. Every chip has an icon.">
          <Row label="With icons">
            <Chip selected icon={Sparkles}>
              For you
            </Chip>
            <Chip icon={Snowflake}>Chill</Chip>
            <Chip icon={Flame}>Hype</Chip>
            <Chip icon={Sparkles} disabled>
              Disabled
            </Chip>
          </Row>
          <Row label="No icons">
            <Chip selected>Selected</Chip>
            <Chip>Unselected</Chip>
          </Row>
        </Block>

        <Block title="Avatar and StoryRing" note="Story ring adds 10px: 3px gradient stroke and a 2px gap.">
          <Row label="Avatar">
            {([24, 32, 36, 40, 48, 64, 96] as const).map((size, index) => (
              <Avatar key={size} name={people[index % people.length].name} src={people[index % people.length].avatarUrl} size={size} />
            ))}
            <Avatar name="No Photo" size={40} />
          </Row>
          <Row label="Story ring">
            <div className="flex flex-col items-center gap-1.5">
              <StoryRing name="You" src={people[0].avatarUrl} size={64} own />
              <span className="text-micro font-medium text-text-2">Your story</span>
            </div>
            {people.slice(1, 4).map((person) => (
              <div key={person.id} className="flex flex-col items-center gap-1.5">
                <StoryRing name={person.name} src={person.avatarUrl} size={64} />
                <span className="w-16 truncate text-center text-micro font-medium text-text-2">{person.handle}</span>
              </div>
            ))}
            <div className="flex flex-col items-center gap-1.5">
              <StoryRing name={people[4].name} src={people[4].avatarUrl} size={64} seen />
              <span className="text-micro font-medium text-text-2">Seen</span>
            </div>
          </Row>
        </Block>

        <Block title="Badge">
          <Row label="Types">
            <Badge variant="count" count={3} />
            <Badge variant="count" count={140} />
            <Badge variant="dot" count={1} />
            <Badge variant="new">New</Badge>
            <Badge variant="live">Live</Badge>
            <Badge variant="neutral">12 min</Badge>
            <Badge variant="soft">Draft</Badge>
          </Row>
        </Block>

        <Block title="Input" note="default, icon, hint, error, disabled.">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Default" placeholder="Search Vela" value={search} onChange={(event) => setSearch(event.target.value)} />
            <Input label="With icon" placeholder="Search creators" icon={Search} hint="Try a handle, title or tag." />
            <Input
              label="With trailing"
              placeholder="Handle"
              defaultValue="maya.brews"
              trailing={
                <IconButton label="Clear" size="sm" onClick={() => undefined}>
                  <Check size={16} aria-hidden="true" />
                </IconButton>
              }
            />
            <Input
              label="Error"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error="Enter a valid email address."
              icon={CircleAlert}
            />
            <Input label="Disabled" placeholder="Not editable" disabled />
            <Input label="Required" placeholder="Playlist title" required />
          </div>
        </Block>

        <Block title="Tabs" note="48px row, 15px labels, 3px pill indicator centered under the label.">
          <div className="overflow-hidden rounded-lg border border-line bg-bg">
            <Tabs
              label="Kit home tabs"
              items={[
                { id: 'mix', label: 'Mix', active: tab === 'mix', onClick: () => setTab('mix') },
                { id: 'posts', label: 'Posts', active: tab === 'posts', onClick: () => setTab('posts') },
                { id: 'videos', label: 'Videos', active: tab === 'videos', onClick: () => setTab('videos') },
                { id: 'sub', label: 'Subscribed', active: tab === 'sub', onClick: () => setTab('sub') },
              ]}
            />
          </div>
          <div className="mt-4 overflow-hidden rounded-lg border border-line bg-bg px-2">
            <Tabs
              label="Kit inline tabs"
              variant="inline"
              equal={false}
              items={[
                { id: 'activity', label: 'Activity', active: tab !== 'posts', onClick: () => setTab('mix') },
                { id: 'catchup', label: 'Catch-up', active: tab === 'posts', onClick: () => setTab('posts') },
              ]}
            />
          </div>
        </Block>

        <Block title="Chips row" note="Horizontal snap scroll with a soft right fade on phone.">
          <div className="-mx-4 md:mx-0 md:rounded-lg md:border md:border-line">
            <div className="chip-row px-4 pb-2.5 md:px-3 md:pb-3">
              {[
                { id: 'chill', label: 'Chill', Icon: Snowflake },
                { id: 'hype', label: 'Hype', Icon: Flame },
                { id: 'learn', label: 'Learn', Icon: Bookmark },
                { id: 'funny', label: 'Funny', Icon: Sparkles },
                { id: 'latenight', label: 'Late night', Icon: Bell },
                { id: 'more', label: 'Something longer', Icon: Layers },
              ].map(({ id, label, Icon }) => (
                <Chip key={id} selected={filter === id} icon={Icon} onClick={() => setFilter(id)}>
                  {label}
                </Chip>
              ))}
            </div>
          </div>
        </Block>

        <Block title="EmptyState" note="64px tinted circle, 28px burgundy icon, 16px title, 14px body at 280px max.">
          <div className="rounded-lg border border-line bg-bg">
            <EmptyState
              icon={Layers}
              title="Nothing saved yet"
              help="Tap the bookmark on any post or video and it will wait for you here."
              action={
                <Button size="sm" variant="secondary">
                  Browse Home
                </Button>
              }
            />
          </div>
        </Block>

        <Block title="ProgressRing and Skeleton">
          <Row label="Ring">
            <ProgressRing value={0.25} label="Time budget used 25 percent" />
            <ProgressRing value={0.6} size={52} stroke={5} />
            <ProgressRing value={0.9} size={52} stroke={5} tone="sun" />
            <ProgressRing value={1} size={52} stroke={5} tone="sea" />
          </Row>
          <Row label="Skeleton">
            <SkeletonCircle size={40} />
            <div className="w-48">
              <SkeletonText lines={2} />
            </div>
            <Skeleton className="h-16 w-24" />
            <Spinner />
          </Row>
        </Block>

        <Block title="Sheet and Toast" note="Bottom sheet on phone, centered dialog on desktop. Toast sits above the bottom bar.">
          <Row label="Actions">
            <Button onClick={() => setSheetOpen(true)}>Open sheet</Button>
            <Button variant="secondary" onClick={() => toast.show('Saved to Watch later.')}>
              Show toast
            </Button>
            <Button variant="secondary" onClick={() => toast.show('That link is broken.', { tone: 'error' })}>
              Error toast
            </Button>
          </Row>
          <div className="mt-3 flex items-center gap-2 text-meta text-text-2">
            <Info size={16} aria-hidden="true" />
            Notify state demo:
            <Chip selected={notify} onClick={() => setNotify(!notify)}>
              {notify ? 'On' : 'Off'}
            </Chip>
          </div>
        </Block>
      </main>

        <Block title="Store persistence" note="Likes, saves and the rest live in localStorage under vela:v2. Reload the page to check.">
          <Row label="Like a post">
            <Button variant={isLiked(state, 'demo_post') ? 'primary' : 'secondary'} size="sm" onClick={() => actions.toggleLike('demo_post')}>
              {isLiked(state, 'demo_post') ? 'Liked' : 'Like'}
            </Button>
            <span className="text-meta text-text-2">likes: {state.likes.length}</span>
          </Row>
          <Row label="Save a short">
            <Button variant={isSaved(state, 'demo_short') ? 'primary' : 'secondary'} size="sm" onClick={() => actions.toggleSave('demo_short')}>
              {isSaved(state, 'demo_short') ? 'Saved' : 'Save'}
            </Button>
            <span className="text-meta text-text-2">saves: {state.saves.length}</span>
          </Row>
        </Block>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Save to playlist"
        description="Slow Mornings"
        footer={
          <div className="flex gap-2">
            <Button
              className="flex-1"
              onClick={() => {
                setSheetOpen(false)
                toast.show('Saved to Slow Mornings.')
              }}
            >
              Save
            </Button>
            <Button variant="secondary" onClick={() => setSheetOpen(false)}>
              Cancel
            </Button>
          </div>
        }
      >
        <p className="text-body-sm text-text-2">
          This is a sheet. On a phone it rises from the bottom edge with a grabber; on desktop it is a centered dialog.
          Escape and the close button dismiss it.
        </p>
      </Sheet>
    </div>
  )
}
