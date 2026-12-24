import { PlayerPortrait } from "@/components/ui/player-portrait"
import type { ReactNode } from "react"
import { Text } from "@/components/ui/text"
import { StatsCard } from "@/components/ui/stats-card"
import { Chip } from "@/components/ui/chip"
import { formatMarketValue } from "@/features/players/components/player-utils"
import type { PlayerType } from "@/lib/types/player"
import { getPlayerDisplayName } from "@/features/profile/components/profile-components/player-display"
import { isTransfermarktPortrait, isWikimediaPhoto } from "@/lib/player-image"
import { cn } from "@/lib/cn"

interface ProfileHeaderProps {
  player: PlayerType
  actions?: ReactNode
}

export default function ProfileHeader({ player, actions }: ProfileHeaderProps) {
  const displayName = getPlayerDisplayName(player)
  const isPortrait = isTransfermarktPortrait(player.image)
  const meta = [player.currentClub, player.country].filter(Boolean).join(" · ")
  const stats: Array<[string, string | number]> = [
    ["Position", player.position || "-"],
    ["Age", player.age > 0 ? player.age : "-"],
    [player.performance?.rawElo ? "MJD Elo" : "ELO", player.elo > 0 ? player.elo : "-"],
    ["Value", formatMarketValue(player.value, player.currency)],
  ]

  return (
    <section
      className={cn(
        "relative space-y-5 lg:min-h-[200px]",
        isPortrait ? "lg:pl-[177px]" : "lg:pl-[224px]",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <PlayerPortrait
            image={player.image}
            name={displayName}
            sizes={isPortrait ? "(min-width:1024px) 153px, 74px" : "(min-width:1024px) 200px, 96px"}
            className={cn(
              "h-24 rounded-xl text-3xl lg:absolute lg:top-0 lg:left-0 lg:h-[200px] lg:text-5xl",
              isPortrait ? "w-[74px] lg:w-[153px]" : "w-24 lg:w-[200px]",
            )}
          />
          <div className="min-w-0">
            <Text as="p" variant="overline" tone="muted">
              Player profile
              {player.legend ? (
                <Chip tone="amber" size="xs" className="ml-2">
                  Legend
                </Chip>
              ) : null}
            </Text>
            <Text as="h1" variant="h1" className="my-1 break-words">
              {displayName}
            </Text>
            {meta ? (
              <Text as="p" variant="body-lg" tone="muted">
                {meta}
              </Text>
            ) : null}
            {player.imageCredit && isWikimediaPhoto(player.image) ? (
              <a
                href={player.imageCredit.url}
                target="_blank"
                rel="noopener noreferrer"
                className="focus-visible:outline-focus mt-1 inline-block rounded text-xs break-words text-stone-500 underline hover:text-emerald-800 focus-visible:outline-3"
              >
                Photo: {player.imageCredit.text} (cropped)
              </a>
            ) : null}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>

      <StatsCard items={stats.map(([label, value]) => ({ label, value }))} label="Key figures" />
    </section>
  )
}
