import React from "react"
import { cn } from "@/lib/cn"

interface SkeletonProps {
  className?: string
  tone?: "default" | "light" | "dark"
}

const toneClasses: Record<NonNullable<SkeletonProps["tone"]>, string> = {
  default: "bg-stone-200",
  light: "bg-white/20",
  dark: "bg-stone-700/35",
}

export function Skeleton({ className, tone = "default" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("rounded-md motion-safe:animate-pulse", toneClasses[tone], className)}
    />
  )
}

interface PlayersTableSkeletonProps {
  rows?: number
}

export function PlayersTableSkeleton({ rows = 6 }: PlayersTableSkeletonProps) {
  return (
    <div className="px-3 py-2">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 border-b border-stone-200 py-2.5">
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-40 max-w-full" />
            <Skeleton className="h-3 w-24 max-w-full" />
          </div>
          <Skeleton className="hidden h-3.5 w-20 lg:block" />
          <Skeleton className="h-6 w-10 rounded-[5px]" />
          <Skeleton className="hidden h-3.5 w-16 lg:block" />
        </div>
      ))}
    </div>
  )
}

interface WatchlistsPanelSkeletonProps {
  rows?: number
}

export function WatchlistsPanelSkeleton({ rows = 5 }: WatchlistsPanelSkeletonProps) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="rounded-lg border border-stone-200 p-3">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="mt-2 h-3 w-1/3" />
        </div>
      ))}
    </div>
  )
}

interface WatchlistDetailsSkeletonProps {
  rows?: number
}

export function WatchlistDetailsSkeleton({ rows = 3 }: WatchlistDetailsSkeletonProps) {
  return (
    <div className="space-y-3">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-24 w-full" />
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="rounded-lg border border-stone-200 p-3">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="mt-2 h-3 w-1/3" />
        </div>
      ))}
    </div>
  )
}

/** Mirrors the home layout: figure band, ranking table, distribution list. */
export function HomeInsightsSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading player statistics</span>
      <div className="grid gap-4 rounded-xl bg-[#f2f7f4] p-5 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index}>
            <Skeleton className="h-3 w-24 max-w-full" />
            <Skeleton className="mt-3 h-9 w-28" />
          </div>
        ))}
      </div>
      <Skeleton className="h-7 w-52" />
      <PlayersTableSkeleton rows={5} />
    </div>
  )
}

export function ProfilePageSkeleton() {
  return (
    <div role="status" className="space-y-[26px]">
      <span className="sr-only">Loading player profile</span>
      <Skeleton className="h-5 w-20" />
      <div className="relative space-y-5 lg:min-h-[200px] lg:pl-[224px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Skeleton className="size-24 shrink-0 rounded-xl lg:absolute lg:top-0 lg:left-0 lg:size-[200px]" />
            <div className="min-w-0 space-y-2">
              <Skeleton className="h-3 w-24 max-w-full" />
              <Skeleton className="h-9 w-52 max-w-full" />
              <Skeleton className="h-4 w-36 max-w-full" />
            </div>
          </div>
          <div className="flex gap-2">
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} className="h-10 w-20 sm:w-28" />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 rounded-xl border border-stone-200 p-5 sm:grid-cols-4">
          {[0, 1, 2, 3].map((key) => (
            <div key={key} className="space-y-2">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-6 w-20 max-w-full" />
            </div>
          ))}
        </div>
      </div>
      <Skeleton className="h-11 w-full max-w-2xl" />
      <div className="grid gap-[26px] lg:grid-cols-[minmax(0,1.9fr)_minmax(312px,1fr)]">
        {[0, 1].map((key) => (
          <div key={key} className="space-y-5 rounded-xl border border-stone-200 p-5">
            <Skeleton className="h-6 w-36" />
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex justify-between">
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
