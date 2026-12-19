import { OutlineIcons } from "@/components/icons/outline-icons"
import { ActionLink } from "@/components/ui/action-link"
import { PageContainer } from "@/components/ui/page-container"
import { PageState } from "@/components/ui/page-state"

export default function GlobalNotFound() {
  return (
    <PageContainer size="wide">
      <PageState
        icon={OutlineIcons.MapIcon}
        title="Page not found"
        description="This page may have moved. Check the address or return to the overview."
        action={
          <ActionLink href="/" size="md" fullWidth={false}>
            Back to overview
            <OutlineIcons.ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
          </ActionLink>
        }
      />
    </PageContainer>
  )
}
