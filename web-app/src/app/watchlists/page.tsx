import type { Metadata } from "next"
import { WatchlistsPageView } from "@/features/watchlists/components/WatchlistsPageView"

export const metadata: Metadata = {
  title: "Watchlists",
  description: "Organize scouting targets into focused watchlist boards.",
}

export default async function WatchlistsPage({
  searchParams,
}: {
  searchParams: Promise<{ list?: string | string[] }>
}) {
  const { list } = await searchParams
  const initialList = typeof list === "string" ? list : ""
  return <WatchlistsPageView key={initialList} initialList={initialList} />
}
