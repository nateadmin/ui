"use client"

import * as React from "react"
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, MinusIcon, MoreVerticalIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTextWidth } from "@/lib/text-width"
import { Button } from "@/components/ui/button"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/components/ui/context-menu"
import { ColumnsMenu } from "@/components/ui/customize-menu"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/*
 * DataList: the list under a toolbar, built from columns.
 *
 *   <DataList
 *     rows={pageRows}
 *     getRowId={(r) => r.id}
 *     columns={[
 *       { id: "name", header: "Name", cell: (r) => <ListTitle>{r.name}</ListTitle>, sortable: true, width: "fit" },
 *       { id: "amount", header: "Amount", cell: (r) => <ListNumber value={r.amount} format="currency" />, align: "end" },
 *       { id: "status", header: "Status", cell: (r) => <ListBadge tone="green">Active</ListBadge> },
 *     ]}
 *     footer={<ListPagination ... />}
 *   />
 *
 * Columns line up with a CSS grid: every column sizes to its widest value and
 * the gap between columns is the same 24px everywhere. Text never wraps, so
 * every row keeps one height, and nothing is ever cut for want of room
 * (owner, 12/01/2026): a column is never narrower than its widest rendered
 * cell (a pill is wider than its text), and when the columns outgrow the
 * window the list scrolls sideways instead of squeezing them. Only a text
 * column past its own maxWidth is cut, with "...". The list fills the height
 * its parent gives it; rows scroll inside their own window, both ways, with
 * the column titles pinned on top, so the footer always stays in view. The
 * scrollbars are drawn over the window, taking no room, so nothing moves
 * when one appears (layout-stability rule): the sideways bar on every list,
 * the vertical bar only on a report (`scrollbars="both"`).
 *
 * Optional parts, each one prop: bulk select (round checkboxes, Shift+click
 * for a range), sortable column titles, a three-dot menu or a chevron at the
 * end of each row, rows that expand, a right-click menu for selected rows,
 * dimmed rows (inactive users), three row heights, plain, CAPS or hidden
 * column titles, and a "cards" layout where each row is its own box.
 *
 * Sorting and paging are the page's job: DataList shows the sort state and
 * calls onSortChange; sortRows() sorts with the columns' sortValue.
 */

type ListSort = { column: string; dir: "asc" | "desc" } | null

type DataListColumn<T> = {
  id: string
  header: React.ReactNode
  cell: (row: T) => React.ReactNode
  /**
   * "auto" (default): as wide as its widest value and never squeezed. Use it
   * for badges, numbers, dates, buttons and inline controls.
   * "fit": text. As wide as two thirds of its values need, up to maxWidth (14rem by default); longer
   * text is cut with "..." and shows whole on hover.
   * "grow": text, the same with a wider cap (24rem by default).
   * Text never wraps, so every row keeps one height; the list scrolls sideways
   * rather than squeeze a column.
   */
  width?: "auto" | "fit" | "grow"
  /**
   * A set width in px, for a column whose cell is a field and not text (a notes box): the column is
   * this wide whatever its rows hold, until the person drags it. `notesColumn` sets it.
   */
  size?: number
  /** Kept for pages that set it; a column is never squeezed, so it has no effect. */
  minWidth?: string
  /** Widest the column gets. Every column has one: 14rem for "fit", 24rem for "grow", 20rem for "auto". */
  maxWidth?: string
  /**
   * The cell's plain text, for sizing. A column's width is fixed from the widest text over EVERY row
   * the list can show (`sizeFrom`, or the rows given) and its title, capped at maxWidth, so a page turn
   * or a sort never moves a column (owner rule, 11/25/2026). Give it to every column; one without it is
   * sized from the rows on screen and can shift, which the list reports while developing.
   */
  text?: (row: T) => string
  align?: "start" | "end" | "center"
  /** Clicks inside this cell don't open the row (inputs, dropdowns, buttons). */
  interactive?: boolean
  /**
   * "visible": the cell does not clip what spills past its column, and sits above its neighbours, so
   * a control larger than the column (the splash checkbox's burst in a narrow CTE column) draws over
   * the columns beside it instead of being cut (owner, 12/01/2026). The list still clips at its own
   * edge, so a first or last column can lose a little there. Text columns keep their "..." cut.
   */
  overflow?: "visible"
  /** The column title sorts the list. Pair with sortValue for sortRows(). */
  sortable?: boolean
  sortValue?: (row: T) => string | number
  /** Card view on phones: shown on top as the card's title. */
  primary?: boolean
  /** Card view on phones: left out. */
  hideOnMobile?: boolean
  /** The column's name in the Columns menu when `header` is not plain text (see useListColumns). */
  label?: string
  /**
   * A small dropdown beside the column title, for a choice that changes what the column shows (a unit:
   * Days, Weeks, Months). The title still sorts; the chevron opens the menu. The page saves the choice.
   * An option's `short` ("wk") shows beside the chevron while it is chosen.
   */
  headerMenu?: {
    "aria-label": string
    value: string
    options: { value: string; label: string; short?: string }[]
    onValueChange: (value: string) => void
  }
}

type DataListProps<T> = {
  rows: T[]
  columns: DataListColumn<T>[]
  getRowId: (row: T) => string
  /** Every row the list can show, across all pages, so column widths are settled once. Default: rows. */
  sizeFrom?: T[]
  "aria-label"?: string

  /** Round checkboxes for bulk select. */
  selected?: string[]
  onSelectedChange?: (ids: string[]) => void
  /**
   * A list paged on the server, where the rows beyond this page are not loaded: how many rows there are
   * in all, and what selects every one of them (the app fetches their ids and passes them as `selected`).
   * Once the page is all selected, the line under the titles offers "Select all N" the same way it does
   * for a list given every row through `sizeFrom` (owner, 11/30/2026: the standard on every list).
   */
  allCount?: number
  onSelectAll?: () => void | Promise<void>

  /**
   * Widths the person set by dragging a column's edge, in px by column id, like a spreadsheet (owner,
   * 12/08/2026). A column in here is exactly that wide: text past it is cut with "...", whatever the
   * list's own rules say. Save the value per person and per list and pass it back; without it the list
   * still resizes, but forgets on reload. Double-click an edge to give the column back to the list.
   */
  columnWidths?: Record<string, number>
  onColumnWidthsChange?: (widths: Record<string, number>) => void
  sort?: ListSort
  /** Click cycles a column: ascending, descending, then back to no sort. */
  onSortChange?: (sort: ListSort) => void

  /** Makes the whole row open something. Shows a chevron at the end when rowEnd is "chevron". */
  onRowClick?: (row: T) => void
  /** What sits at the right edge of each row. */
  rowEnd?: "none" | "menu" | "chevron"
  /** The title of the row menu's column. "Actions" unless set. */
  actionsLabel?: string
  /** Items of the three-dot menu (DropdownMenuItem elements). */
  rowMenu?: (row: T) => React.ReactNode
  /** Detail shown under a row when it is expanded. Adds a chevron at the start of each row. */
  renderExpanded?: (row: T) => React.ReactNode
  expanded?: string[]
  onExpandedChange?: (ids: string[]) => void
  /**
   * Sub-rows (owner, 11/25/2026): the rows under a row, in the same columns, for example a merchant
   * and its bounced payments. A click on a row that has sub-rows opens or closes them (owner,
   * 12/08/2026: on every list, not page by page), and the toolbar's ToolbarFoldAll opens or closes
   * all of them (pass it `openRows` and `parentIds`); rows carry no chevron of their own. Sub-rows
   * are indented, cannot be selected, and count for column widths. They sort with their parent,
   * never on their own.
   */
  children?: (row: T) => T[] | undefined
  /**
   * Set false on the rare list where a row with sub-rows must do `onRowClick` instead of folding
   * (a deal that opens its sheet and only carries a few requests under it). Default true.
   */
  foldOnRowClick?: boolean
  /** Which rows show their sub-rows. Controlled when passed; otherwise kept here (`defaultOpen`). */
  openRows?: string[]
  onOpenRowsChange?: (ids: string[]) => void
  /** Every row with sub-rows starts open. Default false. */
  defaultOpen?: boolean
  /** Dims a row, for example an inactive user. */
  rowMuted?: (row: T) => boolean
  /**
   * A sum row (a subtotal, a total, a net) on a muted band in bold, so a report reads as a report
   * (owner, 11/30/2026): the lines are items, the bands are what they add up to.
   */
  rowBand?: (row: T) => boolean
  /**
   * The row the person just came back from (owner, 12/01/2026): it keeps the hover shade so they see
   * where they were. Every row also carries data-row-id, so a page can scroll it into view.
   */
  rowVisited?: (row: T) => boolean
  /** Right-click menu for the selected rows (ContextMenu items). */
  bulkMenu?: (ids: string[]) => React.ReactNode

  density?: "compact" | "default" | "comfortable"
  headerStyle?: "default" | "caps" | "hidden"
  /** "rows": one box with lines between rows. "cards": each row is its own box. */
  layout?: "rows" | "cards"

  /** Under the list and always in view, usually ListPagination. */
  footer?: React.ReactNode
  empty?: React.ReactNode
  /** When this changes the list scrolls back to the top (new page, new sort). */
  scrollKey?: unknown
  /**
   * Which scrollbars are drawn over the window (owner, 12/01/2026). "horizontal" (default): only the
   * sideways bar, when the columns outgrow the window; a list hides its vertical bar. "both": a
   * vertical bar too, for a report. Neither takes room, so nothing moves when one appears.
   */
  scrollbars?: "horizontal" | "both"
  className?: string
}

/* ---------- Columns a person chooses ---------- */

const columnLabel = (c: DataListColumn<never>) => (c.label ?? (typeof c.header === "string" ? c.header : "")).trim()

/**
 * The two parts a list can carry beside its own columns: the select circle and the Actions menu
 * (owner, 12/08/2026: they are placed and hidden like any column). Their ids are saved with the
 * person's column choice; "no-" in front means the person hid that part.
 */
const SELECT_COLUMN = "select--list"
const ACTIONS_COLUMN = "actions--list"
const hideKey = (id: string) => `no-${id}`
type ListParts = { select: boolean; actions: boolean }
/** Where the person put the two parts, kept by the columns array useListColumns hands to DataList. */
const placements = new WeakMap<object, { order: string[]; name: string | undefined; report: (has: ListParts) => void }>()

/**
 * Which columns a list shows and in what order, chosen by the person (owner, 12/08/2026: a standard
 * of every list, first built on the Collections queue). Give it the list's full columns and the saved
 * choice (shown ids in order, or null for the list's own); it returns the columns to hand to
 * DataList and the props of ColumnsMenu (also exported as ListColumnsMenu), the Columns button that
 * goes on the list's Toolbar, the same one a Report carries.
 *
 *   const cols = useListColumns(columns, prefs.columns, prefs.saveColumns)
 *   <Toolbar> ... <ListColumnsMenu {...cols.menu} /></Toolbar>
 *   <DataList columns={cols.columns} ... />
 *
 * Every titled column can be moved and hidden, the first one included (owner, 12/08/2026). So can the
 * select circle ("Multi-select") and the row menu ("Actions") when the list has them: DataList draws them
 * where the person put them, as long as it is handed `cols.columns` itself. A column with no text
 * title and no `label` cannot be chosen and keeps its place; `pinned` adds more that always show,
 * and `optional` names columns that are off until the person ticks them.
 * Saved ids the list no longer has are dropped. A choice saved before the two parts could be placed
 * keeps Select first, the first column next and Actions last.
 */
function useListColumns<T>(
  columns: DataListColumn<T>[],
  value: string[] | null | undefined,
  onValueChange: (value: string[] | null) => void,
  { pinned, optional }: { pinned?: string[]; optional?: string[] } = {},
) {
  const pinnedKey = (pinned ?? []).join("|")
  const optionalKey = (optional ?? []).join("|")
  // Which of the two parts the list really has, told by DataList once it draws. Only ever turned on,
  // so two lists sharing one choice cannot argue.
  const [has, setHas] = React.useState<ListParts>({ select: false, actions: false })
  const report = React.useCallback((next: ListParts) => {
    setHas((was) => {
      const select = was.select || next.select
      const actions = was.actions || next.actions
      return select === was.select && actions === was.actions ? was : { select, actions }
    })
  }, [])
  return React.useMemo(() => {
    const fixed = new Set(pinnedKey ? pinnedKey.split("|") : [])
    const choosable = columns.filter((c) => !fixed.has(c.id) && columnLabel(c as DataListColumn<never>) !== "")
    const ids = choosable.map((c) => c.id)
    const all = [SELECT_COLUMN, ...ids, ACTIONS_COLUMN]
    // Optional columns are off until the person ticks them; Reset turns them off again.
    const off = new Set(optionalKey ? optionalKey.split("|") : [])
    const usual = all.filter((id) => !off.has(id))
    const saved = value ?? null
    let order = usual
    if (saved) {
      order = saved.filter((id, i) => all.includes(id) && saved.indexOf(id) === i)
      // Saved before the first column and the two parts could be placed: they keep their old places.
      const placedBefore = saved.some((id) => id === SELECT_COLUMN || id === hideKey(SELECT_COLUMN))
      const first = columns[0]?.id
      if (!placedBefore && first != null && ids.includes(first) && !order.includes(first)) order.unshift(first)
      if (!order.includes(SELECT_COLUMN) && !saved.includes(hideKey(SELECT_COLUMN))) order.unshift(SELECT_COLUMN)
      if (!order.includes(ACTIONS_COLUMN) && !saved.includes(hideKey(ACTIONS_COLUMN))) order.push(ACTIONS_COLUMN)
    }
    // Columns that cannot be chosen stay where the list put them; the chosen ones fill the other places in order.
    const queue = [...order]
    const full: string[] = []
    for (const id of [SELECT_COLUMN, ...columns.map((c) => c.id), ACTIONS_COLUMN]) {
      if (!all.includes(id)) full.push(id)
      else if (queue.length) full.push(queue.shift()!)
    }
    const shown = full.flatMap((id) => {
      const c = columns.find((x) => x.id === id)
      return c ? [c] : []
    })
    placements.set(shown, { order: full, name: columns[0]?.id, report })
    const inMenu = (id: string) => (id === SELECT_COLUMN ? has.select : id === ACTIONS_COLUMN ? has.actions : true)
    const labelOf = (id: string) =>
      id === SELECT_COLUMN ? "Multi-select" : id === ACTIONS_COLUMN ? "Actions" : columnLabel(choosable.find((c) => c.id === id) as DataListColumn<never>)
    return {
      columns: shown,
      menu: {
        items: all.filter(inMenu).map((id) => ({ key: id, label: labelOf(id) })),
        value: order.filter(inMenu),
        defaultValue: usual.filter(inMenu),
        onValueChange: (next: string[]) => {
          const keep = [...next]
          // A part this list does not carry is not in the menu; it stays as it was saved.
          if (!has.select && order.includes(SELECT_COLUMN)) keep.unshift(SELECT_COLUMN)
          if (!has.actions && order.includes(ACTIONS_COLUMN)) keep.push(ACTIONS_COLUMN)
          // A list always keeps one column of its own.
          if (!keep.some((id) => ids.includes(id)) && !columns.some((c) => !ids.includes(c.id))) return
          const out = [...keep, ...[SELECT_COLUMN, ACTIONS_COLUMN].filter((id) => !keep.includes(id)).map(hideKey)]
          onValueChange(out.join("|") === usual.join("|") ? null : out)
        },
      },
    }
  }, [columns, value, onValueChange, pinnedKey, optionalKey, has, report])
}

/** The Columns menu under its list name: the same component as ColumnsMenu, which reports use too. */
const ListColumnsMenu = ColumnsMenu

const hideScrollbar = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden"

/**
 * A scrollbar drawn over a scroll window instead of the native one, so it takes no room and nothing
 * moves when it appears (layout-stability rule). Shown only while the window can scroll on its axis;
 * the thumb follows the scroll and can be dragged.
 */
function OverlayScrollbar({ target, axis }: { target: React.RefObject<HTMLDivElement | null>; axis: "x" | "y" }) {
  // The thumb's length is state (it changes with the rows or the window). Its position is not: it is
  // written straight to the thumb as a transform, once per frame, so scrolling never runs a React
  // render or a layout of its own (owner, 12/03/2026: sideways scrolling was choppy).
  const [size, setSize] = React.useState<number | null>(null)
  const sizeRef = React.useRef<number | null>(null)
  const thumb = React.useRef<HTMLDivElement>(null)
  const place = React.useCallback(() => {
    const el = target.current
    if (!el) return
    const total = axis === "x" ? el.scrollWidth : el.scrollHeight
    const view = axis === "x" ? el.clientWidth : el.clientHeight
    const pos = axis === "x" ? el.scrollLeft : el.scrollTop
    const next = total <= view + 1 ? null : Math.round(Math.max(24, (view * view) / total))
    if (next !== sizeRef.current) {
      sizeRef.current = next
      setSize(next)
    }
    if (thumb.current && next != null) {
      const offset = (pos / (total - view)) * (view - next)
      thumb.current.style.transform = axis === "x" ? `translate3d(${offset}px,0,0)` : `translate3d(0,${offset}px,0)`
    }
  }, [target, axis])
  React.useEffect(() => {
    const el = target.current
    if (!el) return
    let frame = 0
    const update = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        place()
      })
    }
    place()
    el.addEventListener("scroll", update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    for (const kid of Array.from(el.children)) ro.observe(kid)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      el.removeEventListener("scroll", update)
      ro.disconnect()
    }
  }, [target, place])
  // A thumb that just appeared, or changed length, is put in its place before it is painted.
  React.useLayoutEffect(place, [size, place])
  // Measured again whenever the list draws (owner, 12/08/2026): columns dragged narrower, or saved
  // widths arriving after the first draw, can leave nothing to scroll, and the bar must go at once.
  React.useLayoutEffect(place)
  if (size == null) return null
  const onPointerDown = (event: React.PointerEvent) => {
    const el = target.current
    if (!el) return
    event.preventDefault()
    const start = axis === "x" ? event.clientX : event.clientY
    const startPos = axis === "x" ? el.scrollLeft : el.scrollTop
    const total = axis === "x" ? el.scrollWidth : el.scrollHeight
    const view = axis === "x" ? el.clientWidth : el.clientHeight
    const ratio = (total - view) / Math.max(1, view - size)
    const move = (ev: PointerEvent) => {
      const delta = (axis === "x" ? ev.clientX : ev.clientY) - start
      if (axis === "x") el.scrollLeft = startPos + delta * ratio
      else el.scrollTop = startPos + delta * ratio
    }
    const up = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
  }
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute z-20", axis === "x" ? "inset-x-0 bottom-0 h-2.5" : "inset-y-0 right-0 w-2.5")}
    >
      <div
        ref={thumb}
        onPointerDown={onPointerDown}
        className="bg-foreground/25 hover:bg-foreground/40 pointer-events-auto absolute cursor-default rounded-full transition-colors will-change-transform"
        style={axis === "x" ? { left: 0, width: size, top: 3, bottom: 3 } : { top: 0, height: size, left: 3, right: 3 }}
      />
    </div>
  )
}

const squeezes = (c: DataListColumn<never>) => c.width === "fit" || c.width === "grow"

/** Where a list's frozen space between columns is kept, beside its column widths. Not a column id. */
const GAP_KEY = "gap--list"
/** Empty room kept at the right of a column inside its own width, beside the widths. Not a column id. */
const padKey = (id: string) => `pad--${id}`
/** The space between two columns of a sheet. The edge to drag sits in the middle of it. */
const SHEET_GAP = 24
/** The narrowest a column can be dragged. */
const MIN_DRAG = 24

/**
 * A sheet has no wide gaps (owner, 12/08/2026). When a list is first dragged its columns were sharing
 * the free room as wide gaps; a wide gap is room no drag could take away, so an edge stopped with
 * empty space still beside it. The extra room of each gap is handed to one of the two columns beside
 * it, whichever can take it without its content moving: the column on the left when its content sits
 * at its left, else the column on the right when its content sits at its right (numbers). Only when
 * neither can (numbers followed by text) does the left column keep the room as empty space on its
 * right; dragging that column narrower uses the space up first. Nothing moves by a pixel.
 */
function tightenGaps(
  base: Record<string, number>,
  columns: { id: string; align?: "start" | "center" | "end" }[],
): Record<string, number> {
  const gap = base[GAP_KEY] ?? SHEET_GAP
  const extra = Math.round((gap - SHEET_GAP) * 100) / 100
  if (extra <= 0) return base
  const two = (n: number) => Math.round(n * 100) / 100
  const next: Record<string, number> = { ...base, [GAP_KEY]: SHEET_GAP }
  // One gap after every column but the last; the room after the last column is the list's own.
  for (let k = 0; k < columns.length - 1; k += 1) {
    const left = columns[k]
    const right = columns[k + 1]
    if (!left || !right) continue
    const lw = next[left.id]
    const rw = next[right.id]
    if ((left.align ?? "start") === "start" && lw != null) next[left.id] = two(lw + extra)
    else if (right.align === "end" && rw != null) next[right.id] = two(rw + extra)
    else if (lw != null) {
      next[left.id] = two(lw + extra)
      next[padKey(left.id)] = two((next[padKey(left.id)] ?? 0) + extra)
    }
  }
  return next
}

/* lead: extra width in front of the column (the select circle and expand
   arrow live inside the first column so they stay tight to it). */
/* A column without text(): as wide as its content up to its cap. No column ever takes the free room;
   the gaps share it evenly (owner rule, 11/25/2026). */
function track(c: DataListColumn<never>, lead = "0px") {
  const cap = c.maxWidth ?? (c.width === "grow" ? "24rem" : c.width === "fit" ? "14rem" : "20rem")
  return `fit-content(calc(${cap} + ${lead}))`
}

/** Sorts rows with the sorted column's sortValue. Returns the rows as they are when nothing is sorted. */
function sortRows<T>(rows: T[], columns: DataListColumn<T>[], sort: ListSort): T[] {
  const col = sort && columns.find((c) => c.id === sort.column)
  if (!sort || !col?.sortValue) return rows
  const value = col.sortValue
  return [...rows].sort((a, b) => {
    const va = value(a)
    const vb = value(b)
    const cmp =
      typeof va === "number" && typeof vb === "number"
        ? va - vb
        : String(va).localeCompare(String(vb), undefined, { numeric: true })
    return sort.dir === "asc" ? cmp : -cmp
  })
}

/** Round checkbox used for bulk select. Fills with the accent color when on. */
function ListCheckbox({
  checked,
  indeterminate = false,
  onToggle,
  label,
}: {
  checked: boolean
  indeterminate?: boolean
  onToggle: (event: React.MouseEvent) => void
  label: string
}) {
  const on = checked || indeterminate
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onToggle(e)
      }}
      className="relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none before:absolute before:-inset-2.5 sf-focus"
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-4 items-center justify-center rounded-full border transition-colors",
          on ? "bg-primary border-primary text-primary-foreground" : "border-foreground/30 hover:border-foreground/60",
        )}
      >
        {indeterminate ? (
          <MinusIcon className="size-2.5" strokeWidth={3} />
        ) : checked ? (
          <CheckIcon className="size-2.5" strokeWidth={3} />
        ) : null}
      </span>
    </button>
  )
}

/** Two angular arrows: the right one fills when sorted up, the left one when sorted down. */
function SortIcon({ dir }: { dir: "asc" | "desc" | null }) {
  const arrow = (on: boolean) => ({
    fill: on ? "currentColor" : "none",
    stroke: "currentColor",
    strokeWidth: 1,
    strokeLinejoin: "round" as const,
    opacity: on ? 1 : 0.45,
  })
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="size-[11px] shrink-0">
      <path d="M5 11.25 1 6.75h2V2h2z" {...arrow(dir === "desc")} />
      <path d="M7 .75 11 5.25H9V10H7z" {...arrow(dir === "asc")} />
    </svg>
  )
}

/** Three-dot button that opens a row's actions. The menu itself is only set up
    on the first click or focus, so a page of 2,000 rows stays fast. */
/* The menu opens toward the list (owner, 12/08/2026): at the list's right edge it hangs from the
   button's right side and runs left; anywhere else it hangs from the button's left side and runs right,
   so it never covers what is left of the list (the sidebar, when Actions is the first column). */
function RowMenu({ label, align = "end", children }: { label: string; align?: "start" | "end"; children: React.ReactNode }) {
  const [ready, setReady] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const viaFocus = React.useRef(false)
  const trigger = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (ready && viaFocus.current) trigger.current?.focus()
  }, [ready])

  if (!ready) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        aria-haspopup="menu"
        className="text-muted-foreground -my-1 h-8 w-8"
        onFocus={(e) => {
          // Keyboard focus only; a mouse or touch press is handled by onClick.
          if (!e.currentTarget.matches(":focus-visible")) return
          viaFocus.current = true
          setReady(true)
        }}
        onClick={(e) => {
          e.stopPropagation()
          setReady(true)
          setOpen(true)
        }}
      >
        <MoreVerticalIcon />
      </Button>
    )
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            ref={trigger}
            aria-label={label}
            className="text-muted-foreground -my-1 h-8 w-8"
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <MoreVerticalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align}>{children}</DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The small dropdown beside a column title (DataListColumn.headerMenu). */
function HeadMenu({ menu, caps }: { menu: NonNullable<DataListColumn<never>["headerMenu"]>; caps: boolean }) {
  const short = menu.options.find((o) => o.value === menu.value)?.short
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            data-slot="data-list-head-menu"
            aria-label={menu["aria-label"]}
            className={cn(
              "text-muted-foreground hover:text-foreground ml-0.5 inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded py-0.5 pl-0.5 outline-none sf-focus",
              caps && "uppercase",
            )}
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        {short ? <span>{short}</span> : null}
        <ChevronDownIcon aria-hidden="true" className="size-3" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-28">
        <DropdownMenuRadioGroup value={menu.value} onValueChange={(next) => menu.onValueChange(String(next))}>
          {menu.options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const rowHeight = {
  compact: "min-h-9 py-1",
  default: "min-h-10 py-1.5",
  comfortable: "min-h-13 py-2.5",
}

function DataList<T>({
  rows,
  columns: given,
  getRowId,
  sizeFrom,
  "aria-label": ariaLabel = "List",
  selected,
  onSelectedChange,
  allCount,
  onSelectAll,
  sort = null,
  onSortChange,
  onRowClick,
  rowEnd = "none",
  actionsLabel = "Actions",
  rowMenu,
  renderExpanded,
  expanded: expandedProp,
  onExpandedChange,
  children,
  openRows: openRowsProp,
  onOpenRowsChange,
  defaultOpen = false,
  foldOnRowClick = true,
  rowMuted,
  rowBand,
  rowVisited,
  bulkMenu,
  density = "default",
  headerStyle = "default",
  layout = "rows",
  footer,
  empty = "Nothing to show.",
  scrollKey,
  scrollbars = "horizontal",
  className,
  columnWidths,
  onColumnWidthsChange,
}: DataListProps<T>) {
  /* Column widths the person dragged. The page's saved value wins; without one the list keeps its own
     for the visit. While an edge is being dragged the width follows the pointer and is saved on release. */
  const [ownWidths, setOwnWidths] = React.useState<Record<string, number>>({})
  const [dragWidth, setDragWidth] = React.useState<{ id: string; px: number; base: Record<string, number> } | null>(null)
  const setWidths = columnWidths ?? ownWidths
  // While dragging, the list is drawn from the widths frozen when the drag began plus the moving edge.
  const sized = dragWidth ? { ...dragWidth.base, [dragWidth.id]: dragWidth.px } : setWidths
  // Empty room a column keeps on its right, inside its width (see tightenGaps).
  const padOf = (id: string) => (sized[id] != null ? sized[padKey(id)] || undefined : undefined)
  const commitWidths = (next: Record<string, number>) => {
    setOwnWidths(next)
    onColumnWidthsChange?.(next)
  }
  const startResize = (e: React.PointerEvent<HTMLElement>, index: number) => {
    const id = columns[index]?.id
    // The grip may sit in the next column's title (see lineSide), so the column's own title is found by its place in the row.
    const titles = Array.from(e.currentTarget.closest("[data-list-head]")?.children ?? []) as HTMLElement[]
    const head = titles[index]
    if (!head || id == null) return
    const edge = (index === 0 ? 12 : 0) + (index === columns.length - 1 && !showEnd ? 12 : 0)
    e.preventDefault()
    e.stopPropagation()
    const handle = e.currentTarget
    handle.setPointerCapture(e.pointerId)
    const startX = e.clientX
    /* The first drag on a list turns it into a sheet (owner, 12/08/2026): every column is fixed at the
       exact width it is drawn at right now, and so is the space between columns (the gaps were sharing
       the free room; that shared gap is kept under GAP_KEY). Nothing moves by a pixel when the drag
       begins, and from here on a drag moves only that column's own edge and what is to its right. */
    let base = setWidths
    if (!columns.some((c) => base[c.id] != null)) {
      const heads = titles
      const two = (n: number) => Math.round(n * 100) / 100
      const frozen: Record<string, number> = {}
      const first = heads[0]?.getBoundingClientRect()
      const second = heads[1]?.getBoundingClientRect()
      if (first && second) frozen[GAP_KEY] = Math.max(24, two(second.left - first.right))
      columns.forEach((c, k) => {
        const el = heads[k]
        if (!el) return
        const pad = (k === 0 ? 12 : 0) + (k === columns.length - 1 && !heads[k + 1] ? 12 : 0)
        frozen[c.id] = Math.max(16, two(el.getBoundingClientRect().width + pad - movedSelect(c.id)))
      })
      base = frozen
    }
    // Wide gaps become room inside the columns, so every edge can be dragged across all the room there is.
    base = tightenGaps(base, columns)
    // The track is the cell plus the row's padding on the first and last column.
    const startW = base[id] ?? head.getBoundingClientRect().width + edge - movedSelect(id)
    const startPad = base[padKey(id)] ?? 0
    let px = startW
    let pad = startPad
    const move = (ev: PointerEvent) => {
      // No narrower than MIN_DRAG (plus what the first column carries in front of its text), or than it
      // already is. The pointer's whole pixels are added to the width as it is, so nothing jumps by a
      // part of a pixel when the drag begins.
      const least = MIN_DRAG + (id === columns[0]?.id ? 12 : 0) + slots(id) * 40 - movedSelect(id)
      px = Math.max(Math.min(least, startW), Math.round((startW + Math.round(ev.clientX - startX)) * 100) / 100)
      // Narrower uses up the column's empty room first; wider never adds to it.
      pad = Math.max(0, Math.min(startPad, startPad - (startW - px)))
      setDragWidth({ id, px, base: { ...base, [padKey(id)]: pad } })
    }
    const up = () => {
      handle.removeEventListener("pointermove", move)
      handle.removeEventListener("pointerup", up)
      handle.removeEventListener("pointercancel", up)
      setDragWidth(null)
      if (px !== startW) {
        const next = { ...base, [id]: px, [padKey(id)]: pad }
        if (!pad) delete next[padKey(id)]
        commitWidths(next)
      }
    }
    handle.addEventListener("pointermove", move)
    handle.addEventListener("pointerup", up)
    handle.addEventListener("pointercancel", up)
  }
  const resetWidth = (id: string) => {
    if (setWidths[id] == null) return
    const next = { ...setWidths }
    delete next[id]
    delete next[padKey(id)]
    commitWidths(next)
  }
  const selectable = !!onSelectedChange
  /* The select circle and the row menu are parts the person places and hides like any column (owner,
     12/08/2026). useListColumns says where, through `placements`; a list without it keeps Select
     first and Actions last. Actions is a column of its own with its title. The select circle has no
     title of its own, so it rides inside the column it sits before (or after the last one, when the
     person put it at the end) and stays tight to it whatever room the list has. */
  const placed = placements.get(given)
  const hasMenu = rowEnd === "menu" && !!rowMenu
  React.useEffect(() => {
    placed?.report({ select: selectable, actions: hasMenu })
  })
  const givenById = new Map(given.map((c) => [c.id, c]))
  const shownIds: string[] = []
  let selectAt = -1
  for (const id of placed?.order ?? [SELECT_COLUMN, ...given.map((c) => c.id), ACTIONS_COLUMN]) {
    if (id === SELECT_COLUMN) selectAt = selectable ? shownIds.length : -1
    else if (id === ACTIONS_COLUMN) {
      if (hasMenu) shownIds.push(id)
    } else if (givenById.has(id)) shownIds.push(id)
  }
  const actionsLast = shownIds[shownIds.length - 1] === ACTIONS_COLUMN
  const actionsColumn: DataListColumn<T> = {
    id: ACTIONS_COLUMN,
    header: actionsLabel,
    label: actionsLabel,
    interactive: true,
    overflow: "visible",
    // At the list's right edge the menu stays against the edge, its title over it.
    align: actionsLast ? "end" : "start",
    text: () => "",
    // A row whose menu has no items (a payment line under a merchant) shows no button; the slot stays.
    cell: (row) => {
      const items = rowMenu?.(row)
      return items == null || items === false ? <span aria-hidden="true" className="-my-1 inline-block h-8 w-8" /> : <RowMenu label="Row actions" align={actionsLast ? "end" : "start"}>{items}</RowMenu>
    },
  }
  const columns: DataListColumn<T>[] = shownIds.flatMap((id) => {
    const c = id === ACTIONS_COLUMN ? actionsColumn : givenById.get(id)
    return c ? [c] : []
  })
  const selectHost =
    selectAt < 0 || !columns.length
      ? null
      : selectAt < columns.length
        ? { id: columns[selectAt]?.id, side: "lead" as const }
        : { id: columns[columns.length - 1]?.id, side: "trail" as const }
  // The column that names the row: it carries the expand arrow and the indent of sub-rows.
  const nameId = placed?.name != null && givenById.has(placed.name) ? placed.name : given[0]?.id
  const arrowOn = (id: string) => !!renderExpanded && id === nameId
  const selectOn = (id: string, side: "lead" | "trail") => selectHost?.id === id && selectHost.side === side
  /** Parts drawn in front of a column's content, each 1rem wide plus the 1.5rem gap. */
  const leadSlots = (id: string) => (arrowOn(id) ? 1 : 0) + (selectOn(id, "lead") ? 1 : 0)
  const slots = (id: string) => leadSlots(id) + (selectOn(id, "trail") ? 1 : 0)
  /* A width the person dragged is the column's own. The select circle the person moved onto a column
     is added on top of it, so the column's title and values keep their room (owner, 12/08/2026: with
     the circle on the last column its title was squeezed out and the circle sat over the wrong place).
     In its usual place, in front of the first column, the circle has always been part of that width. */
  const movedSelect = (id: string) => (selectHost?.id === id && !(selectHost.side === "lead" && id === columns[0]?.id) ? 40 : 0)
  const picked = selected ?? []
  const anchor = React.useRef<string | null>(null)
  const ids = rows.map(getRowId)

  // Expanded rows: controlled when the page passes them, otherwise kept here.
  const [ownExpanded, setOwnExpanded] = React.useState<string[]>([])
  const expanded = expandedProp ?? ownExpanded
  const setExpanded = onExpandedChange ?? setOwnExpanded
  const toggleExpanded = (id: string) =>
    setExpanded(expanded.includes(id) ? expanded.filter((x) => x !== id) : [...expanded, id])

  /* Sub-rows: which parents are open. Controlled when the page passes them, otherwise kept here. */
  const kidsOf = (row: T) => (children ? children(row) ?? [] : [])
  const parentIds = React.useMemo(() => (children ? rows.filter((r) => kidsOf(r).length > 0).map(getRowId) : []), [rows, children, getRowId]) // eslint-disable-line react-hooks/exhaustive-deps
  const [ownOpen, setOwnOpen] = React.useState<string[] | null>(null)
  const openRows = openRowsProp ?? ownOpen ?? (defaultOpen ? parentIds : [])
  const setOpenRows = onOpenRowsChange ?? setOwnOpen
  const toggleOpenRow = (id: string) => setOpenRows(openRows.includes(id) ? openRows.filter((x) => x !== id) : [...openRows, id])

  const desktop = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    desktop.current?.scrollTo({ top: 0 })
  }, [scrollKey])

  /* Click selects one row. Shift+click selects (or clears) every row between
     the last clicked row and this one. */
  const toggle = (id: string, event: React.MouseEvent) => {
    if (!onSelectedChange) return
    const turnOn = !picked.includes(id)
    const from = anchor.current ? ids.indexOf(anchor.current) : -1
    const to = ids.indexOf(id)
    const range = event.shiftKey && from !== -1 ? ids.slice(Math.min(from, to), Math.max(from, to) + 1) : [id]
    onSelectedChange(turnOn ? [...new Set([...picked, ...range])] : picked.filter((x) => !range.includes(x)))
    anchor.current = id
  }
  const pickedHere = ids.filter((id) => picked.includes(id)).length
  const allPicked = rows.length > 0 && pickedHere === rows.length
  const toggleAll = () =>
    onSelectedChange?.(allPicked ? picked.filter((id) => !ids.includes(id)) : [...new Set([...picked, ...ids])])
  /* Every row across all pages (sizeFrom). Once the page's rows are all picked and there are more
     beyond it, a line under the titles offers to select every one of them (owner rule, 11/25/2026). */
  const everyId = React.useMemo(() => (sizeFrom ?? rows).map(getRowId), [sizeFrom, rows, getRowId])
  const everyCount = allCount ?? everyId.length
  const everyPicked = allCount != null ? picked.length >= allCount : everyId.length > 0 && everyId.every((id) => picked.includes(id))
  const offerAll = selectable && allPicked && everyCount > rows.length
  const selectEveryRow = () => {
    if (allCount != null) void onSelectAll?.()
    else onSelectedChange?.([...new Set([...picked, ...everyId])])
  }

  const sortBy = (column: string) => {
    if (!onSortChange) return
    if (sort?.column !== column) onSortChange({ column, dir: "asc" })
    else onSortChange(sort.dir === "asc" ? { column, dir: "desc" } : null)
  }

  // The row menu is a column now (see actionsColumn); only the chevron is a slot at the row's end.
  const showEnd = rowEnd === "chevron"
  /* The expand arrow and select circle sit inside the first column, a fixed
     gap before its content. Free room is shared out evenly between the
     columns (justify-content: space-between), so the first column stays at
     the left edge, the row end stays at the right edge, and every gap in
     between is the same. */
  /* Column widths, settled once from every row the list can show (owner rule, 11/25/2026): the widest
     text of each column and its title, capped at the column's maxWidth. A page turn or a sort never
     moves a column. A column without `text` keeps the browser's max-content width and can shift. */
  const textWidth = useTextWidth()
  const sizeRows = sizeFrom ?? rows
  const shapeKey = columns.map((c) => `${c.id}:${c.width ?? "auto"}:${c.size ?? ""}:${c.maxWidth ?? ""}:${c.minWidth ?? ""}:${!!c.text}`).join("|")
  const widths = React.useMemo(() => {
    const out: Record<string, number | null> = {}
    for (const c of columns) {
      if (c.size != null) {
        out[c.id] = c.size
        continue
      }
      if (!c.text) {
        out[c.id] = null
        continue
      }
      const title = typeof c.header === "string" ? c.header : ""
      let w = textWidth(title, 600, 11, 0.5) + (c.sortable ? 20 : 0)
      if (c.headerMenu) {
        const short = c.headerMenu.options.find((o) => o.value === c.headerMenu!.value)?.short ?? ""
        w += 18 + (short ? textWidth(short, 600, 11, 0.5) + 2 : 0)
      }
      // A text column ("fit", "grow") is as wide as two thirds of its values need (owner, 12/08/2026): a
      // few long names no longer set the width for everyone, they are cut with "..." instead. When more
      // than a third are long the column goes on out to its maxWidth as before. Empty cells are not
      // counted. A value up to 30% longer than the two-thirds mark still fits whole, so nothing is cut
      // for the sake of a few letters; only the real outliers are. Numbers, dates and badges ("auto") are never cut: they keep their widest value.
      const cuts = squeezes(c as DataListColumn<never>)
      const each: number[] = []
      const take = (value: string, width: number) => {
        if (!cuts) w = Math.max(w, width)
        else if (value.trim()) each.push(width)
      }
      for (const row of sizeRows) {
        const value = c.text(row)
        take(value, textWidth(value, c.primary ? 500 : 400, 13))
        if (children) for (const kid of children(row) ?? []) {
          const kidValue = c.text(kid)
          take(kidValue, textWidth(kidValue, 400, 13) + (c.id === nameId ? 20 : 0))
        }
      }
      if (each.length) {
        each.sort((a, b) => a - b)
        const mark = (each[Math.ceil((each.length * 2) / 3) - 1] ?? 0) * 1.3
        for (const width of each) if (width <= mark) w = Math.max(w, width)
      }
      out[c.id] = Math.ceil(w) + 2
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shapeKey, sizeRows, textWidth])
  React.useEffect(() => {
    if (process.env.NODE_ENV === "production") return
    for (const c of columns) {
      if (!c.text && c.size == null) console.warn(`DataList: column "${c.id}" has no text(), so its width comes from the rows on screen and can move on a page turn or a sort. Give every column a text().`)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shapeKey])
  /* What a column's rendered cells need beyond their measured text: a pill's padding and border, a
     dot, an icon. Read from the cells on screen after every render and only ever grown, so a column
     never cuts a cell (owner, 12/01/2026) and never moves back. A column that spills on purpose
     (overflow: "visible") is left alone. */
  const [extra, setExtra] = React.useState<Record<string, number>>({})
  const extraRef = React.useRef(extra)
  extraRef.current = extra
  React.useLayoutEffect(() => {
    setExtra({})
  }, [shapeKey])
  const capOf = (c: DataListColumn<never>) => c.maxWidth ?? (c.width === "grow" ? "24rem" : c.width === "fit" ? "14rem" : "20rem")
  const fixedTrack = (c: DataListColumn<never>, lead: string) => {
    // A width the person dragged is the whole track, as is.
    if (sized[c.id] != null) return `${(sized[c.id] ?? 0) + movedSelect(c.id)}px`
    const w = widths[c.id]
    if (w == null) return track(c, lead)
    // Exactly its settled width, capped; never squeezed below it.
    return `min(calc(${w + (extra[c.id] ?? 0)}px + ${lead}), calc(${capOf(c)} + ${lead}))`
  }
  // The rows are padded 12px on each side, and a subgrid takes that out of its first and last track,
  // so those tracks carry the padding on top of their text (a name on the first column was cut by
  // exactly that much, 11/27/2026). The end slot sizes itself to its content, padding included.
  const last = columns.length - 1
  /* Once the person has dragged a column the list is a sheet: columns sit side by side at their own
     widths with the plain gap between them, so widening one moves only what is to its right and never
     the spacing of the others. The room left over goes after the last track, which keeps the rows
     running to the window's edge. Until then the gaps share the free room. */
  const sheet = columns.some((c) => sized[c.id] != null)
  const colGap = sheet && sized[GAP_KEY] != null ? `${sized[GAP_KEY]}px` : "1.5rem"
  const tracks = [
    ...columns.map((c, i) => {
      const extra = [slots(c.id) ? `${slots(c.id) * 2.5}rem` : "", i === 0 ? "0.75rem" : "", i === last && !showEnd ? "0.75rem" : ""].filter(Boolean)
      return fixedTrack(c as DataListColumn<never>, extra.length ? extra.join(" + ") : "0px")
    }),
    ...(showEnd ? ["max-content"] : []),
  ]
  if (sheet) tracks[tracks.length - 1] = `minmax(${tracks[tracks.length - 1]}, 1fr)`
  const template = tracks.join(" ")

  /* The list scrolls sideways once its columns outgrow the window (owner, 12/01/2026: nothing is ever
     cut; scrolling right is fine). No scrollbar is drawn on either axis: one that appears would take
     room and shift the columns and rows (layout-stability rule), so the wheel, trackpad and keys
     scroll it. */
  const root = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const el = desktop.current
    if (!el) return
    const spill = new Map(columns.map((c) => [c.id, c.overflow === "visible"]))
    const next = { ...extraRef.current }
    let grew = false
    el.querySelectorAll<HTMLElement>("[data-col]").forEach((cell) => {
      const id = cell.dataset.col ?? ""
      if (spill.get(id)) return
      // A value the two-thirds rule cuts on purpose must not widen the column back.
      if (cell.hasAttribute("data-cut") || cell.hasAttribute("data-sized")) return
      const over = cell.scrollWidth - cell.clientWidth
      if (over > 0 && over > (next[id] ?? 0)) {
        next[id] = over
        grew = true
      }
    })
    if (grew) setExtra(next)
  })

  const cards = layout === "cards"
  const caps = headerStyle === "caps"
  /* A column narrower than its text (a dragged column, or a long title) runs its text over the gap
     beside it before it is cut (owner, 12/08/2026): the cell's box reaches across the gap on the side
     the text overflows to. Not past the row's own edge. */
  /* It goes further than the gap when the next column has room of its own on that side (a short date
     in a wide column), and is never drawn over the neighbour's content: it stops 4px short of it. This
     is read from the cells on screen after every draw, so a title's sort arrows and a pill's padding
     count as the neighbour's content. Two neighbours that are both too narrow get half the gap each. */
  /* One cut line per column, like a spreadsheet (owner, 12/08/2026): the title and every row of a
     column reach exactly as far, which is as far as the tightest row allows. Before, each row and the
     title had its own reach, and a right-aligned cell had none at all, so a title ran further left than
     the numbers under it. */
  const reached = React.useRef<HTMLElement[]>([])
  React.useLayoutEffect(() => {
    const el = desktop.current
    if (!el) return
    for (const cell of reached.current) {
      cell.style.marginLeft = ""
      cell.style.marginRight = ""
    }
    reached.current = []
    // A sheet's columns end at their lines: nothing is measured and nothing runs into a neighbour (see reachClass).
    if (sheet) return
    const side = new Map(columns.map((c) => [c.id, c.overflow === "visible" ? "none" : c.align ?? "start"]))
    const idOf = (cell: HTMLElement) => cell.dataset.col ?? cell.dataset.head ?? ""
    const range = document.createRange()
    // How much of a cell's content does not fit: its own, and any cut text inside it.
    const over = (cell: HTMLElement) => {
      // A title's sort button hangs 4px outside its cell for its hover shade; that is not cut text.
      let n = cell.dataset.head != null ? 0 : Math.max(0, cell.scrollWidth - cell.clientWidth)
      cell.querySelectorAll<HTMLElement>(".truncate").forEach((t) => {
        n += Math.max(0, t.scrollWidth - t.clientWidth)
      })
      // Content pushed to the right overflows to the left, which scrollWidth does not count: measure what is drawn.
      if (!n && cell.dataset.head == null && side.get(idOf(cell)) === "end" && cell.firstChild) {
        range.selectNodeContents(cell)
        const ink = range.getBoundingClientRect()
        if (ink.width) n = Math.max(0, Math.ceil(cell.getBoundingClientRect().left - ink.left))
      }
      return n
    }
    const rows = Array.from(el.querySelectorAll<HTMLElement>('[role="row"]'))
      .map((row) => Array.from(row.querySelectorAll<HTMLElement>("[data-col],[data-head]")))
      .filter((cells) => cells.length >= 2)
    // What each column is short of: the most any of its cells is.
    const need = new Map<string, number>()
    const short = rows.map((cells) => cells.map(over))
    rows.forEach((cells, r) => {
      cells.forEach((cell, i) => {
        const n = short[r]?.[i] ?? 0
        if (n > (need.get(idOf(cell)) ?? 0)) need.set(idOf(cell), n)
      })
    })
    if (need.size) {
      // How far each short column may reach: as far as the row with the least room beside it.
      const reach = new Map<string, number>()
      for (const cells of rows) {
        let boxes: DOMRect[] | null = null
        cells.forEach((cell, i) => {
          const id = idOf(cell)
          const a = side.get(id)
          if (!need.get(id) || (a !== "start" && a !== "end")) return
          const left = a === "end"
          const j = left ? i - 1 : i + 1
          const other = cells[j]
          boxes ??= cells.map((c) => c.getBoundingClientRect())
          const box = boxes[i]
          const theirs = boxes[j]
          // The first or last column has no gap to reach into.
          if (!other || !box || !theirs) {
            reach.set(id, 0)
            return
          }
          const gap = left ? box.left - theirs.right : theirs.left - box.right
          const facing = side.get(idOf(other)) === (left ? "start" : "end")
          let room = gap / 2 - 2
          if (!((need.get(idOf(other)) ?? 0) > 0 && facing)) {
            range.selectNodeContents(other)
            const ink = range.getBoundingClientRect()
            if (!ink.width) room = gap - 4
            else room = (left ? box.left - Math.min(ink.right, theirs.right) : Math.max(ink.left, theirs.left) - box.right) - 4
          }
          reach.set(id, Math.min(reach.get(id) ?? Infinity, room))
        })
      }
      for (const cells of rows) {
        for (const cell of cells) {
          const id = idOf(cell)
          const n = need.get(id)
          if (!n) continue
          // One pixel over what is missing: widths are read rounded, and a hair short still shows "...".
          const px = Math.min(n + 1, Math.floor(reach.get(id) ?? 0))
          if (px <= 0) continue
          cell.style[side.get(id) === "end" ? "marginLeft" : "marginRight"] = `-${px}px`
          reached.current.push(cell)
        }
      }
    }
  })
  /* In a sheet a column's content stops at the column's own lines (owner, 12/08/2026). The lines sit in
     the middle of the 24px between columns; content that does not fit runs to 2px short of the line on
     the side it overflows to, the same for the title and every row, and is cut there. It never crosses
     a line, so nothing overlaps and no neighbour changes when a column is dragged. */
  const reachClass = (c: { align?: "start" | "center" | "end"; overflow?: string }, i: number) =>
    !sheet || c.overflow === "visible" || i === columns.length - 1 ? "" : c.align === "end" ? "-ml-2.5" : c.align === "center" ? "" : "-mr-2.5"
  /* The last column of a sheet is as wide as it was dragged, like every other (owner, 12/08/2026): its
     track still runs to the window's edge so the rows do, but its content and its line stay at its own
     width instead of being stuck to the right. */
  const lastBox = (id: string, i: number, withSelect = false): React.CSSProperties | undefined => {
    const w = sized[id]
    if (!sheet || w == null || i === 0 || i !== columns.length - 1) return undefined
    // The title carries the select circle inside its box; a row's circle sits beside the value's box.
    return { width: Math.max(0, w - (showEnd ? 0 : 12) + (withSelect ? movedSelect(id) : 0)), justifySelf: "start" }
  }
  /* Where a column's line is drawn before the list is a sheet (owner, 12/08/2026). The line is the
     column's right edge, and it is drawn where that edge will be once the list is dragged (see
     tightenGaps), so it does not jump when the first drag begins: just before the next column when this
     column can take the room between them (text, at its left), and just after this column when the
     next one takes it (numbers followed by numbers). "next" lines are drawn from the next column's
     title, 12px before it; "own" lines from this column's title, 12px after it. In a sheet the two are
     the same place: the middle of the 24px between columns. */
  const lineSide = (k: number): "own" | "next" => {
    const left = columns[k]
    const right = columns[k + 1]
    if (!left || !right) return "own"
    return (left.align ?? "start") !== "start" && right.align === "end" ? "own" : "next"
  }
  /* A column's right edge: drag to set its width, double-click to give it back to the list. The line
     is always there, on every column including the last, light like the lines between rows but plain to
     see, so the edge to drag is never hunted for (owner, 12/08/2026). It grows and darkens under the
     pointer. */
  const grip = (k: number, side: "own" | "next") => {
    const c = columns[k]
    if (!c) return null
    return (
      <span
        key={`grip-${c.id}`}
        role="separator"
        aria-orientation="vertical"
        aria-label={`Resize ${typeof c.header === "string" ? c.header : "column"}`}
        title="Drag to resize, double-click to reset"
        data-slot="data-list-resize"
        data-resize={c.id}
        onPointerDown={(e) => startResize(e, k)}
        onDoubleClick={() => resetWidth(c.id)}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "absolute inset-y-0 z-20 cursor-col-resize touch-none",
          // The last column's line sits 10px past the column with its grip to the left of it, so nothing
          // sticks out past the row (that drew a sideways scroll bar with nothing to scroll).
          // A column carrying the select circle after it ends before the circle: its line, and the edge to
          // drag, sit in the middle of the space between its values and the circle, not past the circle.
          selectOn(c.id, "trail")
            ? "right-5 w-4 after:left-1/2"
            : k === columns.length - 1
            ? "-right-2.5 w-3 after:right-0"
            : side === "own"
              ? "right-[calc(var(--col-gap)/-2-8px)] w-4 after:left-1/2"
              : "left-[calc(var(--col-gap)/-2-8px)] w-4 after:left-1/2",
          "after:bg-foreground/15 hover:after:bg-foreground/40 after:absolute after:inset-y-1 after:w-px after:transition-all hover:after:inset-y-0",
          dragWidth?.id === c.id && "after:bg-foreground/60 after:inset-y-0.5 after:opacity-100",
        )}
      />
    )
  }
  const alignClass = (a?: DataListColumn<T>["align"]) =>
    a === "end" ? "justify-end text-right" : a === "center" ? "justify-center text-center" : ""

  const onRowContext = (id: string) => {
    if (bulkMenu && onSelectedChange && !picked.includes(id)) {
      onSelectedChange([id])
      anchor.current = id
    }
  }

  const selectAll = <ListCheckbox checked={allPicked} indeterminate={pickedHere > 0 && !allPicked} onToggle={toggleAll} label="Select all" />
  const header =
    headerStyle === "hidden" ? null : (
      /* A right-click on the titles offers to give every dragged column back to the list (owner,
         12/08/2026): the saved widths are cleared and the list is responsive again. */
      <ContextMenu>
      <ContextMenuTrigger
        data-list-head=""
        onContextMenu={(e) => e.stopPropagation()}
        render={
          <div
            role="row"
            className={cn(
              "sticky top-0 z-10 col-span-full grid h-9 grid-cols-subgrid items-center px-3",
              cards ? "bg-background" : "bg-card border-border/40 border-b",
              caps ? "text-[11px] font-semibold tracking-wide uppercase" : "text-[11px] font-medium",
            )}
          />
        }
      >
        {columns.map((c, i) => {
          const active = sort?.column === c.id
          const dir = active ? sort.dir : null
          return (
            <div
              key={c.id}
              role="columnheader"
              aria-sort={
                c.sortable ? (dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none") : undefined
              }
              style={lastBox(c.id, i, true)}
              className="relative min-w-0 select-none"
            >
              {i > 0 && lineSide(i - 1) === "next" ? grip(i - 1, "next") : null}
              {lineSide(i) === "own" ? grip(i, "own") : null}
              <div
                data-head={c.id}
                style={{ paddingRight: padOf(c.id) }}
                className={cn(
                  "flex min-w-0 items-center whitespace-nowrap",
                  reachClass(c, i),
                  c.overflow === "visible" ? "relative z-10 overflow-visible" : "overflow-hidden",
                  slots(c.id) ? "gap-(--gap)" : alignClass(c.align),
                )}
              >
              {arrowOn(c.id) ? <span aria-hidden="true" className="w-4 shrink-0" /> : null}
              {selectOn(c.id, "lead") ? selectAll : null}
              {c.sortable && onSortChange ? (
                <button
                  type="button"
                  onClick={() => sortBy(c.id)}
                  className={cn(
                    // The title is cut with "..." when the column is too narrow; the sort arrows always stay whole.
                    "hover:text-foreground -mx-1 inline-flex min-w-0 cursor-pointer items-center gap-1 rounded px-1 py-0.5 outline-none sf-focus",
                    // Buttons don't take text-transform from their parent, so CAPS is set here too.
                    caps && "uppercase",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <span className="truncate">{c.header}</span>
                  <SortIcon dir={dir} />
                </button>
              ) : (
                <span className={cn("truncate", caps ? "text-foreground/80" : "text-muted-foreground")}>{c.header}</span>
              )}
              {c.headerMenu ? <HeadMenu menu={c.headerMenu} caps={caps} /> : null}
              {selectOn(c.id, "trail") ? (
                <>
                  <span aria-hidden="true" className="-ml-(--gap) flex-1" />
                  {selectAll}
                </>
              ) : null}
              </div>
            </div>
          )
        })}
        {showEnd ? (
          <div role="columnheader">
            <span className="sr-only">Open</span>
          </div>
        ) : null}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem disabled={!sheet} onClick={() => commitWidths({})}>
          Reset column widths
        </ContextMenuItem>
      </ContextMenuContent>
      </ContextMenu>
    )

  const renderRow = (row: T, depth: number, last = false) => {
    const id = getRowId(row)
    const kids = depth === 0 ? kidsOf(row) : []
    const hasKids = kids.length > 0
    const kidsOpen = hasKids && openRows.includes(id)
    const sub = depth > 0
    const on = !sub && picked.includes(id)
    const open = expanded.includes(id)
    const muted = rowMuted?.(row) ?? false
    const band = rowBand?.(row) ?? false
    const visited = rowVisited?.(row) ?? false
    // A row with sub-rows folds on a click anywhere on it but its links and controls; other rows do the page's click.
    const folds = hasKids && !sub && foldOnRowClick
    const clickable = folds || !!onRowClick
    const act = () => (folds ? toggleOpenRow(id) : onRowClick?.(row))
    return (
      <div
        key={id}
        role="row"
        aria-level={children ? depth + 1 : undefined}
        aria-selected={selectable && !sub ? on : undefined}
        aria-expanded={renderExpanded ? open : hasKids ? kidsOpen : undefined}
        data-state={on ? "selected" : undefined}
        data-row-id={id}
        data-sub={sub ? "" : undefined}
        data-band={band ? "" : undefined}
        data-visited={visited ? "" : undefined}
        tabIndex={clickable ? 0 : undefined}
        onClick={clickable ? act : undefined}
        onKeyDown={
          clickable
            ? (e) => {
                if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault()
                  act()
                }
              }
            : undefined
        }
        onContextMenu={() => onRowContext(id)}
        className={cn(
          "group relative col-span-full grid grid-cols-subgrid items-center px-3 text-[13px] transition-colors outline-none",
          rowHeight[density],
          cards ? "bg-card border-border/60 rounded-lg border" : "border-border/40 border-b last:border-b-0",
          "hover:bg-muted/30 data-[state=selected]:bg-primary/5 focus-visible:bg-muted/40",
          clickable && "cursor-pointer",
          // A sum row: the muted band and bold figures a report gives its subtotals and totals.
          band && "bg-muted/60 font-semibold hover:bg-muted/80",
          // The row the person just left: the hover shade, kept.
          visited && !band && "bg-muted/30",
          // A sub-row: a shade darker, so the parent reads as the line that speaks for it, with the
          // tree guide a sidebar draws for its sub-items: a line down from the parent and a tick in.
          sub && "bg-muted/20 hover:bg-muted/40",
          // The parent whose sub-rows are open shares their band, so the group reads as one.
          hasKids && kidsOpen && "bg-muted/20 hover:bg-muted/40",
          // The line runs under the parent's name (past its select circle and marker), as a sidebar's
          // sub-items hang under their parent's label.
          sub && columns[0]?.id === nameId && "before:bg-sidebar-border/70 after:border-sidebar-border/70 before:absolute before:top-0 before:bottom-0 before:left-[4.1rem] before:w-px after:absolute after:top-0 after:left-[4.1rem] after:h-1/2 after:w-3 after:border-b after:border-l",
          sub && last && "before:bottom-1/2",
        )}
      >
        {columns.map((c, i) => {
          const text = squeezes(c as DataListColumn<never>)
          const lead = slots(c.id) > 0
          const names = c.id === nameId
          // Longer than the column's settled width (the two-thirds rule or its cap): cut with "...", the
          // whole value on hover.
          const dragged = sized[c.id]
          const settled = dragged ?? widths[c.id]
          const whole = (text || dragged != null) && c.text && settled != null ? c.text(row) : ""
          const cut = !!whole && textWidth(whole, c.primary && !sub ? 500 : 400, 13) + (sub && names ? 20 : 0) > settled!
          const content = (
            <div
              role={lead ? undefined : "cell"}
              data-col={c.id}
              data-cut={cut ? "" : undefined}
              data-sized={dragged != null ? "" : undefined}
              title={cut ? whole : undefined}
              data-sub-cell={sub && names ? "" : undefined}
              onClick={c.interactive ? (e) => e.stopPropagation() : undefined}
              onKeyDown={c.interactive ? (e) => e.stopPropagation() : undefined}
              style={{
                ...lastBox(c.id, i),
                paddingRight: padOf(c.id),
                // A sub-row's name starts just past the tick: the tick ends 4.85rem from the row's edge, and
                // the cell starts after the row's padding and the parts in front of it. Moved off the first
                // place, the name is simply set in a little.
                paddingLeft: sub && names ? (i === 0 ? `max(0rem, ${4.35 - leadSlots(c.id) * 2.5}rem)` : "1.25rem") : undefined,
                // Only a column the list could not measure needs its cap on the cell; the others have it in their track.
                maxWidth: dragged != null || widths[c.id] != null ? undefined : capOf(c as DataListColumn<never>),
              }}
              className={cn(
                "min-w-0 whitespace-nowrap",
                reachClass(c, i),
                // Text columns cut what doesn't fit with "...". Other columns line their parts up in a row,
                // clipped at the column, unless the column asks to spill over its neighbours.
                text ? "truncate" : c.overflow === "visible" ? "relative z-10 flex items-center gap-1.5 overflow-visible" : "flex items-center gap-1.5 overflow-hidden",
                text && c.align === "end" && "text-right",
                !text && alignClass(c.align),
                lead && "flex-1",
                muted && !c.interactive && "opacity-50",
              )}
            >
              {c.cell(row)}
            </div>
          )
          if (!lead) return <React.Fragment key={c.id}>{content}</React.Fragment>
          const circle = (
            <div className="flex shrink-0">
              {sub ? <span aria-hidden="true" className="inline-block size-4" /> : <ListCheckbox checked={on} onToggle={(e) => toggle(id, e)} label="Select row" />}
            </div>
          )
          return (
            <div key={c.id} role="cell" style={lastBox(c.id, i, true)} className="flex min-w-0 items-center gap-(--gap)">
              {arrowOn(c.id) ? (
                <div className="flex shrink-0">
                  <button
                    type="button"
                    aria-label={open ? "Collapse row" : "Expand row"}
                    aria-expanded={open}
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleExpanded(id)
                    }}
                    className="text-muted-foreground hover:text-foreground -m-1 flex size-6 cursor-pointer items-center justify-center rounded outline-none sf-focus"
                  >
                    <ChevronRightIcon className={cn("size-4 transition-transform", open && "rotate-90")} />
                  </button>
                </div>
              ) : null}
              {selectOn(c.id, "lead") ? circle : null}
              {content}
              {selectOn(c.id, "trail") ? circle : null}
            </div>
          )
        })}
        {showEnd ? (
          <div role="cell" className="flex justify-end">
            <ChevronRightIcon aria-hidden="true" className={cn("text-muted-foreground size-4", muted && "opacity-50")} />
          </div>
        ) : null}
        {renderExpanded && open ? (
          <div
            className="text-muted-foreground col-span-full pt-1 pb-2 text-[13px] whitespace-normal"
            onClick={(e) => e.stopPropagation()}
          >
            {renderExpanded(row)}
          </div>
        ) : null}
      </div>
    )
  }
  const body = rows.flatMap((row) => {
    const parent = renderRow(row, 0)
    const kids = kidsOf(row)
    if (!kids.length || !openRows.includes(getRowId(row))) return [parent]
    return [parent, ...kids.map((kid, k) => renderRow(kid, 1, k === kids.length - 1))]
  })

  const grid = (
    <div
      role="table"
      aria-label={ariaLabel}
      className={cn("grid w-max min-w-full gap-x-(--col-gap)", sheet ? "justify-start" : "justify-between", cards && "gap-y-2")}
      data-sheet={sheet ? "" : undefined}
      style={
        {
          gridTemplateColumns: template,
          "--gap": "1.5rem",
          // The space between columns: 24px, or the shared gap frozen by the first drag.
          "--col-gap": colGap,
        } as React.CSSProperties
      }
    >
      {header}
      {offerAll ? (
        <div
          role="row"
          className="bg-primary/5 text-muted-foreground col-span-full border-b border-border/40 px-3 py-1.5 text-center text-[12px]"
        >
          {everyPicked ? (
            <span>
              All {everyCount.toLocaleString("en-US")} selected.{" "}
              <button type="button" className="text-foreground underline-offset-2 hover:underline" onClick={() => onSelectedChange?.([])}>
                Clear
              </button>
            </span>
          ) : (
            <span>
              {pickedHere.toLocaleString("en-US")} on this page selected.{" "}
              <button type="button" className="text-foreground underline-offset-2 hover:underline" onClick={selectEveryRow}>
                Select all {everyCount.toLocaleString("en-US")}
              </button>
            </span>
          )}
        </div>
      ) : null}
      {body}
    </div>
  )

  const windowClass = cn(
    "min-h-0 flex-1 overflow-x-auto overflow-y-auto overscroll-contain select-auto",
    hideScrollbar,
    cards ? "" : "bg-card border-border/40 rounded-lg border",
  )

  return (
    <div ref={root} data-slot="data-list" className={cn("flex h-full min-h-0 flex-col gap-3", className)}>
      {rows.length === 0 ? (
        <div className="bg-card text-muted-foreground border-border/40 rounded-lg border p-12 text-center text-[13px]">
          {empty}
        </div>
      ) : (
        <>
          <div className="relative flex min-h-0 flex-1 flex-col">
            {bulkMenu ? (
              <ContextMenu>
                {/* The menu is about rows: it opens on a row (which it then acts on) or, with rows already
                    picked, anywhere in the list. A right-click on the titles or on empty room with nothing
                    picked is left to the browser. */}
                <ContextMenuTrigger
                  render={<div ref={desktop} className={windowClass} />}
                  onContextMenuCapture={(e) => {
                    const onRow = e.target instanceof Element && !!e.target.closest("[data-row-id]")
                    // The titles have their own menu (reset column widths); let the click reach it.
                    const onHead = e.target instanceof Element && !!e.target.closest("[data-list-head]")
                    if (!onRow && !onHead && picked.length === 0) e.stopPropagation()
                  }}
                >
                  {grid}
                </ContextMenuTrigger>
                <ContextMenuContent>{bulkMenu(picked)}</ContextMenuContent>
              </ContextMenu>
            ) : (
              <div ref={desktop} className={windowClass}>
                {grid}
              </div>
            )}
            <OverlayScrollbar target={desktop} axis="x" />
            {scrollbars === "both" ? <OverlayScrollbar target={desktop} axis="y" /> : null}
          </div>
        </>
      )}
      {footer}
    </div>
  )
}

/* ---------- Cell parts ---------- */

type Tone = "neutral" | "blue" | "green" | "amber" | "orange" | "red" | "purple"

const tones: Record<Tone, { soft: string; outline: string; solid: string; text: string }> = {
  neutral: {
    soft: "bg-muted text-foreground/80",
    outline: "border-border text-foreground/80",
    solid: "bg-foreground text-background",
    text: "text-muted-foreground",
  },
  blue: {
    soft: "bg-blue-500/15 text-blue-700 dark:text-blue-400",
    outline: "border-blue-500/60 text-blue-700 dark:text-blue-400",
    solid: "bg-blue-600 text-white",
    text: "text-blue-700 dark:text-blue-400",
  },
  green: {
    soft: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    outline: "border-emerald-500/60 text-emerald-700 dark:text-emerald-400",
    solid: "bg-emerald-600 text-white",
    text: "text-emerald-700 dark:text-emerald-400",
  },
  amber: {
    soft: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
    outline: "border-amber-500/60 text-amber-700 dark:text-amber-400",
    solid: "bg-amber-500 text-white",
    text: "text-amber-700 dark:text-amber-400",
  },
  orange: {
    soft: "bg-orange-500/15 text-orange-700 dark:text-orange-400",
    outline: "border-orange-500/60 text-orange-700 dark:text-orange-400",
    solid: "bg-orange-500 text-white",
    text: "text-orange-700 dark:text-orange-400",
  },
  red: {
    soft: "bg-red-500/15 text-red-700 dark:text-red-400",
    outline: "border-red-500/60 text-red-700 dark:text-red-400",
    solid: "bg-red-600 text-white",
    text: "text-red-700 dark:text-red-400",
  },
  purple: {
    soft: "bg-violet-500/15 text-violet-700 dark:text-violet-400",
    outline: "border-violet-500/60 text-violet-700 dark:text-violet-400",
    solid: "bg-violet-600 text-white",
    text: "text-violet-700 dark:text-violet-400",
  },
}

/**
 * A short label: status (Active, Paused), role (Hub admin), tag (1st, DL), flag
 * (Plan adjustment) or result (Confirmed). "soft" is a tinted pill, "outline"
 * a bordered pill, "solid" a filled pill, "text" colored CAPS text with no pill.
 */
function ListBadge({
  tone = "neutral",
  variant = "soft",
  size = "default",
  className,
  ...props
}: React.ComponentProps<"span"> & {
  tone?: Tone
  variant?: "soft" | "outline" | "solid" | "text"
  size?: "default" | "sm"
}) {
  return (
    <span
      data-slot="list-badge"
      className={cn(
        "inline-flex shrink-0 items-center font-medium whitespace-nowrap",
        variant === "text"
          ? "text-[11px] tracking-wide uppercase"
          : cn(
              "rounded-full",
              size === "sm" ? "h-4 px-1.5 text-[10px]" : "h-5 px-2 text-[11px]",
              variant === "outline" && "border",
            ),
        tones[tone][variant],
        className,
      )}
      {...props}
    />
  )
}

/**
 * The main name of a row, optionally a link, with a count and tags after it and
 * a second line under it.
 */
function ListTitle({
  children,
  href,
  onClick,
  count,
  tags,
  description,
  className,
}: {
  children: React.ReactNode
  href?: string
  onClick?: () => void
  /** Shown in parentheses after the name, for example the number of payments. */
  count?: number
  /** Small badges after the name. */
  tags?: React.ReactNode
  /** A second, muted line. */
  description?: React.ReactNode
  className?: string
}) {
  const link = !!(href || onClick)
  const name = link ? (
    <a
      href={href ?? "#"}
      onClick={(e) => {
        e.stopPropagation()
        if (onClick) {
          e.preventDefault()
          onClick()
        }
      }}
      className="truncate font-medium text-blue-700 underline-offset-2 hover:underline dark:text-blue-400"
    >
      {children}
    </a>
  ) : (
    <span className="truncate font-medium">{children}</span>
  )
  return (
    <span className={cn("flex min-w-0 flex-col", className)}>
      <span className="flex min-w-0 items-center gap-1.5">
        {name}
        {count != null ? <span className="text-muted-foreground shrink-0 tabular-nums">({count})</span> : null}
        {tags}
      </span>
      {description ? <span className="text-muted-foreground truncate text-[11px]">{description}</span> : null}
    </span>
  )
}

/** Monospace text: email senders, API keys, codes, "1.32 vs 1.30". Long text is cut with "...". */
function ListMono({ className, ...props }: React.ComponentProps<"span">) {
  return <span className={cn("truncate font-mono text-[12px]", className)} {...props} />
}

/** Secondary text: domains, sources ("Manual"), lists of names. */
function ListMuted({ className, ...props }: React.ComponentProps<"span">) {
  return <span className={cn("text-muted-foreground truncate", className)} {...props} />
}

/*
 * A multi-line text field inside a row, for notes, like the Notes column on
 * the Sales Deals table: 64px tall, as wide as its column, and the person can
 * drag its corner to make it taller. The text is saved when they leave the
 * field. While saving is true the field is locked. Give its column
 * interactive: true so clicks stay in the field instead of opening the row.
 */
function ListTextarea({
  value,
  onValueChange,
  saving = false,
  maxLength = 4000,
  placeholder,
  className,
  "aria-label": ariaLabel,
}: {
  value: string
  /** Called with the new text when the person leaves the field. */
  onValueChange: (value: string) => void
  /** Locks the field while the app saves. */
  saving?: boolean
  maxLength?: number
  placeholder?: string
  className?: string
  "aria-label"?: string
}) {
  const [draft, setDraft] = React.useState(value)
  React.useEffect(() => setDraft(value), [value])
  return (
    <textarea
      value={draft}
      placeholder={placeholder}
      aria-label={ariaLabel}
      maxLength={maxLength}
      disabled={saving}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== value) onValueChange(draft)
      }}
      className={cn(
        "border-input dark:bg-input/30 placeholder:text-muted-foreground block min-h-16 w-full resize-y rounded-md border bg-transparent px-2 py-1 text-sm outline-none disabled:opacity-50",
        "sf-focus",
        // No scroll bar inside the box (owner, 12/08/2026): a long note still scrolls with the wheel,
        // the keys or by dragging the corner taller.
        "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    />
  )
}

/** How wide a notes column starts out (owner, 12/08/2026). The person can drag it wider. */
const NOTES_WIDTH = 200

/**
 * The notes column of a list: a ListTextarea in every row, 200px wide by default whatever the notes
 * say, with no scroll bar inside the box. Return null from `value` for a row that takes no note (a
 * sub-row). Use it on every list that has notes, so they all start the same.
 */
function notesColumn<T>({
  id = "notes",
  header = "Notes",
  value,
  onValueChange,
  saving,
  label,
  fieldClassName,
  maxLength,
}: {
  id?: string
  header?: React.ReactNode
  /** The row's note, or null when the row has no notes box. */
  value: (row: T) => string | null
  /** Called with the new text when the person leaves the box. */
  onValueChange: (row: T, value: string) => void
  /** True while the app is saving this row's note. */
  saving?: (row: T) => boolean
  /** What a screen reader calls the box, such as "Notes for Acme". */
  label?: (row: T) => string
  /** Extra classes for a row's box, such as a tint. */
  fieldClassName?: (row: T) => string | undefined
  maxLength?: number
}): DataListColumn<T> {
  return {
    id,
    header,
    size: NOTES_WIDTH,
    interactive: true,
    text: (row) => value(row) ?? "",
    cell: (row) => {
      const note = value(row)
      if (note == null) return null
      return (
        <ListTextarea
          value={note}
          aria-label={label?.(row) ?? "Notes"}
          saving={saving?.(row) ?? false}
          maxLength={maxLength}
          className={fieldClassName?.(row)}
          onValueChange={(next) => onValueChange(row, next)}
        />
      )
    },
  }
}

/** Shown when a cell has no value. */
function ListNone() {
  return (
    <span className="text-muted-foreground" aria-label="None">
      -
    </span>
  )
}

/** A number with lined-up digits. Put it in a column with align: "end". */
function ListNumber({
  value,
  format = "number",
  decimals,
  mono = false,
  className,
}: {
  value: number | null | undefined
  format?: "number" | "currency" | "percent"
  /** Defaults: 0 for numbers and percents, 2 for currency. */
  decimals?: number
  mono?: boolean
  className?: string
}) {
  if (value == null) return <ListNone />
  const d = decimals ?? (format === "currency" ? 2 : 0)
  const text =
    format === "currency"
      ? value.toLocaleString("en-US", {
          style: "currency",
          currency: "USD",
          minimumFractionDigits: d,
          maximumFractionDigits: d,
        })
      : format === "percent"
        ? `${value.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}%`
        : value.toLocaleString("en-US", {
            minimumFractionDigits: d,
            maximumFractionDigits: d,
          })
  return <span className={cn("tabular-nums", mono && "font-mono text-[12px]", className)}>{text}</span>
}

/** mm/dd/yyyy, or with time "mm/dd/yyyy, h:mm AM". Shown in America/New_York unless a zone is given. */
function formatListDate(date: Date, withTime = false, timeZone = "America/New_York") {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  )
  const day = `${parts.month}/${parts.day}/${parts.year}`
  return withTime ? `${day}, ${parts.hour}:${parts.minute} ${parts.dayPeriod}` : day
}

/** A date, with an optional small line under it ("Submitted 11/17/2026, 4:50 PM"). */
function ListDate({
  date,
  time = false,
  description,
  timeZone,
  className,
}: {
  date: Date | null | undefined
  time?: boolean
  description?: React.ReactNode
  timeZone?: string
  className?: string
}) {
  if (!date) return <ListNone />
  return (
    <span className={cn("flex flex-col", className)}>
      <span className="tabular-nums">{formatListDate(date, time, timeZone)}</span>
      {description ? <span className="text-muted-foreground text-[11px] tabular-nums">{description}</span> : null}
    </span>
  )
}

export {
  DataList,
  ListBadge,
  ListCheckbox,
  ListColumnsMenu,
  ListDate,
  ListMono,
  ListMuted,
  ListNone,
  ListNumber,
  ListTextarea,
  notesColumn,
  ListTitle,
  SortIcon,
  formatListDate,
  sortRows,
  useListColumns,
}
export type { DataListColumn, DataListProps, ListSort }
