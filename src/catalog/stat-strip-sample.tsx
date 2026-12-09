import { useState } from "react"
import { StatStrip, type StatStripItem } from "@/components/ui/stat-strip"

/* Placeholder numbers only: nothing here is a real merchant, sender or dollar figure. */

const counts: StatStripItem[] = [
  { key: "total", label: "Total Senders", value: 8 },
  { key: "mapped", label: "Mapped", value: 6 },
  { key: "needs", label: "Needs Mapping", value: 2 },
  { key: "auto", label: "Auto-Mapped", value: 3 },
]

const money: StatStripItem[] = [
  { key: "funded", label: "Total Funded", value: "$1,234,500", count: 42 },
  { key: "balance", label: "Outstanding Balance", value: "$612,340", count: 31 },
  { key: "collected", label: "Collected This Month", value: "$98,120", count: 118 },
  { key: "default", label: "Default Balance", value: "$162,000", count: 7 },
  { key: "payoff", label: "Paid Off", value: "$455,900", count: 11 },
  { key: "fees", label: "Fees Collected", value: "$18,450", count: 64 },
]

const five: StatStripItem[] = [
  { key: "a", label: "Open", value: 128 },
  { key: "b", label: "Due Today", value: 14 },
  { key: "c", label: "Overdue", value: 9 },
  { key: "d", label: "Waiting on Merchant", value: 23 },
  { key: "e", label: "Closed This Week", value: 57 },
]

const widths = [
  { label: "Full", value: "100%" },
  { label: "900px", value: "900px" },
  { label: "640px", value: "640px" },
  { label: "380px", value: "380px" },
]

/** One bar at a width you pick, so the columns can be watched changing with the room. */
function Sample({ title, items, clickable }: { title: string; items: StatStripItem[]; clickable?: boolean }) {
  const [width, setWidth] = useState("100%")
  const [picked, setPicked] = useState<string | null>(null)
  const shown = clickable ? items.map((item) => ({ ...item, onClick: () => setPicked(item.label) })) : items
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground ml-auto">Width</span>
        {widths.map((w) => (
          <button
            key={w.value}
            type="button"
            aria-pressed={width === w.value}
            onClick={() => setWidth(w.value)}
            className="aria-pressed:bg-muted aria-pressed:text-foreground text-muted-foreground cursor-pointer rounded-md border px-2 py-0.5 text-xs outline-none sf-focus"
          >
            {w.label}
          </button>
        ))}
      </div>
      <div style={{ width, maxWidth: "100%" }}>
        <StatStrip items={shown} aria-label={title} />
      </div>
      {clickable ? <p className="text-muted-foreground m-0 text-xs">{picked ? `Opened: ${picked}` : "Click a number to open the rows behind it."}</p> : null}
    </div>
  )
}

export function StatStripDemo() {
  return (
    <div className="space-y-8 p-4">
      <Sample title="Four small counts" items={counts} />
      <Sample title="Six dollar figures with counts" items={money} />
      <Sample title="Five metrics (balanced rows)" items={five} />
      <Sample title="Clickable numbers" items={counts} clickable />
    </div>
  )
}
