import type { ReactNode } from "react"
import { DetailList } from "@/components/ui/detail-list"
import type { PlayerType } from "@/lib/types/player"
import {
  getPlayerDisplayName,
  safeDecode,
} from "@/features/profile/components/profile-components/player-display"

import { OfficialWebsite, officialWebsiteUrl } from "@/features/players/components/official-website"

const ProfileInfo = ({ player }: { player: PlayerType }) => {
  const capsValue =
    !player.caps || player.caps === "played  /  Goals"
      ? ""
      : !player.transfermarktId && player.position?.includes("Goal")
        ? `${player.caps} conceded`
        : player.caps
  const website = officialWebsiteUrl(player.website)

  const rows: Array<[string, ReactNode]> = [
    ["Name", getPlayerDisplayName(player)],
    ["Title", safeDecode(player.title)],
    ["Full name", safeDecode(player.fullName)],
    ["Last season in Transfermarkt dataset", player.transfermarktLastSeason],
    ["Age", player.age > 0 ? `${player.age} years` : ""],
    ["Born", [player.born, player.birthCountry].filter(Boolean).join(" / ")],
    ["Nationality", player.country],
    ["Other nationality", player.otherNation],
    ["Club", player.currentClub],
    ["Position", player.position],
    ["Jersey number", player.number > 0 ? player.number : ""],
    ["Height", player.height > 0 ? `${player.height} cm` : ""],
    ["Weight", player.weight > 0 ? `${player.weight} kg` : ""],
    ["Preferred foot", player.preferredFoot],
    ["Caps", capsValue],
    ["Current market value", player.value ? `${player.value} ${player.currency || ""}`.trim() : ""],
    ["Highest market value", player.highstValue],
    [
      player.performance?.rawElo ? "MJD Elo" : "ELO rating",
      player.performance?.rawElo ? player.elo + "/100" : player.elo || "",
    ],
    ["Status", player.status],
    ["Official website", website ? <OfficialWebsite url={website} name={player.name} /> : null],
  ]

  const items = rows
    .filter(([, value]) => {
      if (value == null) return false
      const normalized =
        typeof value === "string" || typeof value === "number" ? String(value).trim() : "x"
      return normalized !== "" && normalized !== "-" && normalized !== "–" && normalized !== "null"
    })
    .map(([label, value]) => ({ key: label, label, value }))

  return <DetailList items={items} />
}

export default ProfileInfo
