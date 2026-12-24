"use client"
import Image from "next/image"
import { useState } from "react"
import { getPlayerImageSrc, isTransfermarktPortrait, isWikimediaPhoto } from "@/lib/player-image"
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
  const showInitials = src === "/mjd-logo.png" || src === failed || src.startsWith("//")
  const words = name.trim().split(/\s+/)
  const initials = (words[0]?.[0] ?? "") + (words.length > 1 ? (words.at(-1)?.[0] ?? "") : "")
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden font-semibold text-emerald-800 uppercase",
        isTransfermarktPortrait(src) ? "aspect-[146/191]" : "aspect-square",
        showInitials ? "bg-emerald-50" : "bg-stone-100",
        className,
      )}
    >
      {showInitials ? (
        initials || "?"
      ) : (
        <Image
          src={src}
          alt=""
          fill
          sizes={sizes}
          onError={() => setFailed(src)}
          className={
            isWikimediaPhoto(src) ? "object-cover object-top" : "object-contain object-center"
          }
        />
      )}
    </span>
  )
}
