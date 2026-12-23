"use client"

import type { Route } from "next"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/cn"

const legalLinks: { href: Route; label: string }[] = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/cookies", label: "Cookies" },
  { href: "/impressum", label: "Impressum" },
  { href: "/delete-account", label: "Delete account" },
]

export function LegalTabs() {
  const pathname = usePathname()
  return (
    <nav aria-label="Legal" className="flex gap-[26px] overflow-x-auto border-b border-stone-200">
      {legalLinks.map((link) => {
        const active = pathname === link.href
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 shrink-0 items-center border-b-[3px] pt-3 pb-3 text-sm font-semibold whitespace-nowrap focus-visible:outline-3 focus-visible:outline-[#3888fa]",
              active
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-stone-500 hover:border-emerald-600 hover:text-emerald-700",
            )}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
