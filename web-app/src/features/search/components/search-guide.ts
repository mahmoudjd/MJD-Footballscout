import type { GuideSection } from "@/components/ui/feature-guide"

export const searchGuideSections: GuideSection[] = [
  {
    id: "type",
    label: "1. Type",
    description: "Start typing a player name to get instant local suggestions.",
    points: [
      "Signed-in users also see matching Transfermarkt players after three characters.",
      "Use at least 3 characters for backend search.",
      "Try full name or short name for better matching.",
    ],
  },
  {
    id: "search",
    label: "2. Search",
    description: "Search the Transfermarkt snapshot and saved players.",
    points: [
      "Click Search or press Enter to include PlayerElo when configured.",
      "If you are not logged in, you will be redirected to login first.",
      "If you have no exact saved match, Search checks TheSportsDB and can use other configured providers.",
    ],
  },
  {
    id: "review",
    label: "3. Review",
    description: "Use the result list to open profiles and continue scouting.",
    points: [
      "Open Stats & honours to check recorded matches, awards and attributes. MJD Elo is our results-based score out of 100.",
      "The year next to Transfermarkt is the last season recorded in the dataset.",
      "Choose Save to add a player, or Show profile to open a saved player.",
    ],
  },
]
