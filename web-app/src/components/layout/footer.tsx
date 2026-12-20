import Link from "next/link"
import { footerLinks, navLinkShortLabel } from "@/components/layout/header/nav-links"
import { appShellWidthClassName } from "@/components/ui/page-container"
import { cn } from "@/lib/cn"

/** On smaller screens the same links live in the More tab. */
export function Footer() {
  return (
    <footer
      className={cn(
        "mx-auto hidden w-full flex-wrap items-center gap-x-[18px] gap-y-3 border-t border-stone-200 px-8 py-[30px] text-xs font-medium text-stone-500 lg:flex",
        appShellWidthClassName,
      )}
    >
      <p className="mr-auto">&copy; {new Date().getFullYear()} MJD Football Scout</p>
      <nav aria-label="Footer" className="contents">
        {footerLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-[#3888fa]"
          >
            {navLinkShortLabel(item)}
          </Link>
        ))}
      </nav>
    </footer>
  )
}
