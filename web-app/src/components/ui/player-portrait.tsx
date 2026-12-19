"use client"
import Image from "next/image"
import { useState } from "react"
import { getPlayerImageSrc } from "@/lib/player-image"
import { cn } from "@/lib/cn"

export function PlayerPortrait({
  image,
  name,
  className,
  sizes,
}: {
  image?: string | null
  name: string
  className: string
  sizes: string
}) {
  const src = getPlayerImageSrc(image)
  const [failed, setFailed] = useState<string>()
  const words = name.trim().split(/\s+/)
  const initials = (words[0]?.[0] ?? "") + (words.length > 1 ? (words.at(-1)?.[0] ?? "") : "")
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-emerald-50 font-semibold text-emerald-800 uppercase",
        className,
      )}
    >
      {src === "/mjd-logo.png" || src === failed || src.startsWith("//") ? (
        initials || "?"
      ) : (
        <Image
          src={src}
          alt=""
          fill
          sizes={sizes}
          onError={() => setFailed(src)}
          className="object-cover object-top motion-safe:transition-transform motion-safe:group-hover:scale-[1.03]"
        />
      )}
    </span>
  )
}
