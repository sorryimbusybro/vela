import { Check } from 'lucide-react'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'

export function CatchUpEmpty() {
  return (
    <EmptyState
      icon={Check}
      title="You are all caught up"
      help="New uploads from channels you follow will collect here."
      action={<ButtonLink to="/">Go to Home</ButtonLink>}
    />
  )
}
