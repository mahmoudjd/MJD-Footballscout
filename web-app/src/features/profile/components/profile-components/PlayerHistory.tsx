"use client"

import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import { CardSection, DetailList } from "@/components/ui/detail-list"
import { StatusState } from "@/components/ui/status-state"
import { usePlayerHistoryQuery } from "@/features/players/hooks/usePlayerHistoryQuery"
import { cn } from "@/lib/cn"

const dateFormatter = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" })
const formatDate = (value: Date | string) => dateFormatter.format(new Date(value))
const formatDelta = (value: number) => (value > 0 ? `+${value}` : `${value}`)

const alertToneClasses = {
  high: "border-danger-border bg-danger-subtle text-danger-strong",
  medium: "border-amber-200 bg-amber-50 text-amber-900",
  low: "border-stone-200 bg-stone-50 text-emerald-950",
} as const

export default function PlayerHistory({ playerId }: { playerId: string }) {
  const historyQuery = usePlayerHistoryQuery(playerId, 40)

  if (historyQuery.isLoading) {
    return <LoadingSkeleton layout="list" label="Loading player history" />
  }
  if (historyQuery.isError) {
    return <StatusState tone="error" title="Player history unavailable" />
  }

  const history = historyQuery.data?.history ?? []
  const alerts = historyQuery.data?.alerts ?? []
  const eloEntries = history.filter((entry) => typeof entry.newElo === "number")
  const valueEntries = history.filter((entry) => entry.valueChanged)
  const clubEntries = history.filter((entry) => entry.clubChanged)

  if (history.length === 0 && alerts.length === 0) {
    return (
      <StatusState
        tone="empty"
        title="No history yet"
        description="Changes to ELO, market value and club appear here after the next data update."
      />
    )
  }

  return (
    <div className="grid gap-[26px] lg:grid-cols-2">
      <CardSection title="ELO history">
        {eloEntries.length ? (
          <div className="space-y-[18px]">
            {eloEntries.map((entry) => {
              const elo = entry.newElo as number
              const delta = entry.eloDelta ?? 0
              return (
                <div key={entry._id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span>{formatDate(entry.timestamp)}</span>
                    <span className="tabular-nums">
                      {delta !== 0 ? (
                        <span
                          className={cn(
                            "mr-2 text-xs",
                            delta > 0 ? "text-emerald-700" : "text-danger",
                          )}
                        >
                          {formatDelta(delta)}
                        </span>
                      ) : null}
                      <b>{elo}</b>
                    </span>
                  </div>
                  <div
                    className="mt-[7px] h-[7px] overflow-hidden rounded-lg bg-stone-100"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-lg bg-emerald-600"
                      style={{ width: `${Math.max(0, Math.min(100, elo))}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-sm text-stone-500">No ELO changes recorded.</p>
        )}
      </CardSection>

      <CardSection title="Market value">
        {valueEntries.length ? (
          <DetailList
            items={valueEntries.map((entry) => ({
              key: entry._id,
              label: formatDate(entry.timestamp),
              value: (
                <>
                  {entry.newValue || "-"}
                  {entry.oldValue ? (
                    <span className="block text-xs font-normal text-stone-500">
                      from {entry.oldValue}
                    </span>
                  ) : null}
                </>
              ),
            }))}
          />
        ) : (
          <p className="text-sm text-stone-500">No market value changes recorded.</p>
        )}
      </CardSection>

      {clubEntries.length ? (
        <CardSection title="Club changes">
          <DetailList
            items={clubEntries.map((entry) => ({
              key: entry._id,
              label: formatDate(entry.timestamp),
              value: `${entry.oldClub || "-"} → ${entry.newClub || "-"}`,
            }))}
          />
        </CardSection>
      ) : null}

      <CardSection title="Alerts" className={clubEntries.length ? undefined : "lg:col-span-2"}>
        {alerts.length ? (
          <ul className="space-y-2">
            {alerts.map((alert, index) => (
              <li
                key={`${alert.type}-${String(alert.timestamp)}-${index}`}
                className={cn(
                  "rounded-[9px] border px-3 py-2 text-sm",
                  alertToneClasses[alert.severity as keyof typeof alertToneClasses] ??
                    alertToneClasses.low,
                )}
              >
                <p className="font-medium">{alert.message}</p>
                <p className="mt-0.5 text-xs opacity-80">{formatDate(alert.timestamp)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-stone-500">No notable alerts yet.</p>
        )}
      </CardSection>
    </div>
  )
}
