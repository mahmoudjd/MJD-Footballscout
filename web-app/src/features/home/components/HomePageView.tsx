"use client"

import Image from "next/image"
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
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-emerald-950 lg:aspect-[5/4]">
        <Image
          src="/backgrounds/7.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 55vw, 100vw"
          className="object-cover"
        />
      </div>
    </section>
  )
}

export function HomePageView() {
  const { status } = useSession()
  const isAuthed = status === "authenticated"

  return (
    <PageContainer className="space-y-[26px] lg:space-y-10">
      {isAuthed ? <RadarRow /> : <GuestHero />}
      <HomeStats />
      {isAuthed ? <WorkspaceOverview /> : null}
    </PageContainer>
  )
}
