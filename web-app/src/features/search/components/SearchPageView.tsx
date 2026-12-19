import { PlayerSearchPanel } from "@/features/search/components/PlayerSearchPanel"
import { ScrollToTopButton } from "@/components/common/scroll-to-top-button"

export function SearchPageView({ initialQuery }: { initialQuery: string }) {
  return (
    <>
      <PlayerSearchPanel initialQuery={initialQuery} />
      <ScrollToTopButton />
    </>
  )
}
