"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { OutlineIcons } from "@/components/icons/outline-icons"
import {
  footerLinks,
  isNavPathActive,
  mobileMoreLinks,
  mobileTabLinks,
  navLinkShortLabel,
  resolveNavHref,
} from "@/components/layout/header/nav-links"
import { cn } from "@/lib/cn"

/* docs/web-design-v2 `.mobile`: flat bar, active tab gets a green top rule. */
const tabClassName =
  "inline-flex h-(--mobile-tab-height) min-w-0 flex-1 touch-manipulation flex-col items-center justify-center gap-[3px] text-[11px] font-semibold transition-colors focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[#3888fa]"

const tabActiveClassName = "text-emerald-600 shadow-[inset_0_3px_0_var(--color-emerald-600)]"

const tabIdleClassName = "text-stone-500 hover:text-emerald-950"

/** Keep More highlighted on its workspace, support and account pages. */
const accountRoutes = ["/profile", "/login", "/signup", "/forgot-password", "/reset-password"]

const moreRoutes = [
  ...[...mobileMoreLinks, ...footerLinks].map((link) => link.href),
  ...accountRoutes,
]

export function MobileTabBar() {
  const pathname = usePathname()
  const { status } = useSession()
  const moreActive = moreRoutes.some((route) => isNavPathActive(pathname, route))

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <nav aria-label="Primary" className="mx-auto flex w-full max-w-xl items-stretch">
        {mobileTabLinks.map((tab) => {
          const Icon = OutlineIcons[tab.icon]
          const isCurrent = isNavPathActive(pathname, tab.href)
          const isActive = isCurrent || (tab.href === "/more" && moreActive)
          return (
            <Link
              key={tab.href}
              href={resolveNavHref(tab, status === "authenticated")}
              prefetch={false}
              aria-current={isCurrent ? "page" : isActive ? "location" : undefined}
              className={cn(tabClassName, isActive ? tabActiveClassName : tabIdleClassName)}
            >
              <Icon className="h-[21px] w-[21px]" aria-hidden="true" />
              <span className="truncate">{navLinkShortLabel(tab)}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
