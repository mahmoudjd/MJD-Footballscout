"use client"

import type { ComponentPropsWithoutRef } from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"
import { cn } from "@/lib/cn"

type TabsProps = ComponentPropsWithoutRef<typeof TabsPrimitive.Root>
type TabsListProps = ComponentPropsWithoutRef<typeof TabsPrimitive.List> & {
  tone?: "default" | "glass"
}
type TabsTriggerProps = ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
  tone?: "default" | "glass"
}
type TabsContentProps = ComponentPropsWithoutRef<typeof TabsPrimitive.Content>

const listToneClasses: Record<NonNullable<TabsListProps["tone"]>, string> = {
  default: "border-stone-200",
  glass: "border-white/30 bg-white/12 text-white backdrop-blur-md",
}

const triggerToneClasses: Record<NonNullable<TabsTriggerProps["tone"]>, string> = {
  default:
    "border-transparent text-stone-500 hover:border-emerald-600 hover:text-emerald-700 data-[state=active]:border-emerald-600 data-[state=active]:text-emerald-700",
  glass:
    "border-transparent text-stone-200 hover:text-white data-[state=active]:border-white data-[state=active]:text-white",
}

export function Tabs({ className, ...props }: TabsProps) {
  return <TabsPrimitive.Root className={cn(className)} {...props} />
}

export function TabsList({ className, tone = "default", ...props }: TabsListProps) {
  return (
    <TabsPrimitive.List
      className={cn(
        "flex items-end gap-6 overflow-x-auto border-b sm:gap-7",
        listToneClasses[tone],
        className,
      )}
      {...props}
    />
  )
}

export function TabsTrigger({
  className,
  tone = "default",
  onMouseDown,
  ...props
}: TabsTriggerProps) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "inline-flex min-h-11 shrink-0 touch-manipulation items-center justify-center gap-2 border-b-[3px] px-0 pt-3 pb-3 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[#3888fa]",
        triggerToneClasses[tone],
        className,
      )}
      onMouseDown={(event) => {
        onMouseDown?.(event)
        // Radix focuses the tab by script on press, which Safari treats as
        // keyboard focus. Focusing first without the ring makes that a no-op.
        if (event.button === 0 && !event.ctrlKey) {
          event.currentTarget.focus({ focusVisible: false })
        }
      }}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: TabsContentProps) {
  return (
    <TabsPrimitive.Content
      className={cn("mt-4 focus-visible:outline-none", className)}
      {...props}
    />
  )
}
