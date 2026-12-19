import Image from "next/image"
import { cn } from "@/lib/cn"

// The top row of the v2 artwork contains three square, decorative photos.
export function ScoutingPhoto({ column, className }: { column: 0 | 1 | 2; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative overflow-hidden bg-emerald-950", className)}>
      <div className="absolute top-0 left-1/2 aspect-square h-full w-auto min-w-full -translate-x-1/2">
        <Image
          src="/backgrounds/scouting.png"
          alt=""
          width={1536}
          height={1024}
          sizes="1536px"
          loading="eager"
          className="absolute top-0 h-auto w-[300%] max-w-none"
          style={{ left: column * -100 + "%" }}
        />
      </div>
    </div>
  )
}
