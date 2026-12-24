import type { PlayerReferenceType } from "@/lib/types/player"
import type {
  ShadowTeamAssignmentType,
  ShadowTeamDetailType,
  ShadowTeamSlotType,
} from "@/lib/types/shadow-team"

export const shortlistLimit = 5

export function playerLabel(player: PlayerReferenceType) {
  return player.name || player.fullName || "Unknown player"
}

export function playersAt(assignments: ShadowTeamAssignmentType[], slotId: string) {
  return assignments.find((item) => item.slotId === slotId)?.playerIds ?? []
}

export function nextVacancy(team: ShadowTeamDetailType, current: ShadowTeamSlotType) {
  const index = team.slots.indexOf(current)
  return [...team.slots.slice(index + 1), ...team.slots.slice(0, index)].find(
    (slot) => !playersAt(team.assignments, slot.id).length,
  )
}

export type LineupAction = "add" | "promote" | "remove"

export function editLineup(
  assignments: ShadowTeamAssignmentType[],
  slotId: string,
  action: LineupAction,
  playerId: string,
) {
  const ids = playersAt(assignments, slotId)
  const remaining = ids.filter((id) => id !== playerId)
  let playerIds: string[]
  if (action === "add") {
    if (
      ids.length >= shortlistLimit ||
      assignments.some((item) => item.playerIds.includes(playerId))
    )
      return assignments
    playerIds = [...ids, playerId]
  } else {
    if (!ids.includes(playerId) || (action === "promote" && ids[0] === playerId)) return assignments
    playerIds = action === "promote" ? [playerId, ...remaining] : remaining
  }
  const others = assignments.filter((item) => item.slotId !== slotId)
  return playerIds.length ? [...others, { slotId, playerIds }] : others
}

function normalize(value: string) {
  return value.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
}

// Recommendations include their own player data, so they also work while the catalogue loads.
export function availableCandidates(
  team: ShadowTeamDetailType,
  slot: ShadowTeamSlotType,
  players: PlayerReferenceType[],
) {
  const assigned = new Set(team.assignments.flatMap((item) => item.playerIds))
  const suggestions = team.alternatives.find((item) => item.slotId === slot.id)?.players ?? []
  const recommended = suggestions.filter(({ player }) => !assigned.has(player._id))
  const suggestedIds = new Set(recommended.map(({ player }) => player._id))
  const others = players
    .filter(
      (player) =>
        player.position === slot.positionGroup &&
        !assigned.has(player._id) &&
        !suggestedIds.has(player._id),
    )
    .sort((a, b) => (b.elo || 0) - (a.elo || 0))
    .map((player) => ({ player, score: null, reasons: [] }))
  return [...recommended, ...others].map((item) => ({
    ...item,
    searchable: normalize(
      [item.player.name, item.player.fullName, item.player.currentClub, item.player.country].join(
        " ",
      ),
    ),
  }))
}

export function searchCandidates(
  candidates: ReturnType<typeof availableCandidates>,
  search: string,
) {
  const query = normalize(search)
  return query ? candidates.filter((item) => item.searchable.includes(query)) : candidates
}
