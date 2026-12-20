"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { ScoutingPhoto } from "@/components/ui/scouting-photo"
import { useSession } from "next-auth/react"
import { HomeStats } from "@/features/home/components/home-stats"
import { RadarRow } from "@/features/home/components/radar-row"
import { WorkspaceOverview } from "@/features/home/components/workspace-overview"
import { ActionLink } from "@/components/ui/action-link"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { PageContainer } from "@/components/ui/page-container"

/** Public entry (docs/web-design-v2 `guest.html`): copy left, photo right, short paths in. */
function GuestHero() {
  return (
    <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.14em] text-emerald-700 uppercase">
          MJD Football Scout
        </p>
        <h1 className="font-display mt-4 text-5xl leading-[0.95] font-bold tracking-[-0.016em] text-emerald-950 uppercase sm:text-6xl lg:text-7xl">
          Find your next
          <br />
          playmaker.
        </h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-stone-500">
          Explore player profiles, compare talent and build your squad.
        </p>
        <div className="mt-7 flex flex-wrap gap-2.5">
          <ActionLink href="/search" size="lg" fullWidth={false}>
            <OutlineIcons.MagnifyingGlassIcon className="h-5 w-5" aria-hidden="true" />
            Start scouting
          </ActionLink>
          <ActionLink href="/players" variant="outline" size="lg" fullWidth={false}>
            Browse players
          </ActionLink>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3.5 pb-[5%]">
        <ScoutingPhoto column={0} className="aspect-[0.77] rounded-xl" />
        <ScoutingPhoto column={1} className="aspect-[0.77] translate-y-[7%] rounded-xl" />
      </div>
    </section>
  )
}

export function HomePageView() {
  const { status } = useSession()
  const isAuthed = status === "authenticated"

  return (
    <PageContainer className="space-y-[26px] lg:space-y-10">
      {status === "loading" ? (
        <div role="status" className="space-y-4">
          <span className="sr-only">Loading overview</span>
          <Skeleton className="h-10 w-52" />
          <div className="flex gap-5 overflow-hidden">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-52 w-48 shrink-0 rounded-xl" />
            ))}
          </div>
        </div>
      ) : isAuthed ? (
        <RadarRow />
      ) : (
        <GuestHero />
      )}
      <HomeStats signedIn={isAuthed} />
      {isAuthed ? <WorkspaceOverview /> : null}
    </PageContainer>
  )
}
