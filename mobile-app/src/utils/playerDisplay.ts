import { PlayerType, SearchPlayerType } from "@/src/data/Types";

type PlayerLike = Partial<PlayerType | SearchPlayerType> | null | undefined;

function normalizeText(value: unknown) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : "";
}

export function safeDecodeURIComponent(value: unknown) {
  const text = normalizeText(value);
  if (!text) return "";
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export function getPlayerDisplayName(player: PlayerLike) {
  if (!player) return "Unknown Player";

  const title = safeDecodeURIComponent(player.title);
  const name = safeDecodeURIComponent(player.name);
  const fullName = safeDecodeURIComponent(player.fullName);

  return title || name || fullName || "Unknown Player";
}

const POSITION_CODES = { forward: "FW", midfielder: "MF", defender: "DF", goalkeeper: "GK", manager: "MGR" };

/** Short form for narrow rows. */
export function positionCode(position?: string) {
  const lower = (position ?? "").toLowerCase();
  return Object.entries(POSITION_CODES).find(([name]) => lower.includes(name))?.[1] ?? "–";
}

const UNITS: Record<string, number> = { k: 1e3, th: 1e3, t: 1e3, m: 1e6, b: 1e9 };

/** The amount in units of the currency, 0 when there is none: "42.5m" is 42500000. */
export function marketValueAmount(value: unknown, currency?: unknown) {
  const digits = String(value ?? "").match(/\d[\d.,]*/)?.[0];
  if (!digits) return 0;
  // A separator in front of exactly three digits groups thousands, any other one is decimal.
  const amount = Number(digits.replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", ".").replace(/\.$/, ""));
  const unit = `${value} ${currency ?? ""}`.toLowerCase().match(/th|[ktmb](?=n|ln|io|ill|\b)/)?.[0] ?? "";
  return (amount || 0) * (UNITS[unit] ?? 1);
}

export function formatMarketValue(value?: string, currency?: string) {
  const amount = marketValueAmount(value, currency);
  if (!amount) return "–";
  const symbol = `${value}${currency ?? ""}`.match(/[€$£]/)?.[0] ?? "";
  const [size, unit] = amount >= 1e9 ? [1e9, "bn"] : amount >= 1e6 ? [1e6, "m"] : amount >= 1e3 ? [1e3, "k"] : [1, ""];
  return `${symbol}${Number((amount / size).toFixed(1))}${unit}`;
}
