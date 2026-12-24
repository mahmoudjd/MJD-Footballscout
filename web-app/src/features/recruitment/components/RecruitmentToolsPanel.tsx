"use client"

import { useState, type ReactNode } from "react"
import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import { Panel } from "@/components/ui/panel"
import { StatusState } from "@/components/ui/status-state"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FitPanel } from "@/features/recruitment/components/FitPanel"
import { ReplacementPanel } from "@/features/recruitment/components/ReplacementPanel"
import { SearchesPanel } from "@/features/recruitment/components/SearchesPanel"
import { TemplatesPanel } from "@/features/recruitment/components/TemplatesPanel"
import {
  useRecruitmentWorkspace,
  useRecruitmentWorkspaceMutation,
} from "@/features/recruitment/hooks/useRecruitmentPipeline"
import { useToast } from "@/lib/hooks/useToast"
import type { PlayerType } from "@/lib/types/player"
import type {
  RecruitmentCandidateType,
  RecruitmentWorkspaceInputType,
} from "@/lib/types/recruitment"

type ToolTab = "pipeline" | "templates" | "replacements" | "searches" | "fit"
const tabs: Array<{ id: ToolTab; label: string }> = [
  { id: "pipeline", label: "Pipeline" },
  { id: "templates", label: "Scouting Templates" },
  { id: "replacements", label: "Replacement Planner" },
  { id: "searches", label: "Saved Searches & Alerts" },
  { id: "fit", label: "Fit Score" },
]

export function RecruitmentToolsPanel({
  children,
  players,
  candidates,
}: {
  children: ReactNode
  players: PlayerType[]
  candidates: RecruitmentCandidateType[]
}) {
  const [tab, setTab] = useState<ToolTab>("pipeline")
  const query = useRecruitmentWorkspace(tab !== "pipeline")
  const mutation = useRecruitmentWorkspaceMutation()
  const toast = useToast()
  const workspace = query.data
  const save = (changes: Partial<RecruitmentWorkspaceInputType>, message: string) =>
    mutation.mutate(changes, {
      onSuccess: () => toast.success(message),
      onError: () => toast.error("Recruitment workspace could not be saved"),
    })

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(value as ToolTab)}>
      <TabsList className="w-full" aria-label="Recruitment intelligence tools">
        {tabs.map((item) => (
          <TabsTrigger key={item.id} value={item.id}>
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="pipeline" forceMount className="space-y-6 data-[state=inactive]:hidden">
        {children}
      </TabsContent>
      {tab !== "pipeline" ? (
        <Panel spacing="none" className="mt-4 overflow-hidden">
          {query.isLoading ? (
            <LoadingSkeleton layout="summary" label="Loading recruitment tools…" />
          ) : !workspace ? (
            <StatusState tone="error" title="Recruitment tools could not be loaded" />
          ) : (
            <>
              <TabsContent value="templates" className="m-0 p-4 sm:p-6">
                <TemplatesPanel
                  templates={workspace.templates}
                  onSave={(templates) => save({ templates }, "Scouting templates updated")}
                />
              </TabsContent>
              <TabsContent value="replacements" className="m-0 p-4 sm:p-6">
                <ReplacementPanel
                  players={players}
                  plans={workspace.replacementPlans}
                  onSave={(replacementPlans) =>
                    save({ replacementPlans }, "Replacement plan updated")
                  }
                />
              </TabsContent>
              <TabsContent value="searches" className="m-0 p-4 sm:p-6">
                <SearchesPanel
                  players={players}
                  searches={workspace.savedSearches}
                  onSave={(savedSearches) => save({ savedSearches }, "Saved searches updated")}
                />
              </TabsContent>
              <TabsContent value="fit" className="m-0 p-4 sm:p-6">
                <FitPanel
                  players={players}
                  candidates={candidates}
                  profiles={workspace.fitProfiles}
                  onSave={(fitProfiles) => save({ fitProfiles }, "Fit profile updated")}
                />
              </TabsContent>
            </>
          )}
        </Panel>
      ) : null}
    </Tabs>
  )
}
