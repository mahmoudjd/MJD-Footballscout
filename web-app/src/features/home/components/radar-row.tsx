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
              <li
                key={index}
                className="w-[82%] shrink-0 sm:w-[calc(50%-10px)] lg:w-[calc((100%-40px)/3)]"
              >
                <Skeleton className="aspect-[4/5] w-full rounded-xl" />
              </li>
            ))
          : players.map((player) => {
              const name = getPlayerDisplayName(player)
              return (
                <li
                  key={player._id}
                  className="w-[82%] shrink-0 snap-start sm:w-[calc(50%-10px)] lg:w-[calc((100%-40px)/3)]"
                >
                  <Link
                    href={`/players/${player._id}`}
                    className="group relative block aspect-[4/5] overflow-hidden rounded-xl bg-emerald-950 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#3888fa]"
                  >
                    <Image
                      src={getPlayerImageSrc(player.image)}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 430px, (min-width: 640px) 50vw, 82vw"
                      className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 via-black/35 to-transparent p-5 pt-24 text-white">
                      <span className="font-display block text-[32px] leading-none font-bold tracking-[-0.016em] uppercase">
                        {name}
                      </span>
                      <span className="mt-2 flex items-center gap-2 text-[13px] font-medium text-white/85">
                        <span className="truncate">{toText(player.currentClub, "Free agent")}</span>
                        <span aria-hidden="true">·</span>
                        <span>{normalizePosition(player.position)}</span>
                        <span className="ml-auto rounded-[5px] bg-white/15 px-2 py-0.5 font-bold text-white tabular-nums">
                          ELO {formatElo(player.elo)}
                        </span>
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
