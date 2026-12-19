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
  return <div className={cn("animate-pulse rounded-md", toneClasses[tone], className)} />
}

interface PlayersTableSkeletonProps {
  rows?: number
}

export function PlayersTableSkeleton({ rows = 6 }: PlayersTableSkeletonProps) {
  return (
    <div className="px-3 py-2" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 border-b border-stone-200 py-2.5">
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-40 max-w-full" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="hidden h-3.5 w-20 md:block" />
          <Skeleton className="h-6 w-10 rounded-[5px]" />
          <Skeleton className="hidden h-3.5 w-16 md:block" />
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
    <div className="space-y-6" aria-hidden="true">
      <div className="grid gap-4 rounded-xl bg-[#f2f7f4] p-5 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index}>
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-9 w-28" />
          </div>
        ))}
      </div>
      <Skeleton className="h-7 w-52" />
      <PlayersTableSkeleton rows={5} />
    </div>
  )
}

interface ProfilePageSkeletonProps {
  sections?: number
}

export function ProfilePageSkeleton({ sections = 5 }: ProfilePageSkeletonProps) {
  return (
    <div className="space-y-6">
      <Skeleton className="h-6 w-20" />

      <div className="rounded-xl border border-stone-200 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Skeleton className="h-24 w-24 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-36" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-4 w-52" />
          <Skeleton className="h-8 w-28" />
        </div>
      </div>

      {Array.from({ length: sections }).map((_, index) => (
        <div key={index} className="rounded-xl border border-stone-200 p-4">
          <Skeleton className="h-5 w-40" />
          <div className="mt-3 space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  )
}
