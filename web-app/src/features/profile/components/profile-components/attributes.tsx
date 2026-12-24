import { IndicatorNote } from "@/features/players/components/player-performance"
import { CardSection } from "@/components/ui/detail-list"
import type { AttributeType } from "@/lib/types/player"
import {
  scoreAttributes,
  SkillRadar,
} from "@/features/profile/components/profile-components/skill-radar"

export function AttributeBars({ attributes }: { attributes: AttributeType[] }) {
  return (
    <div className="space-y-[18px]">
      {scoreAttributes(attributes).map((attribute, index) => (
        <div key={`${attribute.name}-${index}`}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="capitalize">{attribute.name}</span>
            <b className="tabular-nums">{attribute.score}</b>
          </div>
          <div
            className="mt-[7px] h-[7px] overflow-hidden rounded-lg bg-stone-100"
            role="progressbar"
            aria-label={`${attribute.name} score`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={attribute.score}
          >
            <div
              className="h-full rounded-lg bg-emerald-600"
              style={{ width: `${attribute.score}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Attributes({
  attributes,
  matchIndicators,
}: {
  attributes: AttributeType[]
  matchIndicators: boolean
}) {
  return (
    <div className="grid gap-[26px] lg:grid-cols-2">
      <CardSection title={matchIndicators ? "Match indicators" : "Technical attributes"}>
        <AttributeBars attributes={attributes} />
        {matchIndicators && (
          <div className="mt-4">
            <IndicatorNote />
          </div>
        )}
      </CardSection>
      <CardSection title={matchIndicators ? "Match profile" : "Skill profile"}>
        <SkillRadar attributes={scoreAttributes(attributes)} />
      </CardSection>
    </div>
  )
}
