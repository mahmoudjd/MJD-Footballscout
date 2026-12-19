import type { ReactNode } from "react"
import { DetailList } from "@/components/ui/detail-list"
import type { PlayerType } from "@/lib/types/type"
import {
  getPlayerDisplayName,
  safeDecode,
} from "@/features/profile/components/profile-components/player-display"

const isHttpUrl = (value: string) => /^https?:\/\//i.test(value)

const ProfileInfo = ({ player }: { player: PlayerType }) => {
  const capsValue =
    !player.caps || player.caps === "played  /  Goals"
      ? ""
      : player.position?.includes("Goal")
        ? `${player.caps} conceded`
        : player.caps
  const website = player.website?.trim() || ""

  const rows: Array<[string, ReactNode]> = [
    ["Name", getPlayerDisplayName(player)],
    ["Title", safeDecode(player.title)],
    ["Full name", safeDecode(player.fullName)],
    ["Age", typeof player.age === "number" ? `${player.age} years` : ""],
    ["Born", [player.born, player.birthCountry].filter(Boolean).join(" / ")],
    ["Nationality", player.country],
    ["Other nationality", player.otherNation],
    ["Club", player.currentClub],
    ["Position", player.position],
    ["Jersey number", player.number > 0 ? player.number : ""],
    ["Height", typeof player.height === "number" ? `${player.height} cm` : ""],
    ["Weight", typeof player.weight === "number" ? `${player.weight} kg` : ""],
    ["Preferred foot", player.preferredFoot],
    ["Caps", capsValue],
    ["Current market value", player.value ? `${player.value} ${player.currency || ""}`.trim() : ""],
    ["Highest market value", player.highstValue],
    ["ELO rating", player.elo || ""],
    ["Status", player.status],
    [
      "Website",
      // Only http(s) links are rendered as links: stored data must never become a javascript: URL.
      website && isHttpUrl(website) ? (
        <a
          href={website}
          target="_blank"
          rel="noopener noreferrer"
          className="text-emerald-700 underline-offset-2 hover:underline"
        >
          {website.replace(/^https?:\/\//i, "")}
        </a>
      ) : (
        website
      ),
    ],
  ]

  const items = rows
    .filter(([, value]) => {
      const normalized =
        typeof value === "string" || typeof value === "number" ? String(value).trim() : "x"
      return normalized !== "" && normalized !== "-" && normalized !== "–" && normalized !== "null"
    })
    .map(([label, value]) => ({ key: label, label, value }))

  return <DetailList items={items} />
}

export default ProfileInfo
