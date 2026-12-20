import type { Metadata } from "next"
import Link from "next/link"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { footerLinks } from "@/components/layout/header/nav-links"
import { PageContainer } from "@/components/ui/page-container"
import { Text } from "@/components/ui/text"
import { MoreWorkspaces } from "./more-workspaces"

export const metadata: Metadata = { title: "More" }

export default function MorePage() {
  return (
    <PageContainer className="max-w-xl" spacing="compact">
      <Text as="h1" variant="h1">
        More
      </Text>
      <MoreWorkspaces />
      <nav aria-labelledby="support-heading" className="mt-6 border-t border-stone-200 pt-5">
        <Text as="h2" id="support-heading" variant="overline" tone="muted" className="font-sans">
          Support &amp; legal
        </Text>
        <div className="mt-2 grid grid-cols-2 gap-x-2">
          {footerLinks.map((link) => {
            const Icon = OutlineIcons[link.icon]
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch={false}
                className="flex min-h-12 items-center gap-2 rounded-lg text-[13px] font-medium text-stone-700 hover:text-emerald-700 focus-visible:outline-3 focus-visible:outline-[#3888fa] sm:text-sm"
              >
                <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                {link.label}
              </Link>
            )
          })}
        </div>
      </nav>
      <Text as="p" variant="caption" tone="muted" align="center" className="mt-5 lg:hidden">
        &copy; {new Date().getFullYear()} MJD Football Scout
      </Text>
    </PageContainer>
  )
}
