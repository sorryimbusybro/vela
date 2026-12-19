import { useParams } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { MOODS } from '../../config'
import { MOOD_ICONS } from '../../lib/moodIcons'
import { NotFoundPage } from '../../pages/NotFoundPage'

export function MoodPage() {
  const { mood } = useParams()
  const meta = MOODS.find((item) => item.id === mood)

  if (!meta) return <NotFoundPage />

  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title={meta.label} />
      <EmptyState
        icon={MOOD_ICONS[meta.id]}
        title="This mood is quiet"
        help={`Not enough items for ${meta.label} yet. Try another mood.`}
        action={<ButtonLink to="/">For you</ButtonLink>}
      />
    </div>
  )
}
