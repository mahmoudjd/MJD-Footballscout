import { parseCompactCurrency } from "@/features/players/lib/player-filtering"
import type { PlayerType } from "@/lib/types/player"
import type {
  FitProfileType,
  RecruitmentCandidateType,
  SavedRecruitmentSearchType,
} from "@/lib/types/recruitment"

const stageScores = {
  discovered: 40,
  video_review: 55,
  live_scouting: 65,
  shortlist: 78,
  approval: 88,
  negotiation: 96,
  rejected: 10,
} as const

export function matchesSearch(player: PlayerType, search: SavedRecruitmentSearchType) {
  const value = parseCompactCurrency(player.value, player.currency)
  return (
    (!search.position || player.position === search.position) &&
    (search.minAge === null || player.age >= search.minAge) &&
    (search.maxAge === null || player.age <= search.maxAge) &&
    (search.minElo === null || player.elo >= search.minElo) &&
    (search.maxElo === null || player.elo <= search.maxElo) &&
    (search.maxValue === null || value <= search.maxValue)
  )
}

/** The three best players by ELO in the same position. */
export function suggestSuccessors(players: PlayerType[], incumbentId: string) {
  const position = players.find((player) => player._id === incumbentId)?.position
  return players
    .filter((player) => player._id !== incumbentId && player.position === position)
    .toSorted((a, b) => b.elo - a.elo)
    .slice(0, 3)
    .map((player) => player._id)
}

/** The eight players that suit the profile best, with a score from 0 to 100. */
export function rankByFit(
  profile: FitProfileType,
  players: PlayerType[],
  candidates: RecruitmentCandidateType[],
) {
  const scoutingScores = new Map(
    candidates.map((candidate) => [candidate.playerId, stageScores[candidate.stage]]),
  )
  const totalWeight = Math.max(
    1,
    Object.values(profile.weights).reduce((sum, weight) => sum + weight, 0),
  )
  return players
    .map((player) => {
      const value = parseCompactCurrency(player.value, player.currency)
      const eloScore = Math.max(0, Math.min(100, player.elo || 0))
      const ageScore = Math.max(0, 100 - Math.abs(player.age - profile.targetAge) * 10)
      const valueScore =
        profile.maxValue <= 0
          ? 50
          : Math.max(0, Math.min(100, 100 - (value / profile.maxValue) * 50))
      const scoutingScore = scoutingScores.get(player._id) ?? 50
      const score = Math.round(
        (eloScore * profile.weights.elo +
          ageScore * profile.weights.age +
          valueScore * profile.weights.value +
          scoutingScore * profile.weights.scouting) /
          totalWeight,
      )
      return { player, score }
    })
    .toSorted((a, b) => b.score - a.score)
    .slice(0, 8)
}
