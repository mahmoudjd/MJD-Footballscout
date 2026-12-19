"use client"
import { Input } from "@/components/ui/input"
import { useEffect, useRef } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { OutlineIcons } from "@/components/icons/outline-icons"
import {
  desktopNavLinks,
  isNavPathActive,
  resolveNavHref,
} from "@/components/layout/header/nav-links"
import { useSession, signOut } from "next-auth/react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { buttonVariants } from "@/components/ui/button"
import { appShellWidthClassName } from "@/components/ui/page-container"
import { cn } from "@/lib/cn"

/** Shield mark with pitch lines (docs/web-design-v2). */
export const BrandMark = ({ className }: { className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 42 46" fill="none" className={className}>
    <path fill="currentColor" d="M1 5 21 0l20 5v16q0 15-20 25Q1 36 1 21Z" />
    <g fill="none" stroke="white" strokeWidth="2.25">
      <path d="M7 10 21 6l14 4M7 17l14-4 14 4v5q0 9-14 17Q7 31 7 22ZM21 13v26" />
      <circle cx="21" cy="24" r="5" />
    </g>
  </svg>
)

const toolIconClassName =
  "inline-flex h-10 w-10 items-center justify-center rounded-full text-emerald-950 transition-colors hover:bg-emerald-50 focus-visible:outline-3 focus-visible:outline-[#3888fa]"

const Header = () => {
  const search = useRef<HTMLInputElement>(null)
  const pathname = usePathname()
  const router = useRouter()
  const { status, data: session } = useSession()
  const isAuthed = status === "authenticated"
  const userName = session?.user?.name || "Account"
  const userInitials =
    userName
      .split(/\s+/)
      .map((part) => part.charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase() || "A"
  const userRole = session?.user?.role === "admin" ? "Admin" : "User"

  // ⌘K / Ctrl+K opens the player search, as in the design.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        if (search.current?.offsetWidth) search.current.focus()
        else router.push("/search")
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [router])

  return (
    <header className="sticky top-0 z-50 w-full border-b border-stone-200 bg-white text-emerald-950">
      <div
        className={cn(
          "mx-auto flex h-16 w-full items-center gap-6 px-4 sm:px-6 lg:h-[78px] lg:px-8 xl:gap-14",
          appShellWidthClassName,
        )}
      >
        <Link
          href="/"
          aria-label="MJD Football Scout"
          className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-3 focus-visible:outline-[#3888fa]"
        >
          <BrandMark className="h-[34px] w-8 text-emerald-700 lg:h-[39px] lg:w-9" />
          <span className="font-display text-[26px] leading-none font-bold tracking-[-0.04em] whitespace-nowrap uppercase lg:text-[30px]">
            MJD<span className="text-emerald-700"> Scout</span>
          </span>
        </Link>

        <nav aria-label="Sections" className="hidden h-full items-stretch gap-5 lg:flex xl:gap-8">
          {desktopNavLinks(isAuthed).map((link) => {
            const active = isNavPathActive(pathname, link.href)
            return (
              <Link
                key={link.href}
                href={resolveNavHref(link, isAuthed)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex items-center text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-3 focus-visible:outline-[#3888fa]",
                  active
                    ? "text-emerald-600 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-emerald-600"
                    : "text-stone-600 hover:text-emerald-600",
                )}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 lg:gap-3.5">
          {isAuthed ? (
            <>
              <form
                role="search"
                action="/search"
                className="hidden h-[43px] w-[clamp(190px,17vw,265px)] items-center gap-2 rounded-full bg-stone-50 px-4 text-[13px] text-stone-500 focus-within:ring-2 focus-within:ring-emerald-600 xl:flex"
              >
                <button
                  aria-label="Search players"
                  type="submit"
                  className="flex h-10 w-7 shrink-0 items-center"
                >
                  <OutlineIcons.MagnifyingGlassIcon className="size-5" aria-hidden="true" />
                </button>
                <Input
                  ref={search}
                  name="query"
                  type="search"
                  autoComplete="off"
                  placeholder="Search players…"
                  aria-label="Search players"
                  className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[13px] focus-visible:ring-0 sm:text-[13px]"
                />
                <kbd className="font-sans text-[11px]">⌘ K</kbd>
              </form>
              <Link
                href="/search"
                aria-label="Search players"
                className={cn(toolIconClassName, "xl:hidden")}
              >
                <OutlineIcons.MagnifyingGlassIcon
                  className="h-[22px] w-[22px]"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/help"
                aria-label="Help"
                className={cn(toolIconClassName, "hidden sm:inline-flex")}
              >
                <OutlineIcons.QuestionMarkCircleIcon
                  className="h-[22px] w-[22px]"
                  aria-hidden="true"
                />
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`${userName} • My account`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-[13px] font-bold text-emerald-800 transition-colors hover:bg-emerald-200 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#3888fa]"
                  >
                    {userInitials}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>{userName}</DropdownMenuLabel>
                  <DropdownMenuLabel className="pt-0">{userRole}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile" prefetch={false}>
                      My account
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    tone="danger"
                    onSelect={(event) => {
                      event.preventDefault()
                      signOut({ callbackUrl: "/" })
                    }}
                  >
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Link href="/login" className={buttonVariants({ size: "md" })}>
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

export default Header
