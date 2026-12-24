"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useSession } from "next-auth/react"
import { useQuery } from "@tanstack/react-query"
import { getAccountProfile } from "@/features/account/accountApi"
import { DeleteAccountPanel } from "@/features/account/components/DeleteAccountPanel"
import { MfaPanel } from "@/features/account/components/MfaPanel"
import { NotificationPanel } from "@/features/account/components/NotificationPanel"
import { PasswordPanel } from "@/features/account/components/PasswordPanel"
import { ProfilePanel } from "@/features/account/components/ProfilePanel"
import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import { LoginRequiredState } from "@/components/ui/login-required-state"
import { PageContainer } from "@/components/ui/page-container"
import { SectionHeader } from "@/components/ui/section-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { queryKeys } from "@/lib/react-query/query-keys"

const validTabs = new Set(["overview", "security", "danger"])

// Hidden tabs stay mounted: recovery codes are shown only once and must survive a tab change.
const tabContentProps = { forceMount: true, className: "data-[state=inactive]:hidden" } as const

export function AccountProfilePageView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: session, status } = useSession()
  const requestedTab = searchParams.get("tab") || "overview"
  const activeTab = validTabs.has(requestedTab) ? requestedTab : "overview"
  const [name, setName] = useState<string | null>(null)

  const profileQuery = useQuery({
    queryKey: queryKeys.account.profile,
    queryFn: getAccountProfile,
    enabled: status === "authenticated",
  })
  const profile = profileQuery.data
  const savedName = profile?.name ?? session?.user.name ?? ""
  const resolvedName = name ?? savedName
  const displayName = resolvedName.trim() || "Account"
  const provider = profile?.authProvider || "credentials"

  const changeTab = (value: string) => {
    if (!validTabs.has(value) || value === activeTab) return
    router.replace(`/profile?tab=${value}`, { scroll: false })
  }

  if (status === "loading") {
    return (
      <PageContainer size="narrow">
        <LoadingSkeleton layout="form" label="Loading Profile…" />
      </PageContainer>
    )
  }

  if (status !== "authenticated") {
    return (
      <PageContainer size="narrow">
        <LoginRequiredState
          callbackUrl="/profile"
          description="Sign in to manage your profile and security settings."
        />
      </PageContainer>
    )
  }

  if (profileQuery.isError) throw profileQuery.error

  const email = profile?.email || session.user.email || ""

  return (
    <PageContainer size="wide" className="space-y-5">
      <SectionHeader title="Profile & security" description={`${displayName} · ${email}`} />

      <Tabs defaultValue={activeTab} onValueChange={changeTab}>
        <TabsList aria-label="Account sections">
          <TabsTrigger value="overview">My account</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="danger">Danger zone</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" {...tabContentProps}>
          <ProfilePanel
            profile={profile}
            role={profile?.role || session.user.role || ""}
            email={email}
            savedName={savedName}
            name={resolvedName}
            onNameChange={setName}
          />
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <MfaPanel profile={profile} />
            <NotificationPanel profile={profile} />
          </div>
        </TabsContent>
        <TabsContent value="security" {...tabContentProps}>
          <PasswordPanel provider={provider} />
        </TabsContent>
        <TabsContent value="danger" {...tabContentProps}>
          <DeleteAccountPanel provider={provider} />
        </TabsContent>
      </Tabs>
    </PageContainer>
  )
}
