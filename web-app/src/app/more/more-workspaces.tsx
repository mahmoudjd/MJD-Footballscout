"use client"

import Link from "next/link"
import { signOut, useSession } from "next-auth/react"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { mobileMoreLinks, resolveNavHref } from "@/components/layout/header/nav-links"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export function MoreWorkspaces() {
  const { status, data: session } = useSession()

  if (status === "loading") {
    return (
      <div role="status" aria-label="Loading workspaces" className="mt-5 grid grid-cols-3 gap-2">
        {mobileMoreLinks.map((link) => (
          <Skeleton key={link.href} className="h-24 rounded-xl" />
        ))}
      </div>
    )
  }

  return (
    <>
      <nav aria-label="Workspaces" className="mt-5 grid grid-cols-3 gap-2">
        {mobileMoreLinks.map((link) => {
          const Icon = OutlineIcons[link.icon]
          return (
            <Link
              key={link.href}
              href={resolveNavHref(link, status === "authenticated")}
              prefetch={false}
              className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl bg-emerald-50 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 focus-visible:outline-3 focus-visible:outline-[#3888fa] sm:text-sm"
            >
              <Icon className="size-6 text-emerald-700" aria-hidden="true" />
              {link.label}
            </Link>
          )
        })}
      </nav>
      {session?.user && (
        <div className="mt-5 flex items-center justify-between gap-3">
          <Link
            href="/profile"
            prefetch={false}
            className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg text-sm font-semibold hover:text-emerald-700 focus-visible:outline-3 focus-visible:outline-[#3888fa]"
          >
            <OutlineIcons.Cog6ToothIcon
              className="size-5 shrink-0 text-stone-500"
              aria-hidden="true"
            />
            <span className="min-w-0">
              My account
              <span className="block truncate text-xs font-medium text-stone-500">
                {session.user.name || "Account"} ·{" "}
                {session.user.role === "admin" ? "Admin" : "User"}
              </span>
            </span>
          </Link>
          <Button
            variant="outline"
            className="min-h-11 text-[#b42230] hover:bg-[#ffe8eb] hover:text-[#b42230]"
            onClick={() => signOut({ callbackUrl: "/" })}
          >
            Logout
          </Button>
        </div>
      )}
    </>
  )
}
