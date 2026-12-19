import type { Metadata } from "next"
import { SearchPageView } from "@/features/search/components/SearchPageView"

export const metadata: Metadata = {
  title: "Search Players",
  description: "Find player profiles and refresh football data on demand.",
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string | string[] }>
}) {
  const { query } = await searchParams
  const initialQuery = typeof query === "string" ? query.trim() : ""
  return <SearchPageView key={initialQuery} initialQuery={initialQuery} />
}
