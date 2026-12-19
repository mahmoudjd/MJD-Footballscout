import Image from "next/image"
import type { ReactNode } from "react"
import { Text } from "@/components/ui/text"
import { StatsCard } from "@/components/ui/stats-card"
import { getPlayerImageSrc } from "@/lib/player-image"
import type { PlayerType } from "@/lib/types/type"
import { getPlayerDisplayName } from "@/features/profile/components/profile-components/player-display"

interface ProfileHeaderProps {
  player: PlayerType
  actions?: ReactNode
}

export default function ProfileHeader({ player, actions }: ProfileHeaderProps) {
  const displayName = getPlayerDisplayName(player)
  const meta = [player.currentClub, player.country].filter(Boolean).join(" · ")
  const stats: Array<[string, string | number]> = [
    ["Position", player.position || "-"],
    ["Age", typeof player.age === "number" ? player.age : "-"],
    ["ELO", typeof player.elo === "number" ? player.elo : "-"],
    ["Value", player.value ? `${player.value} ${player.currency || ""}`.trim() : "-"],
  ]

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-full bg-stone-200 sm:h-[88px] sm:w-[88px]">
            {player.image ? (
              <Image
                src={getPlayerImageSrc(player.image)}
                alt=""
                fill
                priority
                sizes="88px"
                className="object-cover"
              />
            ) : null}
          </span>
          <div className="min-w-0">
            <Text as="p" variant="overline" tone="muted">
              Player profile
            </Text>
            <Text as="h1" variant="h1" className="my-1 break-words">
              {displayName}
            </Text>
            {meta ? (
              <Text as="p" variant="body-lg" tone="muted">
                {meta}
              </Text>
            ) : null}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>

      <StatsCard items={stats.map(([label, value]) => ({ label, value }))} label="Key figures" />
    </section>
  )
}
