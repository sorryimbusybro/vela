import { Skeleton, SkeletonCircle, SkeletonText } from './Skeleton'

/**
 * Fallback for a route chunk that is still loading. Same quiet skeleton as the feed:
 * a card header, an image block and two lines. No spinner.
 */
export function RouteSkeleton() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-[600px]">
      {Array.from({ length: 2 }).map((_, index) => (
        <div key={index} className="border-b border-line pb-3">
          <div className="flex items-center gap-2.5 px-4 py-3 md:px-0">
            <SkeletonCircle size={36} />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-32 rounded-sm" />
              <Skeleton className="h-3 w-24 rounded-sm" />
            </div>
          </div>
          <div className="aspect-[4/5] w-full bg-surface-2" />
          <div className="flex items-center gap-3 px-4 pt-3 md:px-0">
            <SkeletonCircle size={22} />
            <SkeletonCircle size={22} />
            <SkeletonCircle size={22} />
          </div>
          <div className="px-4 pt-3 md:px-0">
            <SkeletonText lines={2} />
          </div>
        </div>
      ))}
    </div>
  )
}
