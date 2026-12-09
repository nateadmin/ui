"use client"

import * as React from "react"
import { ChevronDownIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/*
 * StatStrip: the collapsible metric bar above a list (owner, 11/25/2026). Closed, it is one thin row
 * with each title and value side by side, so it takes almost no height; open, each number is a tile.
 * Clicking the bar or the tiny arrow at its top right folds it. It starts closed.
 *
 * Every metric sits in its own box in both states (owner, 12/09/2026): the same tinted background the
 * tiles have when the bar is open.
 *
 * How many go on a row comes from how wide the content is (owner, 12/09/2026): the bar measures its
 * widest metric and puts as many columns on a row as fit at that width, so four small counts share one
 * row and six wide dollar figures take two. The columns stay even, and when the metrics need more than
 * one row the rows are balanced (five metrics that fit four to a row become three and two). This
 * replaces the fixed "never more than three to a row" (12/02/2026).
 *
 * A number with `onClick` opens the rows behind it (owner, 11/27/2026: every aggregate on a report
 * is clickable): it is a button in the row and in the tiles, and clicking it never folds the bar.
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

function ClosedBody({ item }: { item: StatStripItem }) {
  return (
    <>
      <span className="text-muted-foreground min-w-0 truncate">{item.label}</span>
      <span className="font-semibold tabular-nums">{item.value}</span>
      {item.count ? <span className="text-muted-foreground text-xs">({item.count.toLocaleString("en-US")})</span> : null}
    </>
  )
}

function OpenBody({ item }: { item: StatStripItem }) {
  return (
    <>
      <p className="text-muted-foreground m-0 truncate text-xs font-medium">{item.label}</p>
      <p className="m-0 mt-1 truncate text-xl font-semibold tabular-nums md:text-2xl">
        {item.value}
        <Count value={item.count} />
      </p>
    </>
  )
}

const CLOSED_CELL = "bg-muted/30 inline-flex min-w-0 items-baseline gap-1.5 overflow-hidden rounded-md px-2.5 py-1 whitespace-nowrap"
const OPEN_CELL = "bg-muted/30 min-w-0 rounded-lg px-3 py-2"

/**
 * The most columns that fit, then evened out over the rows that takes. `widest` is the natural width
 * of the widest metric in the state being shown, `room` the width the grid has, `gap` the space
 * between columns.
 */
function columnsFor(count: number, widest: number, room: number, gap: number) {
  if (count <= 1 || widest <= 0 || room <= 0) return Math.max(1, count)
  const fit = Math.max(1, Math.min(count, Math.floor((room + gap) / (widest + gap))))
  const rows = Math.ceil(count / fit)
  return Math.ceil(count / rows)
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

  // Columns from the content: a hidden copy of the metrics at their natural width gives the widest one,
  // and the grid's own width gives the room. Until the first measure the bar uses the old fixed steps.
  const grid = React.useRef<HTMLDivElement>(null)
  const ruler = React.useRef<HTMLDivElement>(null)
  const [columns, setColumns] = React.useState<number | null>(null)
  const gap = open ? 12 : 6
  React.useLayoutEffect(() => {
    const g = grid.current
    const r = ruler.current
    if (!g || !r) return
    const measure = () => {
      const style = getComputedStyle(g)
      const room = g.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      let widest = 0
      for (const child of Array.from(r.children)) widest = Math.max(widest, Math.ceil(child.getBoundingClientRect().width))
      if (room <= 0 || widest <= 0) return
      setColumns(columnsFor(r.children.length, widest, room, gap))
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(g)
    observer.observe(r)
    return () => observer.disconnect()
  }, [open, gap, items])

  const gridStyle = columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined
  const fallback = columns ? "" : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3"

  return (
    <section
      aria-label={ariaLabel}
      data-slot="stat-strip"
      data-state={open ? "open" : "closed"}
      data-columns={columns ?? undefined}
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
      {/* The ruler: every metric at its natural width, in the type of the state on screen. Never seen or read. */}
      <div ref={ruler} aria-hidden="true" data-slot="stat-strip-ruler" className="pointer-events-none invisible absolute top-0 left-0 flex h-0 w-max overflow-hidden">
        {items.map((item) =>
          open ? (
            <div key={item.key} className={cn(OPEN_CELL, "w-max shrink-0 whitespace-nowrap")}>
              <OpenBody item={item} />
            </div>
          ) : (
            <span key={item.key} className={cn(CLOSED_CELL, "w-max shrink-0 text-[13px]")}>
              <ClosedBody item={item} />
            </span>
          ),
        )}
      </div>
      {open ? (
        <div
          ref={grid}
          data-slot="stat-strip-grid"
          style={gridStyle}
          className={cn("grid cursor-pointer gap-3 p-2 pr-8", fallback)}
          onClick={() => setOpen(false)}
        >
          {items.map((item) =>
            item.onClick ? (
              <button
                key={item.key}
                type="button"
                data-slot="stat-strip-item"
                onClick={pick(item)}
                className={cn(OPEN_CELL, "hover:bg-muted/60 cursor-pointer text-left outline-none sf-focus")}
              >
                <OpenBody item={item} />
              </button>
            ) : (
              <div key={item.key} data-slot="stat-strip-item" className={OPEN_CELL}>
                <OpenBody item={item} />
              </div>
            ),
          )}
        </div>
      ) : (
        <div
          ref={grid}
          data-slot="stat-strip-grid"
          role="button"
          tabIndex={0}
          onClick={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              setOpen(true)
            }
          }}
          style={gridStyle}
          // Even columns, so a bar that needs two rows is two rows of aligned boxes (owner, 11/30/2026), never a
          // ragged wrap, and each box clips its own text, so two numbers never run into each other (12/02/2026).
          className={cn("grid cursor-pointer gap-1.5 p-1.5 pr-8 text-[13px] outline-none", fallback)}
        >
          {items.map((item) =>
            item.onClick ? (
              <button
                key={item.key}
                type="button"
                data-slot="stat-strip-item"
                onClick={pick(item)}
                onKeyDown={(e) => e.stopPropagation()}
                className={cn(CLOSED_CELL, "hover:bg-muted/60 cursor-pointer outline-none sf-focus")}
              >
                <ClosedBody item={item} />
              </button>
            ) : (
              <span key={item.key} data-slot="stat-strip-item" className={CLOSED_CELL}>
                <ClosedBody item={item} />
              </span>
            ),
          )}
        </div>
      )}
    </section>
  )
}

export { StatStrip, columnsFor }
export type { StatStripItem }
