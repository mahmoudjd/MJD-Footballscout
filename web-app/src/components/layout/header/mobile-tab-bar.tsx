"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signIn, signOut, useSession } from "next-auth/react"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  isNavPathActive,
  mobileMoreLinks,
  mobileTabLinks,
  navLinkShortLabel,
  resolveNavHref,
} from "@/components/layout/header/nav-links"
import { cn } from "@/lib/cn"

/* docs/web-design-v2 `.mobile`: flat bar, active tab gets a green top rule. */
const tabClassName =
  "inline-flex h-[66px] min-w-0 flex-1 touch-manipulation flex-col items-center justify-center gap-[3px] text-[11px] font-semibold transition-colors focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[#3888fa]"

const tabActiveClassName = "text-emerald-600 shadow-[inset_0_3px_0_var(--color-emerald-600)]"

const tabIdleClassName = "text-stone-500 hover:text-emerald-950"

const sheetLinkClassName =
  "inline-flex min-h-11 touch-manipulation items-center gap-[13px] rounded-[9px] px-3.5 text-sm font-medium text-emerald-950 transition-colors hover:bg-emerald-50 focus-visible:outline-3 focus-visible:outline-[#3888fa]"

/** Account routes are not product navigation, but they still live in the sheet. */
const accountRoutes = ["/profile", "/login", "/signup", "/forgot-password", "/reset-password"]

export function MobileTabBar() {
  const pathname = usePathname()
  const { status, data: session } = useSession()
  const [isMoreOpen, setIsMoreOpen] = useState(false)

  const isAuthenticated = status === "authenticated"
  const userName = session?.user?.name || "Guest"
  const userRole = session?.user?.role === "admin" ? "Admin" : "User"

  const moreActive = useMemo(() => {
    const moreRoutes = [...mobileMoreLinks.map((link) => link.href), ...accountRoutes]
    return moreRoutes.some((route) => isNavPathActive(pathname, route))
  }, [pathname])

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <nav aria-label="Primary" className="mx-auto flex w-full max-w-xl items-stretch">
          {mobileTabLinks.map((tab) => {
            const Icon = OutlineIcons[tab.icon]
            const isActive = isNavPathActive(pathname, tab.href)
            return (
              <Link
                key={tab.href}
                href={resolveNavHref(tab, isAuthenticated)}
                prefetch={false}
                aria-current={isActive ? "page" : undefined}
                className={cn(tabClassName, isActive ? tabActiveClassName : tabIdleClassName)}
              >
                <Icon className="h-[21px] w-[21px]" aria-hidden="true" />
                <span className="truncate">{navLinkShortLabel(tab)}</span>
              </Link>
            )
          })}

          <button
            type="button"
            onClick={() => setIsMoreOpen(true)}
            className={cn(tabClassName, moreActive ? tabActiveClassName : tabIdleClassName)}
            aria-label="Open more actions"
          >
            <OutlineIcons.Bars4Icon className="h-[21px] w-[21px]" aria-hidden="true" />
            <span>More</span>
          </button>
        </nav>
      </div>

      <Dialog open={isMoreOpen} onOpenChange={setIsMoreOpen}>
        <DialogContent
          size="sm"
          className="top-auto bottom-[calc(4.75rem+env(safe-area-inset-bottom))] max-h-[70vh] w-[calc(100%-1rem)] max-w-md -translate-y-0 rounded-xl p-5"
        >
          <DialogHeader>
            <DialogTitle>More</DialogTitle>
            <DialogDescription>Account and other sections</DialogDescription>
          </DialogHeader>

          <div className="mt-4 grid gap-[5px]">
            {mobileMoreLinks.map((link) => {
              const Icon = OutlineIcons[link.icon]
              return (
                <Link
                  key={link.href}
                  href={resolveNavHref(link, isAuthenticated)}
                  prefetch={false}
                  onClick={() => setIsMoreOpen(false)}
                  className={sheetLinkClassName}
                >
                  <Icon className="h-5 w-5 text-stone-500" aria-hidden="true" />
                  {link.label}
                </Link>
              )
            })}

            {isAuthenticated ? (
              <Link
                href="/profile"
                prefetch={false}
                onClick={() => setIsMoreOpen(false)}
                className={sheetLinkClassName}
              >
                <OutlineIcons.Cog6ToothIcon className="h-5 w-5 text-stone-500" aria-hidden="true" />
                My account
              </Link>
            ) : null}

            {isAuthenticated ? (
              <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-3">
                <Text as="p" variant="body" weight="semibold">
                  {userName}
                </Text>
                <Text as="p" variant="caption" tone="muted">
                  {userRole}
                </Text>
              </div>
            ) : (
              <Text
                as="p"
                variant="caption"
                tone="muted"
                className="rounded-xl bg-stone-50 px-3 py-2"
              >
                You are not signed in.
              </Text>
            )}

            {isAuthenticated ? (
              <Button
                type="button"
                variant="outline"
                fullWidth
                className="justify-start text-[#b42230] hover:bg-[#ffe8eb] hover:text-[#b42230]"
                onClick={() => {
                  setIsMoreOpen(false)
                  signOut({ callbackUrl: "/" })
                }}
              >
                Logout
              </Button>
            ) : (
              <Button
                type="button"
                fullWidth
                className="justify-start"
                onClick={() => {
                  setIsMoreOpen(false)
                  signIn(undefined, { callbackUrl: pathname || "/" })
                }}
              >
                Login
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
