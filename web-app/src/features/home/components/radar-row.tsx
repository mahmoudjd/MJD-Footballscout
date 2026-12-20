"use client"

import { useEffect, useState, useRef } from "react"
import { isTransfermarktPortrait } from "@/lib/player-image"
import { PlayerPortrait } from "@/components/ui/player-portrait"
import Link from "next/link"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Text } from "@/components/ui/text"
import { usePlayerHighlightsQuery } from "@/features/players/hooks/usePlayerHighlightsQuery"
import {
  formatElo,
  formatMarketValue,
  getPlayerDisplayName,
  normalizePosition,
  toText,
} from "@/features/players/components/player-utils"
import { AddToWatchlistMenu } from "@/features/watchlists/components/add-to-watchlist-menu"

const cardWidthClassName = "w-[200px] shrink-0"

const arrowClassName =
  "disabled:opacity-40 inline-flex h-10 w-10 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-emerald-50 hover:text-emerald-950 focus-visible:outline-3 focus-visible:outline-[#3888fa]"

/**
 * docs/web-design-v2 `index.html` "On the radar": a user-driven row of the
 * highest-rated players. Moves only on arrows, swipe or scroll (no autoplay).
 */
export function RadarRow() {
  const listRef = useRef<HTMLUListElement>(null)
  const { data, isLoading } = usePlayerHighlightsQuery()
  const players = data?.topEloPlayers ?? []

  const [edges, setEdges] = useState({ previous: false, next: false })
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const check = () => {
      const previous = list.scrollLeft > 1
      const next = list.scrollLeft + list.clientWidth < list.scrollWidth - 1
      setEdges((current) =>
        current.previous === previous && current.next === next ? current : { previous, next },
      )
    }
    const observer = new ResizeObserver(check)
    observer.observe(list)
    list.addEventListener("scroll", check)
    return () => {
      observer.disconnect()
      list.removeEventListener("scroll", check)
    }
  }, [isLoading, players.length])
  const scrollBy = (direction: 1 | -1) => {
    const list = listRef.current
    if (!list) return
    // Square photos and portraits have different widths. Snap to the next card edge.
    const left = list.getBoundingClientRect().left
    const cards = Array.from(list.querySelectorAll("li"))
    const target = (direction > 0 ? cards : cards.reverse()).find(
      (card) => direction * (card.getBoundingClientRect().left - left) > 1,
    )
    if (target) list.scrollBy({ left: target.getBoundingClientRect().left - left })
  }

  if (!isLoading && players.length === 0)
    return (
      <Text as="h1" variant="h1">
        Discover
      </Text>
    )

  return (
    <section aria-labelledby="radar-heading" className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <Text as="h1" variant="h1" id="radar-heading">
          On the radar
        </Text>
        {edges.previous || edges.next ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous players"
              disabled={!edges.previous}
              onClick={() => scrollBy(-1)}
              className={arrowClassName}
            >
              <OutlineIcons.ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next players"
              disabled={!edges.next}
              onClick={() => scrollBy(1)}
              className={arrowClassName}
            >
              <OutlineIcons.ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      <ul
        ref={listRef}
        className="flex snap-x snap-mandatory [scrollbar-width:none] gap-5 overflow-x-auto scroll-smooth pb-2 motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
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
              const portrait = isTransfermarktPortrait(player.image)
              return (
                <li
                  key={player._id}
                  className={`${portrait ? "w-[153px]" : "w-[200px]"} relative shrink-0 snap-start`}
                >
                  <Link
                    href={`/players/${player._id}`}
                    className="group block rounded-xl focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#3888fa]"
                  >
                    <PlayerPortrait
                      image={player.image}
                      name={name}
                      sizes={portrait ? "153px" : "200px"}
                      className="flex h-[200px] w-full rounded-xl border border-stone-200 text-5xl"
                    />
                    <span className="mt-3 block">
                      <span className="font-display block truncate text-[22px] leading-none font-bold tracking-[-0.016em] text-emerald-950 uppercase group-hover:text-emerald-700">
                        {name}
                      </span>
                      <span className="mt-1.5 block truncate text-[12px] font-medium text-stone-500">
                        {toText(player.currentClub, "Free agent")} ·{" "}
                        {normalizePosition(player.position)}
                      </span>
                      <span className="mt-2 inline-block max-w-[calc(100%-40px)] truncate rounded-[5px] bg-[#e3f6eb] px-2 py-0.5 text-[12px] font-bold text-[#00673e] tabular-nums">
                        {player.elo > 0
                          ? `ELO ${formatElo(player.elo)}`
                          : formatMarketValue(player.value, player.currency)}
                      </span>
                    </span>
                  </Link>
                  <div className="absolute right-0 bottom-0">
                    <AddToWatchlistMenu playerId={player._id} compactLabel={name} />
                  </div>
                </li>
              )
            })}
      </ul>
    </section>
  )
}
