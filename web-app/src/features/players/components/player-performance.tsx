import type { SearchPlayerType } from "@/lib/types/player"

export function RatingLabels({ player }: { player: SearchPlayerType }) {
  if (!player.elo && !player.playerElo) return null
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums">
      {player.elo > 0 && (
        <span className="rounded-md bg-emerald-50 px-2 py-1 text-emerald-900">
          {player.performance?.rawElo ? "MJD Elo" : "ELO"} <b>{player.elo}</b>
          {player.performance?.rawElo ? "/100" : ""}
        </span>
      )}
      {player.playerElo && (
        <span className="rounded-md bg-sky-50 px-2 py-1 text-sky-900">
          PlayerElo <b>{player.playerElo.elo}</b>
        </span>
      )}
    </div>
  )
}

export function MatchStats({ player }: { player: SearchPlayerType }) {
  const stats = player.performance
  const external = player.playerElo
  return (
    <div className="space-y-3">
      {stats && (
        <>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(80px,1fr))] gap-x-3 gap-y-2">
            {[
              ["Matches", stats.appearances],
              ["Starts", stats.starts],
              ["Minutes", stats.minutes],
              ["Captain", stats.captainGames],
              ["Goals", stats.goals],
              ["Assists", stats.assists],
              ["Yellow cards", stats.yellowCards],
              ["Red cards", stats.redCards],
            ].map(([label, count]) => (
              <div key={label}>
                <dt className="text-xs text-stone-600">{label}</dt>
                <dd className="font-semibold text-emerald-950 tabular-nums">
                  {count.toLocaleString("en-GB")}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-xs leading-5 text-stone-600">
            Recorded appearances through {stats.asOf}.{" "}
            {stats.rawElo
              ? `MJD Elo uses team results, minutes and opponent strength across ${stats.ratedGames} matches. Raw rating ${stats.rawElo}.`
              : player.elo
                ? ""
                : "MJD Elo needs five eligible matches and 450 minutes."}
          </p>
        </>
      )}
      {external && (
        <p className="text-xs text-stone-600">
          PlayerElo {external.elo} · Retrieved {external.fetchedAt.slice(0, 10)}
        </p>
      )}
    </div>
  )
}

export function IndicatorNote() {
  return (
    <p className="text-xs leading-5 text-stone-600">
      Scores use a 0–100 scale. One goal or assist per 90 minutes scores 100. Minutes are a share of
      90. Other scores show the percentage of matches without a card, won or with a goal by the
      player.
    </p>
  )
}

export function SearchDetails({ player }: { player: SearchPlayerType }) {
  const honours = [
    ["Titles", player.titles],
    ["Awards", player.awards],
  ] as const
  if (!(
    player.performance ||
    player.playerElo ||
    (player.transfermarktId && player.transfers?.length) ||
    player.playerAttributes?.length ||
    honours.some(([, items]) => items?.length)
  ))
    return null
  return (
    <details className="mt-2 text-sm sm:ml-[60px]">
      <summary className="w-fit cursor-pointer rounded-sm text-xs font-semibold text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-700">
        Stats &amp; honours<span className="sr-only"> for {player.name}</span>
      </summary>
      <div className="mt-2 max-w-3xl space-y-3 rounded-xl border border-stone-200 bg-white p-3 sm:p-4">
        <MatchStats player={player} />
        {honours.map(([label, items]) =>
          items?.length ? (
            <section key={label}>
              <h4 className="font-semibold text-emerald-950">{label}</h4>
              <ul className="mt-1 flex flex-wrap gap-1.5 text-xs">
                {items.map((item, index) => (
                  <li className="rounded-md bg-stone-100 px-2 py-1" key={index}>
                    {item.number} × {item.name}
                  </li>
                ))}
              </ul>
            </section>
          ) : null,
        )}
        {player.playerAttributes?.length > 0 && (
          <section className="space-y-1">
            <h4 className="font-semibold text-emerald-950">Attributes</h4>
            <dl className="grid gap-x-5 text-xs sm:grid-cols-2">
              {player.playerAttributes.map(({ name, value }, i) => (
                <div key={i} className="flex justify-between gap-2 border-t border-stone-100 py-1">
                  <dt>{name}</dt>
                  <dd className="font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            {player.performance?.matchIndicators && <IndicatorNote />}
          </section>
        )}
        {player.transfermarktId && player.transfers?.length > 0 && (
          <p className="text-xs text-stone-600">
            {player.transfers.length} recorded transfers · Latest move to {player.transfers[0].team}{" "}
            ({player.transfers[0].season})
          </p>
        )}
        {player.transfermarktId && (
          <p className="text-xs text-stone-500">
            Transfermarkt dataset and selected Wikidata awards. Career records may be incomplete.
          </p>
        )}
      </div>
    </details>
  )
}
