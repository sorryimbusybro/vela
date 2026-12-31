import { usePageTitle } from '../hooks/usePageTitle'
import { ButtonLink } from '../components/ui/Button'
import { SailMark } from '../components/ui/Logo'

export function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <div className="mx-auto max-w-[680px] px-4 py-16 md:px-6 xl:px-8">
      <div className="mx-auto flex max-w-[340px] flex-col items-center rounded-[10px] border border-line bg-surface px-6 py-10 text-center">
        <SailMark size={64} />
        <h1 className="mt-3 text-title-1 text-text">This page drifted away</h1>
        <p className="mt-1 text-body-sm text-text-2">The link may be old, or the address may have a typo.</p>
        <div className="mt-5">
          <ButtonLink to="/" variant="secondary">
            Go home
          </ButtonLink>
        </div>
      </div>
    </div>
  )
}
