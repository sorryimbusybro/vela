import { Skeleton, SkeletonCircle, SkeletonText } from '../../components/ui/Skeleton'

/** Skeleton that mirrors the story tray and post card shape, so the layout does not jump. */
export function FeedSkeleton({ showStories = true }: { showStories?: boolean }) {
  return (
    <div aria-hidden="true">
      {showStories ? (
        <div className="flex gap-3 overflow-hidden border-b border-line px-4 py-3.5 md:px-0">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex w-[74px] shrink-0 flex-col items-center gap-2">
              <SkeletonCircle size={68} />
              <Skeleton className="h-3 w-12 rounded-sm" />
            </div>
          ))}
        </div>
      ) : null}
      {Array.from({ length: 2 }).map((_, index) => (
        <div key={index} className="border-b border-line pb-4">
          <div className="flex items-center gap-2.5 px-4 py-3 md:px-0">
            <SkeletonCircle size={36} />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-32 rounded-sm" />
              <Skeleton className="h-3 w-24 rounded-sm" />
            </div>
          </div>
          <div className="aspect-[4/5] w-full bg-surface-2" />
          <div className="flex items-center gap-3 px-4 pt-3 md:px-0">
            <SkeletonCircle size={28} />
            <SkeletonCircle size={28} />
            <SkeletonCircle size={28} />
          </div>
          <div className="px-4 pt-3 md:px-0">
            <SkeletonText lines={2} />
          </div>
        </div>
      ))}
    </div>
  )
}
