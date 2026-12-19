import Link from "next/link"
import { appShellWidthClassName } from "@/components/ui/page-container"
import { cn } from "@/lib/cn"

const footerLinks = [
  { href: "/help", label: "Help" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/cookies", label: "Cookies" },
  { href: "/impressum", label: "Impressum" },
  { href: "/delete-account", label: "Delete account" },
]

/** docs/web-design-v2: one quiet line of links under a hairline. */
export function Footer() {
  return (
    <footer
      className={cn(
        "mx-auto flex w-full flex-wrap items-center gap-x-[18px] gap-y-3 border-t border-stone-200 px-4 pt-[30px] pb-28 text-xs font-medium text-stone-500 sm:px-6 lg:px-8 lg:pb-[30px]",
        appShellWidthClassName,
      )}
    >
      <p className="w-full sm:mr-auto sm:w-auto">
        &copy; {new Date().getFullYear()} MJD Football Scout
      </p>
      <nav aria-label="Footer" className="contents">
        {footerLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-[#3888fa]"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </footer>
  )
}
