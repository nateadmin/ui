"use client"

import * as React from "react"
import {
  BookmarkIcon,
  ChevronDownIcon,
  CircleDotIcon,
  DownloadIcon,
  EllipsisVerticalIcon,
  FolderOpenIcon,
  ListFilterIcon,
  MailIcon,
  PlusIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  SaveIcon,
  SearchIcon,
  Trash2Icon,
  FunnelIcon,
  XIcon,
} from "lucide-react"
import { CalendarRangeIcon, CheckIcon as TreeCheckIcon, ChevronRightIcon as TreeChevronIcon, ChevronsDownUpIcon, ChevronsUpDownIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DatePicker } from "@/components/ui/date-picker"
import { DateRangePicker, defaultDatePresets, type DateRangePreset } from "@/components/ui/date-range-picker"
import { EmailInput, isEmail } from "@/components/ui/email-input"
import { Input } from "@/components/ui/input"
import { MultiSelect } from "@/components/ui/multi-select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

/*
 * The bar that sits on top of a list, table, or board.
 * One component, built from parts. A page includes only the parts it needs:
 *
 *   <Toolbar>
 *     <ToolbarViews />         Board / List. Four or more views become a dropdown. Always first.
 *     <ToolbarReportLibrary /> saved reports in categories, Save as report, Update (reports pages). Always first.
 *     <ToolbarSearch />        fills the free space. First, or right after the report, view or tab dropdown.
 *     <ToolbarTabs />          status tabs with counts (Active 12, Monitor 3). As a dropdown: first.
 *                              As open tabs: second, after the search.
 *     <ToolbarDateRange />     From / To pickers plus presets (Today, 7 days, ...)
 *     <ToolbarCount />         "6,113 rows"
 *     <ToolbarFilter />        one per filter, single or multi-select
 *     <ToolbarFilterDialog />  the Filters button (a funnel, icon only) that drops every filter down under it
 *     <ToolbarActions>         pushed to the right edge
 *       <Button>New project</Button>
 *     </ToolbarActions>
 *   </Toolbar>
 *   <ToolbarActiveFilters />   applied filters as removable chips, under the bar
 *
 * Every control is the same height, so any mix lines up. Dropdown buttons are
 * sized to their longest possible text, so they never change width when the
 * selection changes. On narrow screens the parts wrap onto new rows.
 */

/*
 * labels: "show" (default) shows every part's text. "icons" shows icons only,
 * so the bar takes fewer rows; the text stays readable by screen readers.
 * "icons-on-phones" does that below 640px only. Wrap your own text in
 * <ToolbarLabel> (for example a "New project" button) so it follows along.
 *
 * Every part stretches so the bar is always full width, on one row or on
 * several: a bar never ends in empty space (owner, 11/27/2026). Tabs take
 * the free room first; dropdowns are as wide as the text they show and then
 * share the rest evenly; the actions stay pushed to the right edge at their
 * own size, every button the same height.
 */
/* Below 640px. */
function usePhone() {
  const query = "(max-width: 639px)"
  // Starts false on the server and in the browser's first pass, so a server-rendered page matches;
  // the real answer is read before the first paint.
  const [phone, setPhone] = React.useState(false)
  React.useLayoutEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setPhone(mq.matches)
    on()
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return phone
}

function Toolbar({
  className,
  labels = "show",
  ...props
}: React.ComponentProps<"div"> & { labels?: "show" | "icons" | "icons-on-phones" }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [wrapped, setWrapped] = React.useState(false)
  // Tight: the parts did not fit on one row at their usual widths, so every field starts from its small
  // width instead and they share the row (owner, 12/08/2026: a laptop window dropped Expand All and Export
  // to a second row). The bar only wraps when even the small widths do not fit. It goes back to the usual
  // widths once it is wider than the width it last wrapped at.
  const [tight, setTight] = React.useState(false)
  const tightAt = React.useRef<number | null>(null)
  const phone = usePhone()
  const icons = labels === "icons" || (labels === "icons-on-phones" && phone)

  // Wrapped when the visible parts don't all sit on the same line.
  const measure = React.useCallback(() => {
    const el = ref.current
    if (!el) return
    const tops = new Set<number>()
    for (const child of Array.from(el.children) as HTMLElement[]) {
      if (child.offsetWidth === 0 && child.offsetHeight === 0) continue
      // Popups add 1px focus-trap spans beside their button while open; they aren't parts of the bar.
      if (child.hasAttribute("data-base-ui-focus-guard")) continue
      const position = getComputedStyle(child).position
      if (position === "fixed" || position === "absolute") continue
      tops.add(Math.round((child.offsetTop + child.offsetHeight / 2) / 8))
    }
    const wrappedNow = tops.size > 1
    if (!tight && wrappedNow) {
      tightAt.current = el.clientWidth
      setTight(true)
      return
    }
    if (tight && tightAt.current != null && el.clientWidth > tightAt.current) {
      tightAt.current = null
      setTight(false)
      return
    }
    setWrapped(wrappedNow)
  }, [tight])
  React.useLayoutEffect(measure)
  React.useLayoutEffect(measure, [icons])
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [measure])

  return (
    <div
      ref={ref}
      role="toolbar"
      data-slot="toolbar"
      data-labels={labels}
      data-icons={icons ? "true" : undefined}
      data-wrapped={wrapped ? "true" : undefined}
      data-tight={tight ? "true" : undefined}
      className={cn(
        "bg-card text-card-foreground flex w-full flex-wrap items-center gap-2 rounded-xl border p-2",
        // Who takes the free room on a row (owner, 12/09/2026). With a search on the bar, the search takes
        // it all and every other field and dropdown stays as wide as its own text: a filter like Access or
        // App is small, the search is long. With no search, the fields and dropdowns share the room so the
        // row is full. A bar that ran out of room (tight, see above) shares it as well, search included.
        // The tabs keep their own, far larger, grow so they take the free room first; buttons (Expand All, Export, Chat), the count, spacers (data-toolbar-spacer)
        // and the actions stay at their size (a grown Expand All squeezed the tabs, 11/27/2026). Never keyed
        // on aria-hidden: an open popup marks every other part aria-hidden for screen readers, and keying on
        // it handed the open picker all the free room, so the bar moved on every click (owner, 11/30/2026:
        // nothing on the bar ever changes width).
        "[&:not([data-icons])>[data-slot=toolbar-search]]:grow-[1000]",
        "[&:not([data-icons]):not(:has(>[data-slot=toolbar-search]))>*:not([data-toolbar-spacer]):not([data-base-ui-focus-guard]):not([data-slot=toolbar-actions]):not([data-slot=toolbar-tabs]):not([data-slot=toolbar-fold-all]):not([data-slot=toolbar-count]):not([data-slot=toolbar-export]):not([data-slot=button]):not(button:not([data-slot]))]:grow-[1000]",
        "[&[data-tight]:not([data-icons])>*:not([data-toolbar-spacer]):not([data-base-ui-focus-guard]):not([data-slot=toolbar-actions]):not([data-slot=toolbar-tabs]):not([data-slot=toolbar-fold-all]):not([data-slot=toolbar-count]):not([data-slot=toolbar-export]):not([data-slot=button]):not(button:not([data-slot]))]:grow-[1000]",
        // Tight with a search: a dropdown still stops at the width of its own text, and the search takes the rest.
        "[&[data-tight]:not([data-icons]):has(>[data-slot=toolbar-search])>[data-slot=toolbar-filter]]:max-w-fit [&[data-tight]:not([data-icons]):has(>[data-slot=toolbar-search])>[data-slot=toolbar-tree-filter]]:max-w-fit [&[data-tight]:not([data-icons]):has(>[data-slot=toolbar-search])>[data-slot=multi-select-trigger]]:max-w-fit",
        // Tight (see above): every field, the search too, starts from 7rem, then they share the row. The date
        // range keeps its own width, it never cuts a date.
        "[&[data-tight]:not([data-icons])>*:not([data-toolbar-spacer]):not([data-base-ui-focus-guard]):not([data-slot=toolbar-actions]):not([data-slot=toolbar-tabs]):not([data-slot=toolbar-fold-all]):not([data-slot=toolbar-count]):not([data-slot=toolbar-export]):not(button:not([data-slot])):not([data-slot=toolbar-search]):not([data-slot=date-range-trigger])]:basis-28",
        "[&[data-tight]:not([data-icons])>[data-slot=toolbar-search]]:min-w-28 [&[data-tight]:not([data-icons])>[data-slot=toolbar-search]]:basis-28",
        // Wrapped: no row ends in empty space. Fields grow a thousand times more than buttons, so beside a
        // field a button keeps its size; on a row of buttons alone (Export by itself) they fill the row.
        "[&[data-wrapped]:not([data-icons])>[data-slot=toolbar-actions]]:grow [&[data-wrapped]:not([data-icons])>[data-slot=toolbar-actions]>*]:grow [&[data-wrapped]:not([data-icons])>[data-slot=toolbar-export]]:grow [&[data-wrapped]:not([data-icons])>button:not([data-slot])]:grow",
        // Where the leading parts sit, on every bar, whatever order the page wrote them in (owner, 12/08/2026).
        // A picker of what is being looked at comes first: the report dropdown, a view switch, saved views, and
        // the tabs once they are a dropdown. The search follows it, and is first when there is none. Tabs shown
        // as open tabs come second, after the search (the Collections queue). Every other part keeps its place.
        "[&>[data-slot=toolbar-report-library]]:-order-3 [&>[data-slot=toolbar-views]]:-order-3 [&>[data-slot=toolbar-saved-views]]:-order-3 [&>[data-slot=toolbar-tabs][data-dropdown]]:-order-3",
        "[&>[data-slot=toolbar-search]]:-order-2 [&>[data-slot=toolbar-tabs]:not([data-dropdown])]:-order-1",
        // The icon squares are one group at the bar's right end, with nothing between them (owner,
        // 12/08/2026): Expand All, Status, the date range, Filters, Export, and Columns all the way to the
        // right. Every part with a name on it (fields, dropdowns, Chat, Add user, the page's own actions)
        // sits before the group. People learn the icons, and the bar keeps its room for the search and tabs.
        "[&>[data-slot=toolbar-fold-all]]:order-1 [&>[data-slot=toolbar-filter][data-status]]:order-2 [&>[data-slot=date-range-trigger]]:order-3 [&>[data-slot=toolbar-filter-dialog]]:order-4 [&>[data-slot=customize-menu-trigger]]:order-6",
        // Columns is the last square on every bar (owner, 12/09/2026): Export sits just before it, and only the
        // page's main action may come after it.
        // The page's main action (Add user, New task: the filled button) is the last thing on the bar, to the
        // right of every icon square (owner, 12/09/2026: the call to action is always on the far right). The
        // actions slot follows it there when it holds one, and inside the slot it comes after Export. It is found
        // by its fill, so an app's own copy of Button is placed the same way.
        "[&>[data-slot=button][class~=bg-primary]]:order-7 [&>[data-slot=toolbar-actions]:has(>[data-slot=button][class~=bg-primary])]:order-7 [&_[data-slot=toolbar-actions]>[data-slot=button][class~=bg-primary]]:order-[10000]",
        // One filled button per bar (owner, 12/09/2026): beside a page's filled main action Export is a plain
        // square that turns blue only under the pointer; where Export is the only action it stays filled.
        "[&:has([data-slot=button][class~=bg-primary])_[data-slot=toolbar-export]:not(:hover)]:border-border [&:has([data-slot=button][class~=bg-primary])_[data-slot=toolbar-export]:not(:hover)]:bg-background [&:has([data-slot=button][class~=bg-primary])_[data-slot=toolbar-export]:not(:hover)]:text-foreground dark:[&:has([data-slot=button][class~=bg-primary])_[data-slot=toolbar-export]:not(:hover)]:border-input dark:[&:has([data-slot=button][class~=bg-primary])_[data-slot=toolbar-export]:not(:hover)]:bg-input/30",
        // Export alone in the actions slot still takes Export's place.
        "[&>[data-slot=toolbar-actions]:has(>[data-slot=toolbar-export]:only-child)]:order-5 [&>[data-slot=toolbar-export]]:order-5 [&_[data-slot=toolbar-actions]>[data-slot=toolbar-export]]:order-last [&:not(:has(>[data-slot=toolbar-actions]))>[data-slot=toolbar-export]]:ml-auto",
        // Where Export is the only action it IS the page's call to action, so it takes the main action's place:
        // last on the bar, after Columns (owner, 12/09/2026: a filled Export sat left of Columns on Sales Rep
        // Commissions). Beside a filled main action it stays a plain square before Columns, as above.
        "[&:not(:has([data-slot=button][class~=bg-primary]))>[data-slot=toolbar-export]]:order-7 [&:not(:has([data-slot=button][class~=bg-primary]))>[data-slot=toolbar-actions]:has(>[data-slot=toolbar-export]:only-child)]:order-7",
        // The same when that Export shares the actions slot with a plain named button (Billing Rep Commissions:
        // "Send Email Report" beside Export). The slot steps aside so each part is placed by the bar itself: the named
        // button stays with the named parts and Export goes last.
        "[&:not(:has([data-slot=button][class~=bg-primary]))>[data-slot=toolbar-actions]:has(>[data-slot=toolbar-export]):not(:has(>[data-slot=toolbar-export]:only-child))]:contents [&:not(:has([data-slot=button][class~=bg-primary]))>[data-slot=toolbar-actions]:not(:has(>[data-slot=toolbar-export]:only-child))>[data-slot=toolbar-export]]:order-7",
        // The square is the smallest thing on a bar (owner, 12/09/2026: a two-letter "TR" button sat 32px wide
        // in a 36px bar). No button, the library's or a page's own, is ever narrower than it is tall. Written
        // with :where() so it is only a floor: a part that sets its own minimum width keeps it.
        "[:where(&)>button]:min-w-9 [:where(&)>[data-slot=toolbar-actions]>*]:min-w-9 [:where(&)>[data-slot=toolbar-field]_button]:min-w-9",
        // One height for every field on a bar, 36px (owner, 12/08/2026: an app's own ISO and Underwriter
        // pickers sat at 32px beside 36px filters). It reaches a picker however the page wrapped it.
        "[&_[data-slot=combobox-chips]]:min-h-9 [&_[data-slot=input]]:h-9 [&_[data-slot=select-trigger]]:h-9! [&_[data-slot=combobox-trigger]]:h-9",
        // Icons only: hide text and dropdown arrows, show the stand-in icons.
        "[&[data-icons]_[data-toolbar-label]]:sr-only [&[data-icons]_[data-toolbar-chevron]]:hidden [&[data-icons]_[data-toolbar-icon]]:block",
        // Icons only: every button with a label starts as a 36px square.
        "[&[data-icons]_button:has([data-toolbar-label])]:relative [&[data-icons]_button:has([data-toolbar-label])]:h-9! [&[data-icons]_button:has([data-toolbar-label])]:w-9! [&[data-icons]_button:has([data-toolbar-label])]:min-w-0! [&[data-icons]_button:has([data-toolbar-label])]:max-w-none! [&[data-icons]_button:has([data-toolbar-label])]:shrink-0 [&[data-icons]_button:has([data-toolbar-label])]:justify-center! [&[data-icons]_button:has([data-toolbar-label])]:gap-0! [&[data-icons]_button:has([data-toolbar-label])]:p-0!",
        "[&[data-icons]_[data-slot=toolbar-views]_button]:h-8! [&[data-icons]_[data-slot=toolbar-views]_button]:w-8! [&[data-icons]_[data-slot=toolbar-views]_button]:grow",
        // Icons only: search asks for less room before it wraps, so it can share a row with the icons.
        "[&[data-icons]>[data-slot=toolbar-search]]:basis-48",
        // Icons only: the Filters count sits on the icon's corner.
        "[&[data-icons]_[data-toolbar-badge]]:absolute [&[data-icons]_[data-toolbar-badge]]:-top-1.5 [&[data-icons]_[data-toolbar-badge]]:-right-1.5 [&[data-icons]_[data-toolbar-badge]]:h-4 [&[data-icons]_[data-toolbar-badge]]:min-w-4 [&[data-icons]_[data-toolbar-badge]]:text-[10px]",
        // Icons only: the bar never leaves empty space. Fields (search, tabs) take
        // nearly all the free room on their row, so icons beside them stay square;
        // on a row of icons alone, the icons widen evenly to fill it.
        "[&[data-icons]>*:not([data-toolbar-spacer]):not([data-base-ui-focus-guard])]:grow [&[data-icons]>[data-toolbar-fill]]:grow-[100000]",
        className,
      )}
      {...props}
    />
  )
}

/** Text inside a toolbar part that hides when the toolbar shows icons only. */
function ToolbarLabel({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-toolbar-label="" className={cn("truncate", className)} {...props} />
}

/* Dropdown arrow: hidden in icons-only mode, and pushed to the right edge when the part stretches. */
function Chevron() {
  return <ChevronDownIcon aria-hidden="true" data-toolbar-chevron="" className="text-muted-foreground ml-auto" />
}

/* An icon that only shows in icons-only mode, for parts that have no icon of their own. */
function StandInIcon({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden="true" data-toolbar-icon="" className="hidden [&_svg]:size-4">
      {children}
    </span>
  )
}

/* The one rule for every dropdown on a bar (owner, 12/03/2026: "there should be a rule in our component
   library that never allows that to happen"): picking a value never changes the field's width, so nothing
   else on the bar moves either. Every text the field can show sits in the same grid cell, the one in use
   visible and the rest invisible, so the field is always as wide as its widest text. One text is capped at
   11rem and cut with "..." past that, so a single long name cannot take the bar. This replaces the 11/30/2026
   rule that sized the field to the text in use, which made the whole bar shift on every pick. */
type StableItem = {
  key: string
  node: React.ReactNode
  /** Shown inside the room the other texts reserve, cut with "..." past it, and never widens the field. */
  fits?: boolean
  /** The whole text, for the hover tip of a text that can be cut. */
  title?: string
}

function StableLabel({ items, active }: { items: StableItem[]; active: string }) {
  const current = items.find((item) => item.key === active) ?? items[0]
  if (!current) return null
  return (
    <span data-toolbar-label="" className="grid min-w-0 overflow-hidden text-left">
      {items.filter((item) => !item.fits || item === current).map((item) => (
        // A row, so an icon or a color dot sits beside the text, never above it.
        <span
          key={item.key}
          aria-hidden={item === current ? undefined : true}
          data-current={item === current ? "" : undefined}
          title={item.title}
          className={cn(
            "col-start-1 row-start-1 flex max-w-44 min-w-0 items-center gap-2 overflow-hidden whitespace-nowrap [&>*:not(.truncate)]:shrink-0",
            // Zero width of its own, then stretched to the cell: it takes the room that is there and asks for none.
            item.fits && "w-0 min-w-full",
            item !== current && "invisible",
          )}
        >
          {item.node}
        </span>
      ))}
    </span>
  )
}

function Dot({ color }: { color?: string }) {
  if (!color) return null
  return <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: color }} />
}

/* Every dropdown trigger on the toolbar follows one rule: same height, and as wide as the widest text it
   can show (see StableLabel), so it never changes width. Beside a search it stays that wide and the search
   takes the free room; on a bar with no search the dropdowns share the free room evenly (the Toolbar's
   grow rule). When a row runs short the dropdowns give way together, down to 7rem, with "...". */
const triggerClass = "min-w-28 shrink gap-2 overflow-hidden font-normal"

/* ---------- Views ---------- */

type ToolbarView = {
  value: string
  label: string
  icon?: React.ReactNode
  /** Optional number shown after the label, for example how many items the view holds. */
  count?: number
}

function Count({ value }: { value?: number }) {
  if (value == null) return null
  return <span className="text-xs tabular-nums opacity-70">{value.toLocaleString("en-US")}</span>
}

/** Up to three views show as a segmented switch. Four or more show as a dropdown. */
const MAX_TOGGLE_VIEWS = 3

function ToolbarViews({
  views,
  value,
  onValueChange,
  className,
  "aria-label": ariaLabel = "View",
}: {
  views: ToolbarView[]
  value: string
  onValueChange: (value: string) => void
  className?: string
  "aria-label"?: string
}) {
  if (views.length > MAX_TOGGLE_VIEWS) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="lg"
              data-slot="toolbar-views"
              aria-label={ariaLabel}
              className={cn(triggerClass, className)}
            />
          }
        >
          <StandInIcon>{views.find((v) => v.value === value)?.icon}</StandInIcon>
          <StableLabel
            active={value}
            items={views.map((v) => ({
              key: v.value,
              node: (
                <>
                  <span className="[&_svg:not([class*='size-'])]:size-4 flex">{v.icon}</span>
                  {v.label}
                  <Count value={v.count} />
                </>
              ),
            }))}
          />
          <Chevron />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuRadioGroup value={value} onValueChange={(v: unknown) => onValueChange(String(v))}>
            {views.map((v) => (
              <DropdownMenuRadioItem key={v.value} value={v.value} closeOnClick>
                {v.icon}
                {v.label}
                <Count value={v.count} />
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <ToggleGroup
      data-slot="toolbar-views"
      value={[value]}
      onValueChange={(next: unknown[]) => {
        const picked = next.at(-1)
        if (typeof picked === "string") onValueChange(picked)
      }}
      spacing={1}
      aria-label={ariaLabel}
      className={cn("bg-muted shrink-0 rounded-lg p-0.5", className)}
    >
      {views.map((view) => (
        <ToggleGroupItem
          key={view.value}
          value={view.value}
          className="text-muted-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary grow h-8 px-3"
        >
          {view.icon}
          <ToolbarLabel>
            {view.label}
            {view.count != null ? (
              <>
                {" "}
                <Count value={view.count} />
              </>
            ) : null}
          </ToolbarLabel>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/* ---------- Tabs (status tabs that filter the list) ---------- */

type ToolbarTab = {
  value: string
  label: string
  count?: number
  /** A small red dot inside the tab, for example unread replies in that bucket. */
  dot?: boolean
}

/* The most room a set of tabs (by their values) has needed on any bar, kept while the page is open. */
const tabsRoomNeeded = new Map<string, number>()

/** Tabs that filter the list by status, like Active, Monitor, Defaulted. Unlike views,
    they stay tabs at any number. When the row of tabs is wider than the whole toolbar (a
    small screen), it turns into a dropdown with the same choices (owner, 11/25/2026). A page
    that wants its tabs open whatever the width passes collapse={false}: the tabs then wrap
    onto their own row instead (owner, 12/03/2026). */
function ToolbarTabs({
  tabs,
  value,
  onValueChange,
  stretch = true,
  collapse = true,
  collapseBelow,
  className,
  "aria-label": ariaLabel = "Status",
}: {
  tabs: ToolbarTab[]
  value: string
  onValueChange: (value: string) => void
  /** Fill the free space on the row, with tabs sharing it evenly (the default; false keeps the tabs at their own width). */
  stretch?: boolean
  /**
   * The page's own floor, in pixels of the bar's inside width: below it the tabs are a dropdown whatever
   * this bar holds. A page whose tabs sit on different bars (each tab with its own filters) passes the
   * room its widest bar needs, so every tab gives the same answer from the first load on (owner,
   * 11/30/2026: never tabs on one tab of a page and a dropdown on another).
   */
  collapseBelow?: number
  /** False keeps the tabs as tabs at every width; they wrap to their own row when the bar is narrow. */
  collapse?: boolean
  className?: string
  "aria-label"?: string
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const probe = React.useRef<HTMLDivElement>(null)
  const [dropdown, setDropdown] = React.useState(false)
  const groupKey = tabs.map((tab) => tab.value).join("\u0000")

  // The tabs' natural width (a hidden copy that is always laid out) against the room left on the bar
  // once the other parts have their own width: when the tabs and the filters would not fit on one row,
  // the tabs become a dropdown (owner, 11/25/2026). The other parts are read with their growth off,
  // since they grow into whatever the tabs leave, which would make the answer depend on itself.
  // One answer for the whole page: the same tabs on different bars (each tab of a page has its own bar
  // with its own filters) remember the most room any of those bars needed, so when one tab's bar needs
  // the dropdown every tab shows the dropdown, instead of tabs here and a dropdown there (owner, 11/30/2026).
  const measure = React.useCallback(() => {
    const self = ref.current
    const bar = self?.closest<HTMLElement>("[data-slot=toolbar]")
    const copy = probe.current?.firstElementChild as HTMLElement | null
    if (!self || !bar || !copy) return
    const styles = getComputedStyle(bar)
    const inner = bar.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight)
    const gap = parseFloat(styles.columnGap) || 0
    const others = Array.from(bar.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== self && !el.hasAttribute("data-base-ui-focus-guard"),
    )
    const grown = others.map((el) => el.style.flexGrow)
    for (const el of others) el.style.flexGrow = "0"
    const used = others.reduce((sum, el) => sum + el.getBoundingClientRect().width, 0)
    others.forEach((el, i) => {
      el.style.flexGrow = grown[i] ?? ""
    })
    const needed = copy.scrollWidth + used + gap * others.length
    const widest = Math.max(needed, tabsRoomNeeded.get(groupKey) ?? 0)
    tabsRoomNeeded.set(groupKey, widest)
    setDropdown(collapse && (widest > inner || (collapseBelow != null && inner < collapseBelow)))
  }, [groupKey, collapse, collapseBelow])
  React.useLayoutEffect(measure)
  React.useEffect(() => {
    const bar = ref.current?.closest<HTMLElement>("[data-slot=toolbar]")
    if (!bar) return
    const ro = new ResizeObserver(measure)
    ro.observe(bar)
    return () => ro.disconnect()
  }, [measure])

  const group = (
    <ToggleGroup
      value={[value]}
      onValueChange={(next: unknown[]) => {
        const picked = next.at(-1)
        if (typeof picked === "string") onValueChange(picked)
      }}
      spacing={1}
      aria-label={ariaLabel}
      className={cn("bg-muted min-w-max rounded-lg p-0.5", stretch && !dropdown && "w-full")}
    >
      {tabs.map((tab) => (
        <ToggleGroupItem
          key={tab.value}
          value={tab.value}
          className={cn(
            "text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:hover:bg-background dark:aria-pressed:bg-input/50 h-8 gap-1.5 px-3 aria-pressed:shadow-sm",
            stretch && !dropdown && "flex-[1_0_auto]",
          )}
        >
          {tab.label}
          <Count value={tab.count} />
          {tab.dot ? <span aria-label="Unread" className="size-1.5 shrink-0 rounded-full bg-red-500" /> : null}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )

  return (
    <div
      ref={ref}
      data-slot="toolbar-tabs"
      data-dropdown={dropdown ? "" : undefined}
      data-toolbar-fill={dropdown ? undefined : ""}
      className={cn(
        "relative max-w-full min-w-0",
        !dropdown && "overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        // A small basis: a flex row wraps on the parts' asked-for sizes, never on what they shrink to, so the
        // tabs ask for little and then take the free room on their row (owner, 11/30/2026: no needless wrap).
        // Never a dropdown: the tabs ask for their whole width, so a narrow bar wraps them onto their own row.
        !collapse ? (stretch ? "min-w-max flex-[999000_0_auto]" : "min-w-max shrink-0") : stretch && !dropdown ? "flex-[999000_1_10rem]" : dropdown ? "min-w-28 flex-[1_1_auto]" : "shrink-0",
        className,
      )}
    >
      {/* Measuring copy: never seen, never focusable, always laid out at its natural width. */}
      <div ref={probe} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 h-0 overflow-hidden" inert>
        {group}
      </div>
      {dropdown ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" size="lg" aria-label={ariaLabel} className={cn(triggerClass, "w-full")} />}
          >
            <StandInIcon>
              <ListFilterIcon />
            </StandInIcon>
            <StableLabel
              active={value}
              items={tabs.map((tab) => ({
                key: tab.value,
                node: (
                  <>
                    {tab.label}
                    {tab.count != null ? " " : null}
                    <Count value={tab.count} />
                    {tab.dot ? <span aria-label="Unread" className="size-1.5 shrink-0 rounded-full bg-red-500" /> : null}
                  </>
                ),
              }))}
            />
            <Chevron />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuRadioGroup value={value} onValueChange={(v: unknown) => onValueChange(String(v))}>
              {tabs.map((tab) => (
                <DropdownMenuRadioItem key={tab.value} value={tab.value} closeOnClick>
                  {tab.label}
                  <Count value={tab.count} />
                  {tab.dot ? <span aria-label="Unread" className="size-1.5 shrink-0 rounded-full bg-red-500" /> : null}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        group
      )}
    </div>
  )
}

/* ---------- Fold all ---------- */

/**
 * Expand all / Collapse all for a list with sub-rows (DataList `children`). The one control for
 * folding: rows carry no chevron of their own (owner, 11/25/2026). Pass the list's `openRows`
 * state: `open` is whether every parent is open; `onOpenChange(true)` opens them all.
 */
function ToolbarFoldAll({
  open,
  onOpenChange,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  className?: string
}) {
  const label = open ? "Collapse All" : "Expand All"
  return (
    // Icon only on every bar, a 36px square (owner, 12/08/2026): the words are for screen readers and the
    // hover tip. Filled with the accent while everything is open, so the state stands out on the bar.
    <Button
      variant={open ? "default" : "outline"}
      size="lg"
      data-slot="toolbar-fold-all"
      aria-pressed={open}
      title={label}
      onClick={() => onOpenChange(!open)}
      className={cn("size-9! min-w-0 shrink-0 justify-center gap-0 p-0!", className)}
    >
      {open ? <ChevronsDownUpIcon aria-hidden="true" /> : <ChevronsUpDownIcon aria-hidden="true" />}
      <span className="sr-only">{label}</span>
    </Button>
  )
}

/* ---------- Count ---------- */

/** Result count text, for example "6,113 rows". Announced to screen readers when it changes. */
function ToolbarCount({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="toolbar-count"
      aria-live="polite"
      data-toolbar-label=""
      className={cn("text-muted-foreground shrink-0 px-1 text-sm whitespace-nowrap tabular-nums", className)}
      {...props}
    />
  )
}

/* ---------- Date range ---------- */

type ToolbarDateRangeValue = { from?: Date; to?: Date }

type ToolbarDatePreset = DateRangePreset

function ToolbarDateRange({
  value,
  onValueChange,
  presets = defaultDatePresets,
  timeZone = "America/New_York",
  dataRange,
  fields,
  field,
  onFieldChange,
  onFieldsChange,
  className,
}: {
  value: ToolbarDateRangeValue
  onValueChange: (value: ToolbarDateRangeValue) => void
  /** Quick ranges in the Presets menu inside the picker. Pass [] to hide it. */
  presets?: ToolbarDatePreset[]
  /** Decides what "today" is for the presets. */
  timeZone?: string
  /** Earliest and latest date in the rows now shown; filled in (gray) while no range is set. */
  dataRange?: ToolbarDateRangeValue
  /**
   * The date columns the range can filter. With more than one, which of them the range applies to is a
   * filter of its own on the bar, "Date: Submitted", beside the calendar and never inside it (owner,
   * 12/09/2026). Pass `onFieldsChange` and an array in `field` for a multi-select: the range then matches
   * a row when any picked date falls in it, and none picked means any of them. `onFieldChange` with one
   * id keeps it a single choice, for a list that can only be read by one date at a time.
   */
  fields?: Array<{ id: string; label: string }>
  field?: string | string[]
  onFieldChange?: (field: string) => void
  onFieldsChange?: (fields: string[]) => void
  className?: string
}) {
  const options = (fields ?? []).map((f) => ({ value: f.id, label: f.label }))
  const picked = Array.isArray(field) ? field : field ? [field] : []
  const choose = options.length > 1 && (onFieldsChange || onFieldChange)
  // No date picked means every date, which the calendar names "Date range".
  const inUse = picked.length ? picked : undefined
  const picker = (
    <DateRangePicker
      value={value}
      onChange={onValueChange}
      presets={presets.length > 0 ? presets : undefined}
      timeZone={timeZone}
      placeholder="Custom range"
      // Icon only on every bar (owner, 12/08/2026): the calendar, a 36px square.
      iconOnly
      dataRange={dataRange}
      fields={fields}
      field={inUse}
      className={className}
    />
  )
  if (!choose) return picker
  return (
    <>
      {onFieldsChange ? (
        <ToolbarFilter multiple fitNames label="Date" placeholder="All" options={options} values={picked} onValuesChange={onFieldsChange} />
      ) : (
        <ToolbarFilter label="Date" options={options} value={picked[0] ?? options[0]?.value ?? ""} onValueChange={(v) => onFieldChange?.(v)} />
      )}
      {picker}
    </>
  )
}

/* ---------- Search ---------- */

type ToolbarSearchResultItem = {
  id: string
  /** The name, which may be a link. */
  title: React.ReactNode
  /** Small text after the name, for example an id. */
  detail?: React.ReactNode
  /** Text at the right, for example a status or an owner. */
  meta?: React.ReactNode
  /** One button at the right edge, for example "Assign to Me". */
  action?: { label: string; onClick: () => void; disabled?: boolean }
  /** Clicking the row. */
  onSelect?: () => void
}

type ToolbarSearchSection = {
  title: string
  items: ToolbarSearchResultItem[]
  /** Shown when the section has no rows. Default "None". */
  empty?: string
}

type ToolbarSearchResults = {
  sections: ToolbarSearchSection[]
  /** Shown while the rows are on their way. */
  loading?: boolean
}

/**
 * The search box. With `matches`, the matches drop down right under the box in sections (owner,
 * 11/25/2026): each section has a title and its rows, a row has a name, a detail, a note at the right
 * and one action. The dropdown shows while the box has text and closes on Escape or a click outside.
 */
function ToolbarSearch({
  className,
  placeholder = "Search",
  "aria-label": ariaLabel,
  matches,
  end,
  ...props
}: React.ComponentProps<"input"> & {
  matches?: ToolbarSearchResults
  /** Shown inside the box before the clear X, for example "3 of 12" matches. */
  end?: React.ReactNode
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const input = React.useRef<HTMLInputElement>(null)
  // The browser's own clear button on a search field is not the library's X: it is hidden, and this one
  // (the Dialog's close X) clears the box through the page's onChange (owner, 12/01/2026).
  const clear = () => {
    const el = input.current
    if (!el) return
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
    setter?.call(el, "")
    el.dispatchEvent(new Event("input", { bubbles: true }))
    el.focus()
  }
  const [dismissed, setDismissed] = React.useState(false)
  const hasText = typeof props.value === "string" ? props.value.trim().length > 0 : false
  const open = !!matches && hasText && !dismissed
  React.useEffect(() => {
    setDismissed(false)
  }, [props.value])
  React.useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setDismissed(true)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [open])
  return (
    <div
      ref={box}
      data-slot="toolbar-search"
      data-toolbar-fill=""
      className={cn("relative min-w-48 flex-[1_1_16rem]", className)}
    >
      <SearchIcon
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
      />
      <Input
        ref={input}
        type="search"
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        aria-expanded={matches ? open : undefined}
        className={cn("h-9 pl-9 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-cancel-button]:appearance-none", end ? "pr-24" : hasText ? "pr-9" : "pr-3")}
        onKeyDown={(e) => {
          if (e.key === "Escape") setDismissed(true)
          props.onKeyDown?.(e)
        }}
        onFocus={(e) => {
          setDismissed(false)
          props.onFocus?.(e)
        }}
        {...props}
      />
      {hasText || end ? (
        <span className="absolute top-1/2 right-1 flex -translate-y-1/2 items-center gap-1">
          {end ? <span className="text-muted-foreground px-1 text-xs tabular-nums">{end}</span> : null}
          {hasText ? (
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Clear search" onClick={clear}>
              <XIcon aria-hidden="true" />
            </Button>
          ) : null}
        </span>
      ) : null}
      {open ? (
        <div
          data-slot="toolbar-search-results"
          role="listbox"
          aria-label="Search results"
          className="bg-popover text-popover-foreground absolute top-full left-0 z-50 mt-1 max-h-[min(28rem,60vh)] w-full min-w-[28rem] overflow-y-auto rounded-xl border p-1 text-[13px] shadow-lg"
        >
          {matches.loading && !matches.sections.some((s) => s.items.length) ? (
            <p className="text-muted-foreground m-0 px-3 py-2">Searching...</p>
          ) : null}
          {matches.sections.map((section) => (
            <div key={section.title} role="group" aria-label={section.title} className="py-1">
              <p className="text-muted-foreground m-0 px-3 py-1 text-[10px] font-semibold tracking-wide uppercase">
                {section.title}
                <span className="ml-1 font-normal tabular-nums">({section.items.length})</span>
              </p>
              {section.items.length === 0 ? (
                <p className="text-muted-foreground m-0 px-3 py-1.5">{section.empty ?? "None"}</p>
              ) : (
                section.items.map((item) => (
                  <div
                    key={item.id}
                    role="option"
                    aria-selected={false}
                    onClick={item.onSelect}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-1.5",
                      item.onSelect && "hover:bg-muted/40 cursor-pointer",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
                    {item.detail != null ? <span className="text-muted-foreground shrink-0 font-mono text-xs">{item.detail}</span> : null}
                    {item.meta != null ? <span className="text-muted-foreground shrink-0 text-xs">{item.meta}</span> : null}
                    {item.action ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={item.action.disabled}
                        onClick={(e) => {
                          e.stopPropagation()
                          item.action?.onClick()
                        }}
                      >
                        {item.action.label}
                      </Button>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/* ---------- Filter (dropdown) ---------- */

type ToolbarFilterOption = {
  value: string
  label: string
  /** Optional status color, shown as a dot before the label. Any CSS color or gradient. */
  color?: string
}

type FilterBase = {
  /** Shown before the value, as "Label: Value". Leave out to show the value alone. */
  label?: string
  options: ToolbarFilterOption[]
  icon?: React.ReactNode
  className?: string
}

type SingleFilterProps = FilterBase & {
  multiple?: false
  value: string
  onValueChange: (value: string) => void
}

type MultiFilterProps = FilterBase & {
  multiple: true
  values: string[]
  onValuesChange: (values: string[]) => void
  /** Shown when nothing is selected, for example "All statuses". */
  placeholder: string
  /**
   * Reserve room for every option name, so one picked name is never cut. Only for a short fixed list of
   * short names (the dates a range can apply to); a list of people stays sized for "Label: All".
   */
  fitNames?: boolean
}

type ToolbarFilterProps = SingleFilterProps | MultiFilterProps

function withLabel(label: string | undefined, text: React.ReactNode) {
  return (
    <span className="truncate">
      {label ? <span className="text-muted-foreground">{label}: </span> : null}
      {text}
    </span>
  )
}

/** A multi-select filter with more options than this gets a search box. */
const MENU_OPTION_LIMIT = 10

function ToolbarFilter(props: ToolbarFilterProps) {
  const { label, options, icon, className } = props
  // The Status filter is icon only on every bar, a 36px square (owner, 12/08/2026). What is picked is in
  // the hover tip and for screen readers, and a dot on the corner says a status is picked.
  const status = /^status(es)?$/i.test((label ?? "").trim())
  const statusPicked = props.multiple ? options.filter((o) => props.values.includes(o.value)) : options.filter((o, i) => i > 0 && o.value === props.value)
  const statusTip = `${label}: ${
    props.multiple
      ? statusPicked.length === 0 ? props.placeholder : statusPicked.length === 1 ? statusPicked[0]?.label : `${statusPicked.length} selected`
      : (options.find((o) => o.value === props.value) ?? options[0])?.label ?? ""
  }`
  const statusFace = (
    <>
      <CircleDotIcon aria-hidden="true" />
      <span className="sr-only">{statusTip}</span>
      {statusPicked.length > 0 ? <span aria-hidden="true" className="bg-primary ring-card absolute -top-1 -right-1 size-2.5 rounded-full ring-2" /> : null}
    </>
  )

  let items: StableItem[]
  let active: string
  if (props.multiple) {
    const picked = options.filter((o) => props.values.includes(o.value))
    // A filter is as small as it can be and still work (owner, 12/09/2026: "Agent: All" sat in a field
    // sized for "Agent: Jordan Ivanova" and then for "Agent: 4 selected"). Its width comes from the text it
    // shows with nothing picked, "Agent: All", and the count once several are picked, "Agent: 2"; no pick
    // changes it. One picked option shows by its name alone, without
    // the label, inside that same room: a longer name is cut with "..." and the hover tip has it whole.
    items = [
      { key: "__none", node: withLabel(label, props.placeholder) },
      ...options.map((o) => ({
        key: o.value,
        fits: !props.fitNames,
        title: label ? `${label}: ${o.label}` : o.label,
        node: (
          <>
            <Dot color={o.color} />
            <span className="truncate">{o.label}</span>
          </>
        ),
      })),
      ...options.slice(1).map((_, i) => ({ key: `__${i + 2}`, title: `${label ? `${label}: ` : ""}${i + 2} selected`, node: withLabel(label, String(i + 2)) })),
    ]
    active =
      picked.length === 0 ? "__none" : picked.length === 1 ? (picked[0]?.value ?? "__none") : `__${picked.length}`
  } else {
    items = options.map((o) => ({
      key: o.value,
      node: (
        <>
          <Dot color={o.color} />
          {withLabel(label, o.label)}
        </>
      ),
    }))
    active = options.some((o) => o.value === props.value) ? props.value : (options[0]?.value ?? "")
  }

  // Long lists get a search box instead of a plain menu.
  if (props.multiple && options.length > MENU_OPTION_LIMIT) {
    return (
      <MultiSelect
        options={options}
        values={props.values}
        onValuesChange={props.onValuesChange}
        placeholder={props.placeholder}
        searchPlaceholder={label ? `Search ${label.toLowerCase()}` : "Search"}
        aria-label={label}
        // The long list's own trigger: the same square, in Status's place, without its arrow.
        className={cn(status ? "relative order-2 size-9! min-w-0 shrink-0 grow-0! basis-9! justify-center gap-0 overflow-visible p-0! [&>[data-toolbar-chevron]]:hidden" : triggerClass, className)}
        trigger={status ? statusFace : (
          <>
            {icon ?? (
              <StandInIcon>
                <ListFilterIcon />
              </StandInIcon>
            )}
            <StableLabel items={items} active={active} />
          </>
        )}
      />
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="lg"
            data-slot="toolbar-filter"
            data-status={status ? "" : undefined}
            title={status ? statusTip : undefined}
            className={cn(status ? "relative size-9! min-w-0 shrink-0 grow-0! basis-9! justify-center gap-0 overflow-visible p-0!" : triggerClass, className)}
          />
        }
      >
        {status ? statusFace : (
          <>
            {icon ?? (
              <StandInIcon>
                <ListFilterIcon />
              </StandInIcon>
            )}
            <StableLabel items={items} active={active} />
            <Chevron />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {props.multiple ? (
          <>
            {options.map((o) => (
              <DropdownMenuCheckboxItem
                key={o.value}
                className="gap-2"
                closeOnClick={false}
                checked={props.values.includes(o.value)}
                onCheckedChange={(on: boolean) =>
                  props.onValuesChange(on ? [...props.values, o.value] : props.values.filter((v) => v !== o.value))
                }
              >
                <Dot color={o.color} />
                {o.label}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={props.values.length === 0}
              closeOnClick={false}
              onClick={() => props.onValuesChange([])}
              className="text-muted-foreground"
            >
              Clear selection
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuRadioGroup value={props.value} onValueChange={(v: unknown) => props.onValueChange(String(v))}>
            {options.map((o) => (
              <DropdownMenuRadioItem key={o.value} value={o.value} closeOnClick className="gap-2">
                <Dot color={o.color} />
                {o.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/* ---------- Tree filter ---------- */

type ToolbarTreeGroup = { key: string; label: string; items: ToolbarFilterOption[] }

/** A box that is on, off, or partly on (some of its group picked). */
function TreeCheck({
  state,
  label,
  onToggle,
  className,
}: {
  state: "on" | "off" | "partial"
  label: React.ReactNode
  onToggle: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state === "partial" ? "mixed" : state === "on"}
      onClick={onToggle}
      className={cn(
        "hover:bg-muted focus-visible:bg-muted flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "border-input flex size-4 shrink-0 items-center justify-center rounded-sm border",
          // Filled only when everything under it is picked. Part picked: an empty box with a gray dash.
          state === "on" && "border-primary bg-primary text-primary-foreground",
        )}
      >
        {state === "on" ? <TreeCheckIcon className="size-3" /> : null}
        {state === "partial" ? <span className="bg-muted-foreground block h-0.5 w-2 rounded-full" /> : null}
      </span>
      <span className="truncate">{label}</span>
    </button>
  )
}

/*
 * A dropdown of checkboxes in groups that fold, for a choice with two levels: months under years,
 * week endings under months. A group's box picks or clears the whole group; it is filled only when
 * the whole group is picked, and shows a gray dash in an empty box when only part of it is; the first row picks or clears everything. The button reads
 * "Label: All", the one picked item, or how many are picked.
 */
function ToolbarTreeFilter({
  label,
  icon,
  groups,
  values,
  onValuesChange,
  onGroupToggle,
  defaultOpen = [],
  className,
}: {
  label: string
  /** Its own icon: a phone shows icons only. Default: a calendar. */
  icon?: React.ReactNode
  groups: ToolbarTreeGroup[]
  values: string[]
  onValuesChange: (values: string[]) => void
  /** Decides what picking a whole group does, when it is more than "all of its items". */
  onGroupToggle?: (group: ToolbarTreeGroup) => void
  /** Group keys that start unfolded. */
  defaultOpen?: string[]
  className?: string
}) {
  const [open, setOpen] = React.useState<string[]>(defaultOpen)
  const picked = React.useMemo(() => new Set(values), [values])
  const all = React.useMemo(() => groups.flatMap((g) => g.items), [groups])
  const pickedCount = all.reduce((n, item) => n + (picked.has(item.value) ? 1 : 0), 0)
  const stateOf = (items: ToolbarFilterOption[]) => {
    const hit = items.reduce((n, item) => n + (picked.has(item.value) ? 1 : 0), 0)
    return hit === 0 ? "off" : hit === items.length ? "on" : "partial"
  }
  const allOn = all.length > 0 && pickedCount === all.length
  // Every state is laid out (All, None, each single item, "N selected"), so no pick changes its width.
  const text =
    allOn ? "All" : pickedCount === 0 ? "None" : pickedCount === 1 ? (all.find((i) => picked.has(i.value))?.label ?? "1 selected") : `${pickedCount} selected`
  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="outline" size="lg" data-slot="toolbar-tree-filter" className={cn(triggerClass, className)} />}
      >
        {icon ?? <CalendarRangeIcon aria-hidden="true" />}
        <StableLabel
          active={text}
          items={Array.from(new Set(["All", "None", `${all.length} selected`, ...all.map((i) => i.label), text])).map((t) => ({
            key: t,
            node: withLabel(label, t),
          }))}
        />
        <Chevron />
      </PopoverTrigger>
      <PopoverContent align="start" className="max-h-[min(24rem,var(--available-height))] w-64 gap-0 overflow-y-auto p-1">
        <TreeCheck
          state={stateOf(all)}
          label={allOn ? "Unselect" : "Select all"}
          onToggle={() => onValuesChange(allOn ? [] : all.map((i) => i.value))}
          className="w-full"
        />
        {groups.map((group) => {
          const unfolded = open.includes(group.key)
          const groupValues = group.items.map((i) => i.value)
          const state = stateOf(group.items)
          return (
            <div key={group.key}>
              <div className="flex items-center">
                <button
                  type="button"
                  aria-expanded={unfolded}
                  aria-label={group.label}
                  onClick={() => setOpen((cur) => (unfolded ? cur.filter((k) => k !== group.key) : [...cur, group.key]))}
                  className="text-muted-foreground hover:text-foreground flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md"
                >
                  <TreeChevronIcon className={cn("size-4 transition-transform", unfolded && "rotate-90")} />
                </button>
                <TreeCheck
                  state={state}
                  label={group.label}
                  onToggle={() => {
                    if (onGroupToggle) return onGroupToggle(group)
                    onValuesChange(
                      state === "on"
                        ? values.filter((v) => !groupValues.includes(v))
                        : Array.from(new Set([...values, ...groupValues])),
                    )
                  }}
                />
              </div>
              {unfolded
                ? group.items.map((item) => (
                    <div key={item.value} className="flex pl-7">
                      <TreeCheck
                        state={picked.has(item.value) ? "on" : "off"}
                        label={item.label}
                        onToggle={() =>
                          onValuesChange(
                            picked.has(item.value) ? values.filter((v) => v !== item.value) : [...values, item.value],
                          )
                        }
                      />
                    </div>
                  ))
                : null}
            </div>
          )
        })}
      </PopoverContent>
    </Popover>
  )
}

/* ---------- Filters dialog ---------- */

/** Lowercases ordinary words for use mid-sentence, keeping acronyms such as ISO. */
const lowerWords = (text: string) => text.replace(/\b[A-Z][a-z]+\b/g, (w) => w.toLowerCase())

/*
 * How a multi-select group works: nothing chosen means everything shows, so
 * every pill starts selected. Unselect pills to hide those rows; the last one
 * can't be turned off. The value lists only what's kept, and goes back to []
 * once everything is selected again. Select all (per group) and Clear all put
 * everything back.
 */
type ToolbarFilterGroup = {
  id: string
  label: string
  options: ToolbarFilterOption[]
  /** Allow more than one option. Default true. */
  multiple?: boolean
  /** Pills, or a searchable dropdown with checkboxes. By default groups over pillLimit options use the dropdown. */
  display?: "pills" | "dropdown"
  /** Always keeps at least one option, like which data a report reads. No Clear, not counted on the
      Filters button, left as is by Clear all, and its last selected option can't be turned off. */
  required?: boolean
  /** Shown but locked, for example while a fixed report decides it. */
  disabled?: boolean
}

type ToolbarFilterValues = Record<string, string[]>

/** A column that can be filtered by a condition, like "Balance less than 5000". */
type ToolbarColumnFilter = { id: string; label: string; kind?: "text" | "number" | "date" }
/** One column's condition. Dates are ISO days (yyyy-mm-dd); "to" is the end of a Between. */
type ToolbarColumnCondition = { op: ToolbarConditionOp; value: string; to?: string }
type ToolbarColumnConditions = Record<string, ToolbarColumnCondition>
type ToolbarConditionOp = "contains" | "eq" | "ne" | "lt" | "gt" | "gte" | "lte" | "between"

const conditionOps: Record<"text" | "number" | "date", Array<{ op: ToolbarConditionOp; label: string }>> = {
  text: [
    { op: "contains", label: "Contains" },
    { op: "eq", label: "Equal to" },
    { op: "ne", label: "Is not" },
  ],
  number: [
    { op: "eq", label: "Equal to" },
    { op: "lt", label: "Less than" },
    { op: "gt", label: "Greater than" },
    { op: "gte", label: "At least" },
    { op: "lte", label: "At most" },
    { op: "between", label: "Between" },
  ],
  date: [
    { op: "eq", label: "On" },
    { op: "gte", label: "On or after" },
    { op: "lte", label: "On or before" },
    { op: "between", label: "Between" },
  ],
}

/** A condition counts once its value (and, for Between, its end) is filled in. */
const conditionActive = (c?: ToolbarColumnCondition) =>
  !!c && c.value.trim() !== "" && (c.op !== "between" || (c.to ?? "").trim() !== "")

const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
const fromIsoDay = (s?: string) => {
  if (!s) return undefined
  const [y, m, d] = s.split("-").map(Number)
  return y && m && d ? new Date(y, m - 1, d) : undefined
}

/** Whether a cell passes a column's condition. Pass dates as Date or ISO day, numbers as numbers. */
function matchesCondition(
  condition: ToolbarColumnCondition | undefined,
  kind: "text" | "number" | "date",
  cell: string | number | Date | null | undefined,
): boolean {
  if (!conditionActive(condition)) return true
  const c = condition!
  if (cell === null || cell === undefined) return false
  if (kind === "text") {
    const a = String(cell).toLowerCase()
    const b = c.value.trim().toLowerCase()
    return c.op === "contains" ? a.includes(b) : c.op === "ne" ? a !== b : a === b
  }
  let a: number, b: number, e: number
  if (kind === "date") {
    a = (cell instanceof Date ? cell : (fromIsoDay(String(cell)) ?? new Date(NaN))).setHours(0, 0, 0, 0)
    b = fromIsoDay(c.value)?.getTime() ?? NaN
    e = fromIsoDay(c.to)?.getTime() ?? NaN
  } else {
    a = typeof cell === "number" ? cell : Number(String(cell).replace(/[^0-9.-]/g, ""))
    b = Number(c.value.replace(/[^0-9.-]/g, ""))
    e = Number((c.to ?? "").replace(/[^0-9.-]/g, ""))
  }
  if (Number.isNaN(a) || Number.isNaN(b)) return false
  switch (c.op) {
    case "eq":
      return a === b
    case "ne":
      return a !== b
    case "lt":
      return a < b
    case "gt":
      return a > b
    case "gte":
      return a >= b
    case "lte":
      return a <= b
    case "between":
      return !Number.isNaN(e) && a >= Math.min(b, e) && a <= Math.max(b, e)
    default:
      return true
  }
}

/** One row of the Column filters section: column name, condition, value. */
function ColumnConditionRow({
  column,
  condition,
  onChange,
}: {
  column: ToolbarColumnFilter
  condition?: ToolbarColumnCondition
  onChange: (next: ToolbarColumnCondition) => void
}) {
  const kind = column.kind ?? "text"
  const ops = conditionOps[kind]
  const op = condition && ops.some((o) => o.op === condition.op) ? condition.op : ops[0]!.op
  const value = condition?.value ?? ""
  const to = condition?.to ?? ""
  const set = (patch: Partial<ToolbarColumnCondition>) => {
    const next: ToolbarColumnCondition = { op, value, to, ...patch }
    onChange(next.op === "between" ? next : { op: next.op, value: next.value })
  }
  return (
    <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[10.5rem_8.5rem_minmax(0,1fr)]">
      <span className="truncate text-sm max-sm:col-span-2">{column.label}</span>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              aria-label={`${column.label} condition`}
              className="h-8 w-full justify-between gap-1.5 font-normal"
            />
          }
        >
          <StableLabel active={op} items={ops.map((o) => ({ key: o.op, node: o.label }))} />
          <Chevron />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuRadioGroup value={op} onValueChange={(v: unknown) => set({ op: v as ToolbarConditionOp })}>
            {ops.map((o) => (
              <DropdownMenuRadioItem key={o.op} value={o.op} closeOnClick>
                {o.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {kind === "date" ? (
        op === "between" ? (
          <DateRangePicker
            value={{ from: fromIsoDay(value), to: fromIsoDay(to) }}
            onChange={(r) => set({ value: r.from ? isoDay(r.from) : "", to: r.to ? isoDay(r.to) : "" })}
            placeholder="Pick dates"
            className="h-8 w-full min-w-0 text-sm"
          />
        ) : (
          <DatePicker
            value={fromIsoDay(value)}
            onChange={(d) => set({ value: d ? isoDay(d) : "" })}
            placeholder="mm/dd/yyyy"
            className="h-8 w-full min-w-0"
          />
        )
      ) : op === "between" ? (
        <div className="flex min-w-0 items-center gap-1.5">
          <Input
            aria-label={`${column.label} from`}
            inputMode="decimal"
            value={value}
            onChange={(e) => set({ value: e.target.value })}
          />
          <span className="text-muted-foreground text-xs">and</span>
          <Input
            aria-label={`${column.label} to`}
            inputMode="decimal"
            value={to}
            onChange={(e) => set({ to: e.target.value })}
          />
        </div>
      ) : (
        <Input
          aria-label={`${column.label} value`}
          inputMode={kind === "number" ? "decimal" : "text"}
          value={value}
          onChange={(e) => set({ value: e.target.value })}
        />
      )}
    </div>
  )
}

function ToolbarFilterDialog({
  filters,
  values,
  onValuesChange,
  title = "Filters",
  pillLimit = 8,
  description,
  columns,
  conditions = {},
  onConditionsChange,
  children,
  extraCount = 0,
  onClearAll,
  className,
}: {
  filters: ToolbarFilterGroup[]
  values: ToolbarFilterValues
  onValuesChange: (values: ToolbarFilterValues) => void
  /** Columns that can be filtered by a condition. Adds a Column filters section at the end. */
  columns?: ToolbarColumnFilter[]
  /** Each column's condition, by column id. Apply them with matchesCondition. */
  conditions?: ToolbarColumnConditions
  onConditionsChange?: (conditions: ToolbarColumnConditions) => void
  /** The app's own filter controls, shown after the groups, for filters these parts do not cover yet.
      Count them with extraCount and clear them in onClearAll. */
  children?: React.ReactNode
  /** How many of the app's own filters (children) are applied; added to the number on the button. */
  extraCount?: number
  /** Runs after Clear all, so the app can clear its own filters too. */
  onClearAll?: () => void
  title?: string
  /** Groups with more options than this show a searchable dropdown instead of pills. */
  pillLimit?: number
  description?: string
  className?: string
}) {
  const activeConditions = Object.values(conditions).filter(conditionActive).length
  // Each narrowed group counts once; a single-choice group counts its choice.
  const count =
    filters.reduce((n, f) => n + (f.required ? 0 : Math.min(values[f.id]?.length ?? 0, 1)), 0) +
    activeConditions +
    extraCount
  /** Multi-select groups that aren't required start with everything selected. */
  const allByDefault = (g: ToolbarFilterGroup) => g.multiple !== false && !g.required
  const isOn = (g: ToolbarFilterGroup, option: string) => {
    const current = values[g.id] ?? []
    return allByDefault(g) ? current.length === 0 || current.includes(option) : current.includes(option)
  }
  const showColumns = !!columns?.length && !!onConditionsChange

  const [open, setOpen] = React.useState(false)
  const toggle = (group: ToolbarFilterGroup, option: string) => {
    if (allByDefault(group)) {
      const all = group.options.map((o) => o.value)
      const current = values[group.id] ?? []
      const shown = current.length ? current : all
      const kept = shown.includes(option) ? shown.filter((v) => v !== option) : [...shown, option]
      if (kept.length === 0) return
      const next = all.every((v) => kept.includes(v)) ? [] : all.filter((v) => kept.includes(v))
      onValuesChange({ ...values, [group.id]: next })
      return
    }
    const current = values[group.id] ?? []
    const on = current.includes(option)
    const next =
      group.multiple === false ? (on ? [] : [option]) : on ? current.filter((v) => v !== option) : [...current, option]
    if (group.required && next.length === 0) return
    onValuesChange({ ...values, [group.id]: next })
  }

  // A dropdown under its button, like Columns and every other part of a bar (owner, 12/08/2026: it was
  // the one part that opened as a modal over the page). The list stays in view behind it.
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          // Icon only on every bar, a 36px square (owner, 12/08/2026), like Columns and Expand All: the
          // word is for screen readers and the hover tip, and the count sits on the icon's corner.
          <Button
            variant="outline"
            size="lg"
            data-slot="toolbar-filter-dialog"
            title={count > 0 ? `${title} (${count} active)` : title}
            className={cn("relative size-9! min-w-0 shrink-0 grow-0! basis-9! justify-center gap-0 overflow-visible p-0!", className)}
          />
        }
      >
        <FunnelIcon aria-hidden="true" />
        <span className="sr-only">{title}</span>
        <span
          aria-hidden={count === 0 ? true : undefined}
          data-toolbar-badge=""
          className={cn(
            "bg-primary text-primary-foreground absolute -top-1.5 -right-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-medium tabular-nums",
            count === 0 && "hidden",
          )}
        >
          {count}
          <span className="sr-only"> active</span>
        </span>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        data-slot="toolbar-filter-menu"
        aria-label={title}
        className={cn("max-w-[calc(100vw-1rem)] gap-3 p-4", showColumns ? "w-[36rem]" : "w-[30rem]")}
      >
        <div className="flex flex-col gap-1">
          <div className="text-sm font-medium">{title}</div>
          {description ? <p className="text-muted-foreground text-xs">{description}</p> : null}
        </div>
        <div className="-mx-4 max-h-[min(60vh,calc(var(--available-height)-8rem))] flex flex-col gap-5 overflow-y-auto px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filters.map((group) => (
            <fieldset
              key={group.id}
              disabled={group.disabled}
              className={cn("flex flex-col gap-2", group.disabled && "opacity-50")}
            >
              {/* A legend is not a flex item, so the gap above does not reach it; it gets its own margin. */}
              <legend className="mb-2 flex w-full items-center justify-between gap-3 text-sm font-medium">
                <span>
                  {group.label}
                  {group.required ? (
                    <span className="text-destructive ml-0.5" aria-hidden="true">
                      *
                    </span>
                  ) : null}
                  {group.required ? <span className="sr-only"> (required, pick at least one)</span> : null}
                </span>
                {/* Puts this category back to everything shown; there while it is narrowed. */}
                {!group.required && (values[group.id]?.length ?? 0) > 0 ? (
                  <button
                    type="button"
                    onClick={() => onValuesChange({ ...values, [group.id]: [] })}
                    className="text-muted-foreground hover:text-foreground cursor-pointer rounded px-1 text-xs font-normal outline-none sf-focus"
                    aria-label={`${allByDefault(group) ? "Select all" : "Clear"} ${group.label}`}
                  >
                    {allByDefault(group) ? "Select all" : "Clear"}
                  </button>
                ) : null}
              </legend>
              {group.multiple !== false &&
              (group.display === "dropdown" || (group.display !== "pills" && group.options.length > pillLimit)) ? (
                <MultiSelect
                  options={group.options}
                  values={values[group.id] ?? []}
                  onValuesChange={(next) => onValuesChange({ ...values, [group.id]: next })}
                  allLabel={allByDefault(group) ? "All" : undefined}
                  placeholder={`Any ${lowerWords(group.label)}`}
                  searchPlaceholder={`Search ${lowerWords(group.label)}`}
                  aria-label={group.label}
                  className="w-64 max-w-full"
                />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {group.options.map((o) => {
                    const on = isOn(group, o.value)
                    return (
                      <Button
                        key={o.value}
                        type="button"
                        variant="outline"
                        aria-pressed={on}
                        onClick={() => toggle(group, o.value)}
                        className="aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground/90 aria-pressed:hover:text-background dark:aria-pressed:border-foreground dark:aria-pressed:bg-foreground dark:aria-pressed:hover:bg-foreground/90 h-8 gap-2 rounded-full px-3 font-normal"
                      >
                        <Dot color={o.color} />
                        {o.label}
                      </Button>
                    )
                  })}
                </div>
              )}
            </fieldset>
          ))}
          {showColumns ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 flex w-full items-center justify-between gap-3 text-sm font-medium">
                <span>Column filters</span>
                {activeConditions > 0 ? (
                  <button
                    type="button"
                    onClick={() => onConditionsChange!({})}
                    className="text-muted-foreground hover:text-foreground cursor-pointer rounded px-1 text-xs font-normal outline-none sf-focus"
                    aria-label="Clear Column filters"
                  >
                    Clear
                  </button>
                ) : null}
              </legend>
              {columns!.map((c) => (
                <ColumnConditionRow
                  key={c.id}
                  column={c}
                  condition={conditions[c.id]}
                  onChange={(next) => onConditionsChange!({ ...conditions, [c.id]: next })}
                />
              ))}
            </fieldset>
          ) : null}
          {children}
        </div>
        <div className="flex items-center justify-end gap-2 border-t pt-3">
          <Button
            variant="ghost"
            disabled={count === 0}
            onClick={() => {
              // Clear every category except the required ones, which keep their choice.
              onValuesChange(
                Object.fromEntries(filters.filter((f) => f.required).map((f) => [f.id, values[f.id] ?? []])),
              )
              if (showColumns) onConditionsChange!({})
              onClearAll?.()
            }}
          >
            Clear all
          </Button>
          <Button onClick={() => setOpen(false)}>Done</Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/* ---------- Active filters (chips under the bar) ---------- */

type ToolbarActiveFilter = {
  /** Unique key, for example "status:active". */
  id: string
  /** The filter's name, for example "Status". */
  label: string
  /** The applied value, for example "Working". */
  value: string
  onRemove: () => void
}

/** Shows each applied filter as a chip with a remove button, plus "Clear all".
    Renders nothing when no filter is applied. */
function ToolbarActiveFilters({
  items,
  onClearAll,
  className,
}: {
  items: ToolbarActiveFilter[]
  onClearAll: () => void
  className?: string
}) {
  if (items.length === 0) return null
  return (
    <div
      data-slot="toolbar-active-filters"
      aria-label="Applied filters"
      role="group"
      className={cn("mt-2 flex flex-wrap items-center gap-2", className)}
    >
      {items.map((item) => (
        <span
          key={item.id}
          className="bg-primary/5 dark:bg-primary/10 border-primary/15 inline-flex h-7 items-center gap-1.5 rounded-md border pr-1 pl-2.5 text-sm"
        >
          <span className="text-muted-foreground">{item.label}</span>
          <span className="font-medium">{item.value}</span>
          <Button type="button" variant="ghost" size="icon-xs" onClick={item.onRemove} aria-label={`Remove ${item.label} ${item.value}`} className="text-muted-foreground">
            <XIcon aria-hidden="true" />
          </Button>
        </span>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-muted-foreground hover:text-foreground h-7 rounded-md px-1.5 text-sm outline-none hover:underline sf-focus"
      >
        Clear all
      </button>
    </div>
  )
}

/** Builds chips from filter groups and one values record (the same shape ToolbarFilterDialog uses). */
function activeFilterItems(
  filters: ToolbarFilterGroup[],
  values: ToolbarFilterValues,
  onValuesChange: (values: ToolbarFilterValues) => void,
): ToolbarActiveFilter[] {
  return filters.flatMap((group) =>
    (values[group.id] ?? []).map((v) => ({
      id: `${group.id}:${v}`,
      label: group.label,
      value: group.options.find((o) => o.value === v)?.label ?? v,
      onRemove: () => onValuesChange({ ...values, [group.id]: (values[group.id] ?? []).filter((x) => x !== v) }),
    })),
  )
}

/* ---------- Saved views ---------- */

type ToolbarSavedView = { id: string; name: string }

/*
 * Named snapshots of a list's filters, search and sort, for interactive
 * viewing. (Saving a report on a reports page is a different feature.)
 * The app stores views on the user's profile; this only shows them and
 * reports what the user picked, saved, updated or deleted.
 */
function ToolbarSavedViews({
  views,
  activeId,
  modified = false,
  defaultLabel = "Default",
  onSelect,
  onSave,
  onUpdate,
  onDelete,
  className,
}: {
  views: ToolbarSavedView[]
  /** The view in use, or null for the default unfiltered list. */
  activeId: string | null
  /** The filters changed since the active view was opened. */
  modified?: boolean
  defaultLabel?: string
  onSelect: (id: string | null) => void
  onSave: (name: string) => void
  onUpdate?: (id: string) => void
  onDelete?: (id: string) => void
  className?: string
}) {
  const [saving, setSaving] = React.useState(false)
  const [name, setName] = React.useState("")
  const active = views.find((v) => v.id === activeId)
  const taken = views.some((v) => v.name.trim().toLowerCase() === name.trim().toLowerCase())
  const canSave = name.trim().length > 0 && !taken

  const save = () => {
    if (!canSave) return
    onSave(name.trim())
    setName("")
    setSaving(false)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="lg"
              data-slot="toolbar-saved-views"
              className={cn(triggerClass, className)}
            />
          }
        >
          <BookmarkIcon aria-hidden="true" />
          {/* Saved view names are typed by people and can be any length, so the
              trigger is sized to the default name only; longer names are cut
              with "..." and shown in full on hover. */}
          <span
            data-toolbar-label=""
            className="relative flex min-w-0 text-left"
            title={activeId ? views.find((v) => v.id === activeId)?.name : undefined}
          >
            <span aria-hidden="true" className="invisible flex">
              {withLabel("View", defaultLabel)}
            </span>
            <span className="absolute inset-0 flex min-w-0 overflow-hidden">
              {withLabel("View", (activeId && views.find((v) => v.id === activeId)?.name) || defaultLabel)}
            </span>
          </span>
          <Chevron />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-w-72">
          <DropdownMenuRadioGroup
            value={activeId ?? "__default"}
            onValueChange={(v: unknown) => onSelect(v === "__default" ? null : String(v))}
          >
            <DropdownMenuRadioItem value="__default" closeOnClick>
              {defaultLabel}
            </DropdownMenuRadioItem>
            {views.map((v) => (
              <DropdownMenuRadioItem key={v.id} value={v.id} closeOnClick className="group/view pr-14">
                <span className="truncate">{v.name}</span>
                {onDelete ? (
                  <button
                    type="button"
                    aria-label={`Delete view ${v.name}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onDelete(v.id)
                    }}
                    className="text-muted-foreground hover:text-destructive absolute right-7 flex size-6 items-center justify-center rounded opacity-0 group-hover/view:opacity-100 focus-visible:opacity-100"
                  >
                    <Trash2Icon className="size-3.5" />
                  </button>
                ) : null}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          {active && modified && onUpdate ? (
            <DropdownMenuItem onClick={() => onUpdate(active.id)}>
              <SaveIcon />
              Update "{active.name}"
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onClick={() => setSaving(true)}>
            <BookmarkIcon />
            Save current view as...
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={saving} onOpenChange={setSaving}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Save view</DialogTitle>
            <DialogDescription>
              Saves the current filters, search and sort under a name you can pick later.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
            className="flex flex-col gap-2"
          >
            <label htmlFor="toolbar-view-name" className="text-sm font-medium">
              Name
            </label>
            <Input
              id="toolbar-view-name"
              autoFocus
              value={name}
              maxLength={60}
              placeholder="For example: My open deals"
              onChange={(e) => setName(e.target.value)}
              aria-invalid={taken || undefined}
            />
            {taken ? <p className="text-destructive text-xs">A view with this name already exists.</p> : null}
          </form>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
            <Button disabled={!canSave} onClick={save}>
              Save view
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

/* ---------- Report library ---------- */

type ToolbarReportCategory = { id: string; name: string }
type ToolbarReport = { id: string; name: string; categoryId?: string | null }

const UNCATEGORIZED = "__uncategorized"

/*
 * A reports page's saved reports, grouped in categories: the Reports menu
 * (categories on the left, the category's reports as tiles on the right),
 * Save as report with a name and a category, Update report and Save as new
 * once the open report has unsaved changes (all inside the menu), and rename and delete for both
 * reports and categories. Reports whose category was deleted show under
 * Uncategorized. On phones the two sides of the menu stack.
 *
 * The app stores reports and categories and passes them back in; this only
 * shows them and reports what the user did. Leave out a handler to hide that
 * action (for example no onDeleteCategory for people who can't delete).
 */
function ToolbarReportLibrary({
  reports,
  categories,
  activeId,
  modified = false,
  canSave = true,
  noneLabel = "Report",
  onSelect,
  onSave,
  onUpdate,
  onRename,
  onDelete,
  onCreateCategory,
  onRenameCategory,
  onDeleteCategory,
  deleteCategoryNote = "Its reports are kept and move to Uncategorized.",
  fill = false,
  className,
}: {
  /**
   * The menu is the bar's main field (a bar with no search): it takes the free room on its row and
   * shows the open report's name in full, like a select.
   */
  fill?: boolean
  reports: ToolbarReport[]
  categories: ToolbarReportCategory[]
  /** The open report, or null when none is open. */
  activeId: string | null
  /** The open report was changed since it was opened. Shows Update report and Save as new. */
  modified?: boolean
  /** Set false to disable Save as report (it always shows while no report is open). */
  canSave?: boolean
  /** Trigger text when no report is open. */
  noneLabel?: string
  onSelect: (id: string | null) => void
  /** Leave out for a fixed set of reports that people pick from but cannot save to. */
  onSave?: (report: { name: string; categoryId: string | null }) => void
  onUpdate?: (id: string) => void
  onRename?: (id: string, name: string) => void
  onDelete?: (id: string) => void
  onCreateCategory?: (name: string) => void
  onRenameCategory?: (id: string, name: string) => void
  onDeleteCategory?: (id: string) => void
  /** What deleting a category does to its reports, shown in the confirmation. Say it if the app deletes them. */
  deleteCategoryNote?: string
  className?: string
}) {
  const [open, setOpen] = React.useState(false)
  const active = reports.find((r) => r.id === activeId) ?? null
  const hasLoose = reports.some((r) => !r.categoryId || !categories.some((c) => c.id === r.categoryId))
  const allCategories = hasLoose ? [...categories, { id: UNCATEGORIZED, name: "Uncategorized" }] : categories
  const categoryOf = (r: ToolbarReport) =>
    r.categoryId && categories.some((c) => c.id === r.categoryId) ? r.categoryId : UNCATEGORIZED
  const [category, setCategory] = React.useState<string>(
    (active && categoryOf(active)) || allCategories[0]?.id || UNCATEGORIZED,
  )
  // Opening the menu shows the open report's category, or the first category when no report is open.
  // Categories often arrive after the first paint, so the choice is made when the menu opens, not once.
  const categoryIds = allCategories.map((c) => c.id).join("\u0001")
  React.useEffect(() => {
    if (!open) return
    if (active) setCategory(categoryOf(active))
    else setCategory((cur) => (allCategories.some((c) => c.id === cur) ? cur : (allCategories[0]?.id ?? UNCATEGORIZED)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, categoryIds])
  const inCategory = reports.filter((r) => categoryOf(r) === category)

  // Dialogs
  type Pending =
    | { kind: "save"; asNew: boolean }
    | { kind: "update"; id: string }
    | { kind: "rename"; id: string }
    | { kind: "delete"; id: string }
    | { kind: "newCategory" }
    | { kind: "renameCategory"; id: string }
    | { kind: "deleteCategory"; id: string }
    | null
  const [pending, setPending] = React.useState<Pending>(null)
  const [name, setName] = React.useState("")
  const [saveCategory, setSaveCategory] = React.useState<string | null>(null)
  const ask = (p: NonNullable<Pending>, initialName = "") => {
    setName(initialName)
    setSaveCategory(category === UNCATEGORIZED ? (categories[0]?.id ?? null) : category)
    setOpen(false)
    setPending(p)
  }
  const close = () => setPending(null)
  const nameOf = (id: string) => reports.find((r) => r.id === id)?.name ?? ""
  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? ""
  const trimmed = name.trim()
  const reportTaken = (exceptId?: string) =>
    reports.some((r) => r.id !== exceptId && r.name.trim().toLowerCase() === trimmed.toLowerCase())
  const categoryTaken = (exceptId?: string) =>
    categories.some((c) => c.id !== exceptId && c.name.trim().toLowerCase() === trimmed.toLowerCase())

  const saveActions = !onSave ? null :
    active && modified ? (
      <>
        {onUpdate ? (
          <Button size="sm" onClick={() => ask({ kind: "update", id: active.id })}>
            Update report
          </Button>
        ) : null}
        <Button size="sm" variant="outline" onClick={() => ask({ kind: "save", asNew: true })}>
          Save as new
        </Button>
      </>
    ) : !active ? (
      <Button size="sm" disabled={!canSave} onClick={() => ask({ kind: "save", asNew: false })}>
        Save as report
      </Button>
    ) : null

  const tile = (on: boolean) =>
    cn(
      "border-border bg-background hover:bg-muted relative flex min-h-12 w-full cursor-pointer items-center rounded-lg border px-2.5 py-2 text-left text-sm font-medium transition-colors outline-none sf-focus",
      on && "border-foreground bg-foreground text-background hover:bg-foreground/90",
    )

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              size="lg"
              data-slot="toolbar-report-library"
              data-toolbar-fill={fill ? "" : undefined}
              className={cn(triggerClass, fill && "max-w-none min-w-0 shrink grow-[999000] basis-48 justify-start", className)}
            />
          }
        >
          <FolderOpenIcon aria-hidden="true" />
          {/* Reads "Report" until one is open, then the report's name. Sized to the word "Report" so the bar
              stays compact; longer names are cut with "..." and shown in full on hover. */}
          {fill ? (
            // Not a label the bar hides on a phone: here the name says which report is open.
            <span className={cn("min-w-0 flex-1 truncate text-left", !active && "text-muted-foreground")}>
              {active?.name ?? noneLabel}
            </span>
          ) : (
            <span data-toolbar-label="" className="relative flex min-w-0 text-left" title={active?.name}>
              <span aria-hidden="true" className="invisible">
                {noneLabel}
              </span>
              <span className={cn("absolute inset-0 truncate", !active && "text-muted-foreground")}>
                {active?.name ?? noneLabel}
              </span>
            </span>
          )}
          <Chevron />
        </PopoverTrigger>
        <PopoverContent
          align="start"
          // Opens under its button and takes the room to the right of it, so it never slides away to the left.
          // On a phone it is as wide as the screen allows.
          className="w-[min(52rem,max(22rem,var(--available-width)))] max-w-[calc(100vw-2rem)] gap-0 p-0"
        >
          <div className="flex min-h-56 flex-col sm:flex-row">
            <div className="flex shrink-0 flex-col border-b p-2 sm:w-52 sm:border-r sm:border-b-0">
              <div className="mb-2 flex items-center gap-1 px-1">
                <p className="text-muted-foreground min-w-0 flex-1 text-xs font-medium tracking-wide uppercase">
                  Categories
                </p>
                {onCreateCategory ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label="New category"
                    onClick={() => ask({ kind: "newCategory" })}
                  >
                    <PlusIcon />
                  </Button>
                ) : null}
              </div>
              <div className="flex flex-col gap-1">
                {allCategories.map((c) => (
                  <div key={c.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onMouseEnter={() => setCategory(c.id)}
                      onFocus={() => setCategory(c.id)}
                      onClick={() => setCategory(c.id)}
                      className={cn(
                        "hover:bg-muted min-w-0 flex-1 cursor-pointer truncate rounded-md px-2 py-1.5 text-left text-sm outline-none sf-focus",
                        c.id === category && "bg-muted text-foreground font-medium",
                      )}
                    >
                      {c.name}
                    </button>
                    {c.id !== UNCATEGORIZED && (onRenameCategory || onDeleteCategory) ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          aria-label={`${c.name} options`}
                          className="text-muted-foreground hover:bg-muted inline-flex size-6 cursor-pointer items-center justify-center rounded-md"
                        >
                          <EllipsisVerticalIcon className="size-3.5" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          {onRenameCategory ? (
                            <DropdownMenuItem onClick={() => ask({ kind: "renameCategory", id: c.id }, c.name)}>
                              Rename
                            </DropdownMenuItem>
                          ) : null}
                          {onDeleteCategory ? (
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => ask({ kind: "deleteCategory", id: c.id })}
                            >
                              Delete
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </div>
                ))}
                {allCategories.length === 0 ? (
                  <p className="text-muted-foreground px-2 py-1.5 text-sm">No categories yet</p>
                ) : null}
              </div>
            </div>
            <div className="min-w-0 flex-1 p-2">
              {inCategory.length === 0 ? (
                <p className="text-muted-foreground px-2 py-6 text-center text-sm">No reports in this category</p>
              ) : (
                <div className="grid grid-cols-1 items-stretch gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {inCategory.map((r) => (
                    // The options button sits inside the tile, on its right, so the tile takes the full width.
                    <div key={r.id} className="relative">
                      <button
                        type="button"
                        className={cn(tile(r.id === activeId), (onRename || onDelete) && "pr-9")}
                        onClick={() => {
                          onSelect(r.id === activeId ? null : r.id)
                          setOpen(false)
                        }}
                      >
                        <span className="min-w-0 break-words">{r.name}</span>
                      </button>
                      {onRename || onDelete ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            aria-label={`${r.name} options`}
                            className={cn(
                              "absolute top-1/2 right-1.5 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md outline-none sf-focus",
                              r.id === activeId
                                ? "text-background/70 hover:bg-background/15 hover:text-background data-popup-open:bg-background/15"
                                : "text-muted-foreground hover:bg-foreground/10 hover:text-foreground data-popup-open:bg-foreground/10",
                            )}
                          >
                            <EllipsisVerticalIcon className="size-3.5" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {onRename ? (
                              <DropdownMenuItem onClick={() => ask({ kind: "rename", id: r.id }, r.name)}>
                                Rename
                              </DropdownMenuItem>
                            ) : null}
                            {onDelete ? (
                              <DropdownMenuItem variant="destructive" onClick={() => ask({ kind: "delete", id: r.id })}>
                                Delete
                              </DropdownMenuItem>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t p-2 empty:hidden">
            {saveActions}
            {active && onSave ? (
              <Button
                size="sm"
                variant="ghost"
                className="ml-auto"
                onClick={() => {
                  onSelect(null)
                  setOpen(false)
                }}
              >
                Close report
              </Button>
            ) : null}
          </div>
        </PopoverContent>
      </Popover>

      {/* Name dialogs: save, rename, new category, rename category */}
      <Dialog
        open={
          pending?.kind === "save" ||
          pending?.kind === "rename" ||
          pending?.kind === "newCategory" ||
          pending?.kind === "renameCategory"
        }
        onOpenChange={(o: boolean) => !o && close()}
      >
        <DialogContent className="sm:max-w-sm">
          {(() => {
            if (!pending) return null
            const isCategory = pending.kind === "newCategory" || pending.kind === "renameCategory"
            const taken = isCategory
              ? categoryTaken(pending.kind === "renameCategory" ? pending.id : undefined)
              : reportTaken(pending.kind === "rename" ? pending.id : undefined)
            const ok = trimmed.length > 0 && !taken
            const title =
              pending.kind === "save"
                ? pending.asNew
                  ? "Save as new report"
                  : "Save as report"
                : pending.kind === "rename"
                  ? "Rename report"
                  : pending.kind === "newCategory"
                    ? "New category"
                    : "Rename category"
            const submit = () => {
              if (!ok) return
              if (pending.kind === "save") onSave?.({ name: trimmed, categoryId: saveCategory })
              if (pending.kind === "rename") onRename?.(pending.id, trimmed)
              if (pending.kind === "newCategory") onCreateCategory?.(trimmed)
              if (pending.kind === "renameCategory") onRenameCategory?.(pending.id, trimmed)
              close()
            }
            return (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  submit()
                }}
                className="flex flex-col gap-4"
              >
                <DialogHeader>
                  <DialogTitle>{title}</DialogTitle>
                  {pending.kind === "save" ? (
                    <DialogDescription>Saves the data, filters, dates, search, columns and sort.</DialogDescription>
                  ) : null}
                </DialogHeader>
                <div className="flex flex-col gap-2">
                  <label htmlFor="toolbar-report-name" className="text-sm font-medium">
                    Name
                  </label>
                  <Input
                    id="toolbar-report-name"
                    autoFocus
                    value={name}
                    maxLength={80}
                    onChange={(e) => setName(e.target.value)}
                    aria-invalid={taken || undefined}
                  />
                  {taken ? (
                    <p className="text-destructive text-xs">
                      {isCategory ? "A category" : "A report"} with this name already exists.
                    </p>
                  ) : null}
                </div>
                {pending.kind === "save" && categories.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium">Category</span>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full justify-between font-normal"
                            aria-label="Category"
                          />
                        }
                      >
                        <span className="truncate">{saveCategory ? categoryName(saveCategory) : "Uncategorized"}</span>
                        <ChevronDownIcon aria-hidden="true" className="text-muted-foreground" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start">
                        <DropdownMenuRadioGroup
                          value={saveCategory ?? UNCATEGORIZED}
                          onValueChange={(v: unknown) => setSaveCategory(v === UNCATEGORIZED ? null : String(v))}
                        >
                          {categories.map((c) => (
                            <DropdownMenuRadioItem key={c.id} value={c.id} closeOnClick>
                              {c.name}
                            </DropdownMenuRadioItem>
                          ))}
                          <DropdownMenuRadioItem value={UNCATEGORIZED} closeOnClick>
                            Uncategorized
                          </DropdownMenuRadioItem>
                        </DropdownMenuRadioGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ) : null}
                <DialogFooter>
                  <DialogClose render={<Button type="button" variant="ghost" />}>Cancel</DialogClose>
                  <Button type="submit" disabled={!ok}>
                    Save
                  </Button>
                </DialogFooter>
              </form>
            )
          })()}
        </DialogContent>
      </Dialog>

      {/* Confirm dialogs: update, delete report, delete category */}
      <Dialog
        open={pending?.kind === "update" || pending?.kind === "delete" || pending?.kind === "deleteCategory"}
        onOpenChange={(o: boolean) => !o && close()}
      >
        <DialogContent className="sm:max-w-sm">
          {pending?.kind === "update" ? (
            <>
              <DialogHeader>
                <DialogTitle>Update report</DialogTitle>
                <DialogDescription>
                  Replace "{nameOf(pending.id)}" with the current data, filters, dates, search, columns and sort?
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
                <Button
                  onClick={() => {
                    onUpdate?.(pending.id)
                    close()
                  }}
                >
                  Update
                </Button>
              </DialogFooter>
            </>
          ) : pending?.kind === "delete" ? (
            <>
              <DialogHeader>
                <DialogTitle>Delete report</DialogTitle>
                <DialogDescription>Delete "{nameOf(pending.id)}"? This can't be undone.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
                <Button
                  variant="destructive"
                  onClick={() => {
                    onDelete?.(pending.id)
                    close()
                  }}
                >
                  Delete
                </Button>
              </DialogFooter>
            </>
          ) : pending?.kind === "deleteCategory" ? (
            <>
              <DialogHeader>
                <DialogTitle>Delete category</DialogTitle>
                <DialogDescription>
                  Delete "{categoryName(pending.id)}"? {deleteCategoryNote}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
                <Button
                  variant="destructive"
                  onClick={() => {
                    onDeleteCategory?.(pending.id)
                    if (category === pending.id) setCategory(UNCATEGORIZED)
                    close()
                  }}
                >
                  Delete
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}

/* ---------- Export ---------- */

type ToolbarExportFormat = { value: string; label: string; description?: string }

const DEFAULT_EXPORT_FORMATS: ToolbarExportFormat[] = [
  { value: "csv", label: "CSV", description: "Spreadsheet for Excel or Sheets" },
  { value: "pdf", label: "PDF", description: "Printable document" },
]

type ToolbarExportEmail = { to: string[]; format: string; message: string }

/**
 * Export button that asks which format before exporting. With onEmail, the menu
 * also has Email: it opens a dialog to send the file to one or more people.
 */
function ToolbarExport({
  onExport,
  onEmail,
  formats = DEFAULT_EXPORT_FORMATS,
  label = "Export",
  disabled = false,
  className,
}: {
  /** Nothing to export yet (the report is loading). The button stays in its place, switched off. */
  disabled?: boolean
  onExport: (format: string) => void
  /** Sends the export by email. Return a promise to show "Sending..." until it settles. */
  onEmail?: (email: ToolbarExportEmail) => void | Promise<void>
  formats?: ToolbarExportFormat[]
  label?: string
  className?: string
}) {
  const [emailOpen, setEmailOpen] = React.useState(false)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          // Icon only on every bar, a 36px square (owner, 12/08/2026): so many lists carry it, and the
          // word took room the search and tabs need. The word is the hover tip and for screen readers.
          render={<Button size="lg" disabled={disabled} data-slot="toolbar-export" title={label} className={cn("relative size-9! min-w-0 shrink-0 grow-0! basis-9! justify-center gap-0 overflow-visible p-0!", className)} />}
        >
          <DownloadIcon aria-hidden="true" />
          <span className="sr-only">{label}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          {formats.map((f) => (
            <DropdownMenuItem key={f.value} onClick={() => onExport(f.value)} className="items-start py-1.5">
              {f.value === "pdf" ? <FileTextIcon className="mt-0.5" /> : <FileSpreadsheetIcon className="mt-0.5" />}
              <span className="flex flex-col">
                <span className="font-medium">{f.label}</span>
                {f.description ? <span className="text-muted-foreground text-xs">{f.description}</span> : null}
              </span>
            </DropdownMenuItem>
          ))}
          {onEmail ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setEmailOpen(true)} className="items-start py-1.5">
                <MailIcon className="mt-0.5" />
                <span className="flex flex-col">
                  <span className="font-medium">Email</span>
                  <span className="text-muted-foreground text-xs">Send the file to people</span>
                </span>
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {onEmail ? (
        <ExportEmailDialog open={emailOpen} onOpenChange={setEmailOpen} formats={formats} onSend={onEmail} />
      ) : null}
    </>
  )
}

function ExportEmailDialog({
  open,
  onOpenChange,
  formats,
  onSend,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  formats: ToolbarExportFormat[]
  onSend: (email: ToolbarExportEmail) => void | Promise<void>
}) {
  const [to, setTo] = React.useState<string[]>([])
  const [format, setFormat] = React.useState(formats[0]?.value ?? "")
  const [message, setMessage] = React.useState("")
  const [sending, setSending] = React.useState(false)
  const [error, setError] = React.useState("")
  const ids = React.useId()

  // Start fresh each time the dialog opens.
  React.useEffect(() => {
    if (open) {
      setTo([])
      setFormat(formats[0]?.value ?? "")
      setMessage("")
      setError("")
      setSending(false)
    }
  }, [open, formats])

  const bad = to.filter((e) => !isEmail(e))
  const canSend = to.length > 0 && bad.length === 0 && !sending

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSend) return
    setSending(true)
    setError("")
    try {
      await onSend({ to, format, message: message.trim() })
      onOpenChange(false)
    } catch {
      setError("Couldn't send the email. Try again.")
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Email this export</DialogTitle>
            <DialogDescription>Send the file to one or more people.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <label htmlFor={`${ids}-to`} className="text-sm font-medium">
              To
            </label>
            <EmailInput id={`${ids}-to`} value={to} onValueChange={setTo} aria-describedby={`${ids}-to-help`} />
            <p
              id={`${ids}-to-help`}
              className={cn("text-xs", bad.length ? "text-destructive" : "text-muted-foreground")}
            >
              {bad.length
                ? `Fix or remove ${bad.length === 1 ? "the address" : "the addresses"} in red.`
                : "Separate addresses with Enter, a comma or a space."}
            </p>
          </div>
          {formats.length > 1 ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">Format</legend>
              <div role="radiogroup" aria-label="Format" className="bg-muted flex w-fit rounded-md p-0.5">
                {formats.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    role="radio"
                    aria-checked={format === f.value}
                    onClick={() => setFormat(f.value)}
                    className="text-muted-foreground aria-checked:bg-background aria-checked:text-foreground h-7 cursor-pointer rounded px-3 text-sm outline-none aria-checked:shadow-sm sf-focus"
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}
          <div className="flex flex-col gap-2">
            <label htmlFor={`${ids}-msg`} className="text-sm font-medium">
              Message <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <textarea
              id={`${ids}-msg`}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              className="border-input dark:bg-input/30 placeholder:text-muted-foreground min-h-20 w-full resize-y rounded-lg border bg-transparent px-2.5 py-2 text-sm outline-none sf-focus"
            />
          </div>
          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="ghost" />}>Cancel</DialogClose>
            <Button type="submit" disabled={!canSend}>
              <MailIcon aria-hidden="true" />
              {sending ? "Sending..." : to.length > 1 ? `Send to ${to.length} people` : "Send"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Field ---------- */

/**
 * The place for an app's own picker on a bar (a combobox the library does not have). It takes the bar's
 * rules with nothing passed: a 10rem starting width, a share of the free room, the small width when the
 * bar is tight, and a button inside as tall as every other part and as wide as the field.
 */
function ToolbarField({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="toolbar-field"
      className={cn("min-w-0 basis-40 [&>*]:w-full [&>button]:h-9", className)}
      {...props}
    />
  )
}

/* ---------- Actions ---------- */

/** Buttons pinned to the right edge. Every one is the same height as Export (owner, 11/30/2026). */
function ToolbarActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="toolbar-actions"
      className={cn("ml-auto flex shrink-0 flex-wrap items-center gap-2 [&_[data-slot=button]]:h-9 [&_[data-slot=button]]:text-sm", className)}
      {...props}
    />
  )
}

export {
  ToolbarTreeFilter,
  Toolbar,
  ToolbarReportLibrary,
  ToolbarLabel,
  ToolbarActions,
  ToolbarActiveFilters,
  ToolbarCount,
  ToolbarDateRange,
  ToolbarExport,
  ToolbarExport as ExportMenu,
  ToolbarFilter,
  ToolbarFilterDialog,
  ToolbarFoldAll,
  ToolbarField,
  ToolbarSavedViews,
  ToolbarSearch,
  ToolbarTabs,
  ToolbarViews,
  activeFilterItems,
  defaultDatePresets,
  matchesCondition,
}
export type {
  ToolbarSearchResults,
  ToolbarSearchSection,
  ToolbarSearchResultItem,
  ToolbarTreeGroup,
  ToolbarReport,
  ToolbarReportCategory,
  ToolbarActiveFilter,
  ToolbarSavedView,
  ToolbarExportFormat,
  ToolbarDatePreset,
  ToolbarExportEmail,
  ToolbarDateRangeValue,
  ToolbarTab,
  ToolbarFilterGroup,
  ToolbarFilterOption,
  ToolbarFilterProps,
  ToolbarFilterValues,
  ToolbarColumnFilter,
  ToolbarColumnCondition,
  ToolbarColumnConditions,
  ToolbarConditionOp,
  ToolbarView,
}
