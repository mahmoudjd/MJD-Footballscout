import { PlayerPortrait } from "@/components/ui/player-portrait"
import { Panel } from "@/components/ui/panel"
import {
  formatAge,
  formatElo,
  formatMarketValue,
  getPlayerDisplayName,
  marketCurrency,
} from "@/features/players/components/player-utils"
import { parseCompactCurrency } from "@/features/players/lib/player-filtering"
import type { PlayerType } from "@/lib/types/type"

function Player({ player }: { player: PlayerType }) {
  const name = getPlayerDisplayName(player)
  return (
    <div className="min-w-0 text-center">
      <PlayerPortrait
        image={player.image}
        name={name}
        sizes="(min-width:640px) 112px, 72px"
        className="size-[72px] rounded-xl text-2xl sm:size-28 sm:text-4xl"
      />
      <h3 className="font-display mt-2 text-xl font-bold break-words text-emerald-950 uppercase sm:text-3xl">
        {name}
      </h3>
      <p className="text-sm break-words text-stone-500">{player.currentClub}</p>
    </div>
  )
}

function Metric({
  label,
  values,
  amounts,
  scale,
}: {
  label: string
  values: [string, string]
  amounts: [number, number]
  scale: number
}) {
  const comparable = amounts.every((v) => Number.isFinite(v) && v > 0)
  const max = Math.max(scale, ...amounts)
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 text-sm font-bold text-emerald-950 tabular-nums sm:text-base">
        <span className="break-all">{values[0]}</span>
        <span className="text-xs font-medium text-stone-500">{label}</span>
        <span className="text-right break-all">{values[1]}</span>
      </div>
      {comparable ? (
        <div aria-hidden="true" className="grid grid-cols-2 gap-2">
          {amounts.map((amount, index) => (
            <div key={index} className="h-2 overflow-hidden rounded-full bg-stone-100">
              <div
                className={
                  index === 0
                    ? "ml-auto h-full rounded-full bg-emerald-900"
                    : "h-full rounded-full bg-emerald-500"
                }
                style={{ width: (amount / max) * 100 + "%" }}
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function HeadToHead({ left, right }: { left: PlayerType; right: PlayerType }) {
  const currency = marketCurrency(left.value, left.currency)
  const sameCurrency = currency && currency === marketCurrency(right.value, right.currency)
  return (
    <Panel>
      <section className="mx-auto max-w-3xl space-y-5" aria-label="Head to head">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Player player={left} />
          <span className="font-display text-xl font-bold text-stone-500">VS</span>
          <Player player={right} />
        </div>
        <Metric
          label="ELO"
          values={[formatElo(left.elo), formatElo(right.elo)]}
          amounts={[left.elo, right.elo]}
          scale={100}
        />
        <Metric
          label="Age"
          values={[formatAge(left.age), formatAge(right.age)]}
          amounts={[left.age, right.age]}
          scale={40}
        />
        <Metric
          label="Market value"
          values={[
            formatMarketValue(left.value, left.currency),
            formatMarketValue(right.value, right.currency),
          ]}
          amounts={
            sameCurrency
              ? [
                  parseCompactCurrency(left.value, left.currency),
                  parseCompactCurrency(right.value, right.currency),
                ]
              : [0, 0]
          }
          scale={100000000}
        />
      </section>
    </Panel>
  )
}
