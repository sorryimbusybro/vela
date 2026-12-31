import { useCallback } from 'react'
import { useToast } from '../components/ui/Toast'
import { tapHaptic } from '../lib/haptics'
import { actions } from '../store/appStore'

/**
 * Follow with the quiet confirmation: the button flips to Followed with a check, a small toast
 * says "You will see more from @handle", and Undo puts it back.
 */
export function useFollowAction() {
  const toast = useToast()
  return useCallback(
    (user: { id: string; name: string; handle?: string }) => {
      const next = actions.toggleFollow(user.id)
      if (next) {
        const label = user.handle ? `@${user.handle}` : user.name
        toast.show(`You will see more from ${label}`, {
          tone: 'success',
          action: {
            label: 'Undo',
            onClick: () => {
              actions.toggleFollow(user.id)
            },
          },
        })
        tapHaptic()
      }
      return next
    },
    [toast],
  )
}
