import type { TextStyle } from "react-native";

/** Loaded in src/app/_layout.tsx. */
export const fonts = {
  regular: "Archivo_400Regular",
  medium: "Archivo_500Medium",
  semibold: "Archivo_600SemiBold",
  bold: "Archivo_700Bold",
  display: "BarlowCondensed_700Bold",
} as const;

/** 4pt spacing scale. */
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

/** badge · row portrait · button, input and chip · card · sheet */
export const radius = { xs: 5, sm: 8, md: 9, lg: 12, sheet: 22, pill: 999 } as const;

export const typography = {
  h1: { fontFamily: fonts.display, fontSize: 38, lineHeight: 42, letterSpacing: -0.6, textTransform: "uppercase" },
  h2: { fontFamily: fonts.display, fontSize: 27, lineHeight: 30, letterSpacing: -0.43, textTransform: "uppercase" },
  number: { fontFamily: fonts.display, fontSize: 30, lineHeight: 33, letterSpacing: -0.48 },
  rowTitle: { fontSize: 16, fontWeight: "600", lineHeight: 21 },
  label: { fontSize: 14, fontWeight: "600", lineHeight: 19 },
  small: { fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

/** Tabular figures so numbers line up column to column. */
export const numeric = { fontVariant: ["tabular-nums"] } satisfies TextStyle;
