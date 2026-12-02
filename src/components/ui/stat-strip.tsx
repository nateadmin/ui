"use client"

import * as React from "react"
import { ChevronDownIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/*
 * StatStrip: the headline numbers above a list (owner, 11/25/2026). Closed, it is one thin row with
 * each title and value side by side, so it takes almost no height; open, each number is a tile.
 * Clicking the row or the tiny arrow at its top right folds it. It starts closed. Closed, the numbers
 * sit in the same even columns as the tiles, so the two states line up.
 *
 * A number with `onClick` opens the rows behind it (owner, 11/27/2026: every aggregate on a report
 * is clickable): it is a button in the row and in the tiles, and clicking it never folds the strip.
 */

type StatStripItem = {
  key: string
  label: string
  value: React.ReactNode
  /** Shown in gray after the value, for example how many rows made it. */
  count?: number
  /** Opens the rows behind the number. The number reads as a link and the strip stays as it is. */
  onClick?: () => void
}

function Count({ value }: { value?: number }) {
  if (!value) return null
  return <span className="text-muted-foreground ml-1 text-sm font-normal">({value.toLocaleString("en-US")})</span>
}

function StatStrip({
  items,
  open: openProp,
  onOpenChange,
  defaultOpen = false,
  "aria-label": ariaLabel = "Metrics",
  className,
}: {
  items: StatStripItem[]
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultOpen?: boolean
  "aria-label"?: string
  className?: string
}) {
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen)
  const open = openProp ?? ownOpen
  const setOpen = (next: boolean) => {
    if (openProp == null) setOwnOpen(next)
    onOpenChange?.(next)
  }
  const pick = (item: StatStripItem) => (event: React.SyntheticEvent) => {
    event.stopPropagation()
    item.onClick?.()
  }
  return (
    <section
      aria-label={ariaLabel}
      data-slot="stat-strip"
      data-state={open ? "open" : "closed"}
      className={cn("bg-card text-card-foreground relative rounded-xl border", className)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Collapse metrics" : "Expand metrics"}
        onClick={() => setOpen(!open)}
        className="text-muted-foreground hover:text-foreground absolute top-1.5 right-1.5 z-10 flex size-5 cursor-pointer items-center justify-center rounded outline-none sf-focus"
      >
        <ChevronDownIcon aria-hidden="true" className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        <div
          className="grid cursor-pointer grid-cols-1 gap-2 p-2 sm:grid-cols-2 md:grid-cols-3 md:gap-3"
          onClick={() => setOpen(false)}
        >
          {items.map((item) =>
            item.onClick ? (
              <button
                key={item.key}
                type="button"
                onClick={pick(item)}
                className="bg-muted/30 hover:bg-muted/60 cursor-pointer rounded-lg px-3 py-2 text-left outline-none sf-focus"
              >
                <p className="text-muted-foreground m-0 text-xs font-medium">{item.label}</p>
                <p className="m-0 mt-1 text-xl font-semibold tabular-nums md:text-2xl">
                  {item.value}
                  <Count value={item.count} />
                </p>
              </button>
            ) : (
              <div key={item.key} className="bg-muted/30 rounded-lg px-3 py-2">
                <p className="text-muted-foreground m-0 text-xs font-medium">{item.label}</p>
                <p className="m-0 mt-1 text-xl font-semibold tabular-nums md:text-2xl">
                  {item.value}
                  <Count value={item.count} />
                </p>
              </div>
            ),
          )}
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              setOpen(true)
            }
          }}
          // The same columns as the open tiles, so a strip that closes onto three rows is three rows of aligned
          // columns (owner, 11/30/2026), never a ragged wrap. Never more than three to a row, and each cell
          // clips its own text, so two numbers never run into each other (owner, 12/02/2026).
          className="grid cursor-pointer grid-cols-1 gap-x-6 gap-y-1 px-3 py-1.5 pr-8 text-[13px] outline-none sm:grid-cols-2 md:grid-cols-3"
        >
          {items.map((item) =>
            item.onClick ? (
              <button
                key={item.key}
                type="button"
                onClick={pick(item)}
                onKeyDown={(e) => e.stopPropagation()}
                className="inline-flex min-w-0 cursor-pointer items-baseline gap-1.5 overflow-hidden rounded whitespace-nowrap outline-none hover:underline sf-focus"
              >
                <span className="text-muted-foreground min-w-0 truncate">{item.label}</span>
                <span className="font-semibold tabular-nums">{item.value}</span>
                {item.count ? <span className="text-muted-foreground text-xs">({item.count.toLocaleString("en-US")})</span> : null}
              </button>
            ) : (
              <span key={item.key} className="inline-flex min-w-0 items-baseline gap-1.5 overflow-hidden whitespace-nowrap">
                <span className="text-muted-foreground min-w-0 truncate">{item.label}</span>
                <span className="font-semibold tabular-nums">{item.value}</span>
                {item.count ? <span className="text-muted-foreground text-xs">({item.count.toLocaleString("en-US")})</span> : null}
              </span>
            ),
          )}
        </div>
      )}
    </section>
  )
}

export { StatStrip }
export type { StatStripItem }
