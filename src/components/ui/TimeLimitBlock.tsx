import { Coffee } from 'lucide-react'
import { actions } from '../../store/appStore'
import { Button, ButtonLink } from './Button'

/**
 * Calm soft block shown in place of the Shorts feed or the Watch player when the daily
 * limit is spent. No lecture text. "Watch 5 more minutes" adds a 5 minute bonus for today.
 */
export function TimeLimitBlock({ className }: { className?: string }) {
  return (
    <div
      role="region"
      aria-label="Daily limit reached"
      className={
        className ??
        'mx-auto flex w-full max-w-[340px] flex-col items-center px-4 py-10 text-center'
      }
    >
      <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-accent-soft text-accent">
        <Coffee size={28} strokeWidth={1.75} />
      </span>
      <h2 className="mt-3 text-[16px] font-semibold leading-6 text-text">You have reached your daily limit</h2>
      <p className="mt-1 max-w-[280px] text-body-sm text-text-2">
        Take a break. The limit resets at midnight, or you can add 5 more minutes now.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <Button size="sm" onClick={() => actions.grantBonusMinutes(5)}>
          Watch 5 more minutes
        </Button>
        <ButtonLink to="/" variant="secondary" size="sm">
          Take a break
        </ButtonLink>
      </div>
    </div>
  )
}
