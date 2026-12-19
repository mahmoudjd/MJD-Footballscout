"use client"

import { useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Text } from "@/components/ui/text"
import { usePlayerHighlightsQuery } from "@/features/players/hooks/usePlayerHighlightsQuery"
import {
  formatElo,
  getPlayerDisplayName,
  normalizePosition,
  toText,
} from "@/features/players/components/player-utils"
import { getPlayerImageSrc } from "@/lib/player-image"

const cardWidthClassName = "w-[200px] shrink-0"

const arrowClassName =
  "inline-flex h-10 w-10 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-emerald-50 hover:text-emerald-950 focus-visible:outline-3 focus-visible:outline-[#3888fa]"

/**
 * docs/web-design-v2 `index.html` "On the radar": a user-driven row of the
 * highest-rated players. Moves only on arrows, swipe or scroll (no autoplay).
 */
export function RadarRow() {
  const listRef = useRef<HTMLUListElement>(null)
  const { data, isLoading } = usePlayerHighlightsQuery()
  const players = data?.topEloPlayers ?? []

  const scrollBy = (direction: 1 | -1) => {
    const list = listRef.current
    if (!list) return
    const card = list.querySelector("li")
    list.scrollBy({ left: direction * ((card?.clientWidth ?? 300) + 20), behavior: "smooth" })
  }

  if (!isLoading && players.length === 0) return null

  return (
    <section aria-labelledby="radar-heading" className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <Text as="h1" variant="h1" id="radar-heading">
          On the radar
        </Text>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous players"
            onClick={() => scrollBy(-1)}
            className={arrowClassName}
          >
            <OutlineIcons.ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next players"
            onClick={() => scrollBy(1)}
            className={arrowClassName}
          >
            <OutlineIcons.ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <ul
        ref={listRef}
        className="-mx-4 flex snap-x snap-mandatory [scrollbar-width:none] gap-5 overflow-x-auto scroll-smooth px-4 pb-2 motion-reduce:scroll-auto sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {isLoading
          ? Array.from({ length: 3 }).map((_, index) => (
              <li key={index} className={cardWidthClassName}>
                <Skeleton className="h-[200px] w-[200px] rounded-xl" />
                <Skeleton className="mt-3 h-5 w-3/4 rounded" />
                <Skeleton className="mt-2 h-4 w-1/2 rounded" />
              </li>
            ))
          : players.map((player) => {
              const name = getPlayerDisplayName(player)
              return (
                <li key={player._id} className={`${cardWidthClassName} snap-start`}>
                  <Link
                    href={`/players/${player._id}`}
                    className="group block rounded-xl focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#3888fa]"
                  >
                    <span className="relative block h-[200px] w-[200px] overflow-hidden rounded-xl border border-stone-200 bg-emerald-50">
                      <Image
                        src={getPlayerImageSrc(player.image)}
                        alt=""
                        fill
                        sizes="200px"
                        className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                      />
                    </span>
                    <span className="mt-3 block">
                      <span className="font-display block truncate text-[22px] leading-none font-bold tracking-[-0.016em] text-emerald-950 uppercase group-hover:text-emerald-700">
                        {name}
                      </span>
                      <span className="mt-1.5 block truncate text-[12px] font-medium text-stone-500">
                        {toText(player.currentClub, "Free agent")} ·{" "}
                        {normalizePosition(player.position)}
                      </span>
                      <span className="mt-2 inline-block rounded-[5px] bg-[#e3f6eb] px-2 py-0.5 text-[12px] font-bold text-[#00673e] tabular-nums">
                        ELO {formatElo(player.elo)}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
      </ul>
    </section>
  )
}
