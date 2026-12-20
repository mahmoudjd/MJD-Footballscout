import {
  PlayersTableSkeleton,
  Skeleton,
  WatchlistDetailsSkeleton,
  WatchlistsPanelSkeleton,
} from "./skeleton"
import { Panel } from "./panel"

type Layout = "players" | "list" | "form" | "summary" | "watchlists" | "message" | "squad"

interface LoadingSkeletonProps {
  label: string
  layout?: Layout
  rows?: number
}

function SquadSkeleton() {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(23rem,1fr)]">
      <Panel spacing="compact">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="my-3 h-5 w-48" />
        <div className="flex h-[clamp(28rem,105vw,35rem)] flex-col justify-around rounded-xl bg-emerald-50 p-4 lg:h-[clamp(32rem,60vh,39rem)]">
          {[3, 3, 4, 1].map((count, index) => (
            <div key={index} className="flex justify-around">
              {Array.from({ length: count }, (_, i) => (
                <Skeleton key={i} className="size-10 rounded-full bg-emerald-700/10 sm:size-12" />
              ))}
            </div>
          ))}
        </div>
        <Skeleton className="mt-4 h-3 w-full" />
      </Panel>
      <Panel className="hidden space-y-4 lg:block">
        <Skeleton className="h-6 w-12" />
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-11" />
        <PlayersTableSkeleton />
      </Panel>
    </div>
  )
}

function Placeholder({ layout, rows }: Omit<LoadingSkeletonProps, "label">) {
  switch (layout) {
    case "squad":
      return <SquadSkeleton />
    case "watchlists":
      return (
        <div className="grid gap-6 lg:grid-cols-[19rem_1fr]">
          <WatchlistsPanelSkeleton rows={3} />
          <WatchlistDetailsSkeleton />
        </div>
      )
    case "summary":
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} className="h-20 rounded-xl" />
            ))}
          </div>
          <PlayersTableSkeleton rows={rows ?? 4} />
        </div>
      )
    case "form":
      return (
        <div className="max-w-2xl space-y-5">
          {Array.from({ length: rows ?? 2 }, (_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-11 w-full rounded-lg" />
            </div>
          ))}
          <Skeleton className="h-11 w-full rounded-lg sm:max-w-52" />
        </div>
      )
    case "message":
      return (
        <div className="flex gap-3 py-3">
          <Skeleton className="size-10 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-5/6" />
          </div>
        </div>
      )
    case "list":
      return <WatchlistsPanelSkeleton rows={rows ?? 3} />
    default:
      return <PlayersTableSkeleton rows={rows} />
  }
}

export function LoadingSkeleton({ label, layout, rows }: LoadingSkeletonProps) {
  return (
    <div role="status" className="min-w-0">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">
        <Placeholder layout={layout} rows={rows} />
      </div>
    </div>
  )
}
