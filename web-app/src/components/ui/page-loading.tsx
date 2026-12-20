import { PageContainer } from "@/components/ui/page-container"
import { Panel } from "@/components/ui/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { LoadingSkeleton } from "@/components/ui/loading-skeleton"

interface PageLoadingProps {
  label?: string
  layout?: "page" | "auth" | "account" | "compare"
}

export function PageLoading({ label = "Loading page", layout = "page" }: PageLoadingProps) {
  if (layout === "auth") {
    return (
      <div className="mx-auto my-[4vh] grid w-[calc(100%-2rem)] max-w-[940px] overflow-hidden rounded-[20px] border border-stone-200 md:grid-cols-[40%_60%] lg:grid-cols-2">
        <Skeleton className="hidden min-h-[510px] rounded-none md:block" />
        <div className="grid content-center gap-5 p-[clamp(22px,4vw,55px)]">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-4" />
          <LoadingSkeleton layout="form" label={label} />
        </div>
      </div>
    )
  }
  return (
    <PageContainer size={layout === "account" ? "narrow" : "wide"} className="space-y-6">
      <Skeleton className="h-10 w-56 max-w-full" />
      <Skeleton className="h-4 w-full max-w-sm" />
      <Panel>
        <LoadingSkeleton
          label={label}
          layout={layout === "account" ? "form" : layout === "compare" ? "players" : "list"}
        />
      </Panel>
    </PageContainer>
  )
}
