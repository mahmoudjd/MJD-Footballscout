// Pitch green, white and ink, the same palette as web-app/src/app/globals.css.
// The web app has no dark mode; the dark values only exist here.
export default {
  light: {
    background: "#ffffff",
    card: "#ffffff",
    surfaceSoft: "#f5f7f6",
    band: "#f2f7f4",
    tile: "#eef6f1",
    text: "#141a19",
    /** Muted text. */
    notification: "#5e6865",
    border: "#e2e8e5",
    track: "#e2e8e5",
    /** Green for text and icons. */
    tint: "#006c49",
    /** Green for filled buttons; carries `accentText`. */
    accent: "#006c49",
    accentText: "#ffffff",
    badge: "#e3f6eb",
    badgeText: "#006c49",
    danger: "#b42230",
    dangerSoft: "#ffe8eb",
    amber: "#92400e",
    amberSoft: "#fffbeb",
  },
  dark: {
    background: "#0f1413",
    card: "#171d1c",
    surfaceSoft: "#1e2523",
    band: "#17231e",
    tile: "#17251f",
    text: "#e8eeeb",
    notification: "#9aa5a1",
    border: "#2a3330",
    track: "#2a3330",
    tint: "#6fcfa3",
    accent: "#00744f",
    accentText: "#ffffff",
    badge: "#17382b",
    badgeText: "#8fd4b4",
    danger: "#ff98a3",
    dangerSoft: "#3c1b20",
    amber: "#f3c26b",
    amberSoft: "#35290f",
  },
};
