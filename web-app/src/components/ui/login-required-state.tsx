import { OutlineIcons } from "@/components/icons/outline-icons"
import { ActionLink } from "@/components/ui/action-link"
import { PageState } from "@/components/ui/page-state"

interface LoginRequiredStateProps {
  callbackUrl: string
  title?: string
  description?: string
  buttonLabel?: string
  className?: string
}

export function LoginRequiredState({
  callbackUrl,
  title = "Sign in to continue",
  description = "Sign in to manage your watchlists, squads and recruitment.",
  buttonLabel = "Sign in",
  className,
}: LoginRequiredStateProps) {
  return (
    <PageState
      icon={OutlineIcons.LockClosedIcon}
      title={title}
      description={description}
      className={className}
      action={
        <ActionLink
          href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          size="md"
          fullWidth={false}
        >
          {buttonLabel}
          <OutlineIcons.ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
        </ActionLink>
      }
    />
  )
}
