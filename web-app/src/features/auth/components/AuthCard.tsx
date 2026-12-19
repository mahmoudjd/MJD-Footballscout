import Image from "next/image"
import type { PropsWithChildren } from "react"
import { Text } from "@/components/ui/text"
import { cn } from "@/lib/cn"

interface AuthCardProps extends PropsWithChildren {
  title: string
  description: string
  className?: string
}

/** v2 `.authbox`: photo on the left from md, form column on the right. */
export function AuthCard({ title, description, className, children }: AuthCardProps) {
  return (
    <section
      className={cn(
        "mx-auto my-[4vh] grid w-[calc(100%-2rem)] max-w-[940px] overflow-hidden rounded-[20px] bg-white shadow-[0_16px_65px_#1116220d] md:grid-cols-[40%_60%] lg:grid-cols-2",
        className,
      )}
    >
      <div className="relative hidden min-h-[510px] md:block" aria-hidden="true">
        <Image
          src="/backgrounds/7.jpg"
          alt=""
          fill
          sizes="(min-width: 1024px) 470px, 40vw"
          className="object-cover object-[76%_10%]"
        />
      </div>
      <div className="grid content-center p-[clamp(22px,4vw,55px)]">
        <header className="mb-6">
          <Text as="p" variant="overline" tone="muted">
            MJD Football Scout
          </Text>
          <Text as="h1" variant="h1" className="mt-2">
            {title}
          </Text>
          <Text as="p" variant="body" tone="muted" className="mt-2">
            {description}
          </Text>
        </header>
        {children}
      </div>
    </section>
  )
}
