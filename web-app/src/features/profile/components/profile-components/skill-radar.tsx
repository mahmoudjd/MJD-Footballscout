import type { AttributeType } from "@/lib/types/player"

export type ScoredAttribute = { name: string; score: number }

export function scoreAttributes(attributes: AttributeType[] = []): ScoredAttribute[] {
  return attributes.map((attribute) => {
    const parsed = Number.parseInt(attribute.value, 10)
    return {
      name: attribute.name,
      score: Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 0,
    }
  })
}

const RADIUS = 92
const RINGS = [0.2, 0.4, 0.6, 0.8, 1]

/** Radar of the player's own attribute scores (0-100). Needs at least three axes. */
export function SkillRadar({ attributes }: { attributes: ScoredAttribute[] }) {
  const count = attributes.length
  if (count < 3) return null

  const point = (index: number, radius: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2
    return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const
  }
  const polygon = (radiusAt: (index: number) => number) =>
    attributes.map((_, index) => point(index, radiusAt(index)).join(",")).join(" ")

  return (
    <svg
      viewBox="-175 -130 350 260"
      role="img"
      aria-label={`Attributes: ${attributes.map((a) => `${a.name} ${a.score}`).join(", ")}`}
      className="mx-auto w-full max-w-[380px] text-stone-500"
    >
      {RINGS.map((ring) => (
        <polygon
          key={ring}
          points={polygon(() => RADIUS * ring)}
          fill="none"
          className="stroke-stone-200"
        />
      ))}
      <polygon
        points={polygon((index) => (RADIUS * attributes[index].score) / 100)}
        className="fill-lime-500/28 stroke-emerald-600"
        strokeWidth={2}
      />
      {attributes.map((attribute, index) => {
        const [x, y] = point(index, 110)
        const anchor = Math.abs(x) < 1 ? "middle" : x > 0 ? "start" : "end"
        return (
          <text
            key={`${attribute.name}-${index}`}
            x={x}
            y={y + 4}
            textAnchor={anchor}
            fontSize={11}
            fill="currentColor"
            className="capitalize"
          >
            {attribute.name}
          </text>
        )
      })}
    </svg>
  )
}
