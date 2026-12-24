import type { Route } from "next"
import type { PlayerType } from "@/lib/types/player"
import { parseCompactCurrency } from "@/features/players/lib/player-filtering"

const CURRENCY_CODES_BY_SYMBOL = {
  "€": "EUR",
  $: "USD",
  "£": "GBP",
  "¥": "JPY",
} as const

const CURRENCY_SYMBOL_PATTERN = /[€$£¥]/
const MARKET_VALUE_FORMATTERS = new Map<string, Intl.NumberFormat>()

function getMarketValueFormatter(currency: string) {
  const cachedFormatter = MARKET_VALUE_FORMATTERS.get(currency)
  if (cachedFormatter) return cachedFormatter

  const formatter = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 2,
  })
  MARKET_VALUE_FORMATTERS.set(currency, formatter)
  return formatter
}

export type KnownPosition = "Forward" | "Midfielder" | "Defender" | "Goalkeeper" | "Manager"

export function normalizePosition(pos?: string): KnownPosition {
  const lower = (pos ?? "").toLowerCase()
  if (lower.includes("forward")) return "Forward"
  if (lower.includes("midfielder")) return "Midfielder"
  if (lower.includes("defender")) return "Defender"
  if (lower.includes("goalkeeper")) return "Goalkeeper"
  return "Manager"
}

export function toText(value: unknown, fallback: string) {
  if (typeof value === "string") {
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : fallback
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value)
  }

  return fallback
}

export function getPlayerDisplayName(player: Partial<Pick<PlayerType, "title" | "name">>) {
  return toText(player.title, toText(player.name, "Unknown Player"))
}

export function marketCurrency(value: unknown, currency?: unknown) {
  const currencyText = typeof currency === "string" ? currency.trim() : ""
  const sourceText = `${toText(value, "")} ${currencyText}`
  const symbol = sourceText.match(CURRENCY_SYMBOL_PATTERN)?.[0]
  return symbol
    ? CURRENCY_CODES_BY_SYMBOL[symbol as keyof typeof CURRENCY_CODES_BY_SYMBOL]
    : sourceText.match(/\b(?:EUR|USD|GBP|JPY)\b/i)?.[0].toUpperCase()
}

export function formatMarketValue(value: unknown, currency?: unknown) {
  const amount = parseCompactCurrency(value, currency)
  if (amount <= 0) return "N/A"
  const currencyCode = marketCurrency(value, currency)
  if (!currencyCode) return toText(value, "N/A")

  return getMarketValueFormatter(currencyCode)
    .formatToParts(amount)
    .map((part) => (part.type === "compact" ? part.value.toUpperCase() : part.value))
    .join("")
}

export function formatAge(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? String(value) : "N/A"
}

export function formatElo(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.round(value).toLocaleString()
    : "N/A"
}

export function getProtectedPlayerProfileHref(playerId: string, isLoggedIn: boolean): Route {
  const profilePath = `/players/${playerId}` as Route
  return isLoggedIn ? profilePath : `/login?callbackUrl=${encodeURIComponent(profilePath)}`
}
