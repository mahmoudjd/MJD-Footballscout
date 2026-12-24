function detectUnitMultiplier(input: unknown) {
    if (input === null || input === undefined) return 1;

    const unitTokens = String(input)
        .toLowerCase()
        .replace(/[0-9.,'’`+\-_/]/g, " ")
        .replace(/[€$£¥]/g, " ")
        .split(/\s+/)
        .filter(Boolean);

    if (unitTokens.some((token) =>
        token === "mrd" ||
        token === "bn" ||
        token === "b" ||
        token.startsWith("billion") ||
        token.startsWith("milliard"),
    )) {
        return 1_000_000_000;
    }

    if (unitTokens.some((token) =>
        token === "m" ||
        token === "mio" ||
        token.startsWith("million"),
    )) {
        return 1_000_000;
    }

    if (unitTokens.some((token) =>
        token === "k" ||
        token === "tsd" ||
        token === "th" ||
        token.startsWith("thousand") ||
        token.startsWith("tausend"),
    )) {
        return 1_000;
    }

    return 1;
}

function extractNumberPart(input: string) {
    const matched = input.match(/[-+]?\d[\d.,'’`\s]*/);
    return matched ? matched[0] : "";
}

function normalizeNumberString(input: string) {
    let normalized = input
        .trim()
        .replace(/\s+/g, "")
        .replace(/['’`]/g, "");

    if (!normalized) return "";

    const hasComma = normalized.includes(",");
    const hasDot = normalized.includes(".");

    if (hasComma && hasDot) {
        const decimalSeparator = normalized.lastIndexOf(",") > normalized.lastIndexOf(".") ? "," : ".";
        const thousandSeparatorRegex = decimalSeparator === "," ? /\./g : /,/g;
        normalized = normalized.replace(thousandSeparatorRegex, "");
        if (decimalSeparator === ",") normalized = normalized.replace(",", ".");
        return normalized;
    }

    if (hasComma) {
        const parts = normalized.split(",");
        if (parts.length > 2) return parts.join("");
        const [left, right] = parts;
        if (!right) return left;
        if (right.length === 3 && left.length <= 3) return left + right;
        return `${left}.${right}`;
    }

    if (hasDot) {
        const parts = normalized.split(".");
        if (parts.length > 2) return parts.join("");
        const [left, right] = parts;
        if (!right) return left;
        if (right.length === 3 && left.length <= 3) return left + right;
        return `${left}.${right}`;
    }

    return normalized;
}

/** Reads values such as "€1.5m" or "1,5 Mio. €". The unit may also come separately, as in 80 and "million €". */
export function parseCompactCurrency(value: unknown, unitHint?: unknown) {
    if (value === null || value === undefined) return 0;

    const valueUnitMultiplier = detectUnitMultiplier(value);
    const hintUnitMultiplier = detectUnitMultiplier(unitHint);
    const multiplier = valueUnitMultiplier !== 1 ? valueUnitMultiplier : hintUnitMultiplier;

    const amount = typeof value === "number"
        ? value
        : Number(normalizeNumberString(extractNumberPart(String(value)) || String(value)));

    if (!Number.isFinite(amount)) return 0;
    const total = Math.round(amount * multiplier);
    return Math.max(0, total);
}
