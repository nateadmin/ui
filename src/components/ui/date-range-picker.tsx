"use client"

import * as React from "react"
import { ArrowRightIcon, CalendarIcon, ChevronDownIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { DateInput, formatDate } from "@/components/ui/date-picker"

/*
 * One field for a start and end date that opens two months side by side,
 * like picking flights. The first click sets the start, the second sets the
 * end; while choosing the end, hovering previews the range. The header shows
 * both dates and highlights the one being picked; after the end is picked it
 * stays on End.
 *
 * Pass presets to add a Period dropdown at the top (Today, This month...).
 * Picking a period sets the range and closes the picker. The field then shows
 * the period's name; any other range shows its dates.
 */

type DateRange = { from?: Date; to?: Date }

type DateRangePreset = {
  id: string
  /** Text, or text worked out from today (for "Q2 2026"). */
  label: string | ((today: Date) => string)
  /** Gets today's date (in the picker's time zone) and returns the range. */
  range: (today: Date) => { from: Date; to: Date }
  /** Heading the period sits under in the Period menu, such as "Days". */
  group?: string
}

const presetLabel = (p: DateRangePreset, today: Date) => (typeof p.label === "function" ? p.label(today) : p.label)

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const startOfWeek = (d: Date) => addDays(d, -d.getDay())
const sameDay = (a?: Date, b?: Date) =>
  !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
/** The quarter n quarters before today's (0 is this quarter): its first and last day. */
const quarterOf = (t: Date, back: number) => {
  const first = new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3 - back * 3, 1)
  return { from: first, to: new Date(first.getFullYear(), first.getMonth() + 3, 0), q: Math.floor(first.getMonth() / 3) + 1 }
}
/** The last n days, today included. */
const lastDays = (t: Date, n: number) => ({ from: addDays(t, -(n - 1)), to: t })
/** From the same day n months back (plus one) to today. */
const lastMonths = (t: Date, n: number) => ({ from: addDays(new Date(t.getFullYear(), t.getMonth() - n, t.getDate()), 1), to: t })

/*
 * The standard periods, in rows: Days, Weeks, Months, Quarters and Years. "N days" and "N weeks" end today, and count today. Weeks start on
 * Sunday. "This ..." runs from the start of the period to today.
 */
const defaultDatePresets: DateRangePreset[] = [
  // Days
  ...([
    { id: "today", label: "Today", range: (t: Date) => ({ from: t, to: t }) },
    { id: "yesterday", label: "Yesterday", range: (t: Date) => ({ from: addDays(t, -1), to: addDays(t, -1) }) },
    { id: "24h", label: "24h", range: (t: Date) => ({ from: addDays(t, -1), to: t }) },
    ...[3, 7, 14, 30, 60, 90, 120].map((n) => ({
      id: `${n}-days`,
      label: `${n} days`,
      range: (t: Date) => lastDays(t, n),
    })),
  ] as DateRangePreset[]).map((p) => ({ ...p, group: "Days" })),
  // Weeks
  ...([
    { id: "this-week", label: "This week", range: (t: Date) => ({ from: startOfWeek(t), to: t }) },
    {
      id: "last-week",
      label: "Last week",
      range: (t: Date) => ({ from: addDays(startOfWeek(t), -7), to: addDays(startOfWeek(t), -1) }),
    },
    ...[1, 2, 3, 4].map((n) => ({
      id: `${n}-weeks`,
      label: n === 1 ? "1 week" : `${n} weeks`,
      range: (t: Date) => lastDays(t, n * 7),
    })),
  ] as DateRangePreset[]).map((p) => ({ ...p, group: "Weeks" })),
  // Months
  ...([
    {
      id: "this-month",
      label: "This month",
      range: (t: Date) => ({ from: new Date(t.getFullYear(), t.getMonth(), 1), to: t }),
    },
    {
      id: "last-month",
      label: "Last month",
      range: (t: Date) => ({
        from: new Date(t.getFullYear(), t.getMonth() - 1, 1),
        to: new Date(t.getFullYear(), t.getMonth(), 0),
      }),
    },
    ...[3, 6, 12].map((n) => ({ id: `${n}-months`, label: `${n} months`, range: (t: Date) => lastMonths(t, n) })),
  ] as DateRangePreset[]).map((p) => ({ ...p, group: "Months" })),
  // Quarters
  ...([
    { id: "this-quarter", label: "This quarter", range: (t: Date) => ({ from: quarterOf(t, 0).from, to: t }) },
    { id: "last-quarter", label: "Last quarter", range: (t: Date) => quarterOf(t, 1) },
    ...[2, 3, 4, 5, 6, 7].map((n) => ({
      id: `quarter-${n}-back`,
      label: (t: Date) => {
        const q = quarterOf(t, n)
        return `Q${q.q} ${q.from.getFullYear()}`
      },
      range: (t: Date) => quarterOf(t, n),
    })),
  ] as DateRangePreset[]).map((p) => ({ ...p, group: "Quarters" })),
  // Years
  ...([
    { id: "this-year", label: "This year", range: (t: Date) => ({ from: new Date(t.getFullYear(), 0, 1), to: t }) },
    {
      id: "last-year",
      label: "Last year",
      range: (t: Date) => ({ from: new Date(t.getFullYear() - 1, 0, 1), to: new Date(t.getFullYear() - 1, 11, 31) }),
    },
    ...[2, 3, 4].map((n) => ({
      id: `year-${n}-back`,
      label: (t: Date) => String(t.getFullYear() - n),
      range: (t: Date) => ({ from: new Date(t.getFullYear() - n, 0, 1), to: new Date(t.getFullYear() - n, 11, 31) }),
    })),
  ] as DateRangePreset[]).map((p) => ({ ...p, group: "Years" })),
]

/** Today's calendar date in an IANA time zone, as a local-midnight Date. */
function todayIn(timeZone: string): Date {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date())
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return new Date(get("year"), get("month") - 1, get("day"))
}

/** The presets by group, in their order. */
function periodGroups(presets: DateRangePreset[]) {
  const groups: Array<{ name: string; items: DateRangePreset[] }> = []
  for (const p of presets) {
    const name = p.group ?? ""
    let g = groups.find((x) => x.name === name)
    if (!g) groups.push((g = { name, items: [] }))
    g.items.push(p)
  }
  return groups
}

const DAY = 24 * 60 * 60 * 1000
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
/** The range with its two days in order: typing can put the later one first. */
const ordered = (r: DateRange): DateRange => (r.from && r.to && r.from > r.to ? { from: r.to, to: r.from } : r)
const daysBetween = (a: Date, b: Date) => Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY) + 1

/** Two months on wide screens, one on phones. */
function useMonths() {
  const query = "(min-width: 640px)"
  const [wide, setWide] = React.useState(() => typeof window === "undefined" || window.matchMedia(query).matches)
  React.useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setWide(mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return wide ? 2 : 1
}

/* A Start or End box. Click it to pick that date on the calendar, or type the
   date straight into it. */
function DateSlot({
  label,
  date,
  active,
  onActivate,
  onType,
  onEnter,
  onComplete,
  inputRef,
  min,
  max,
  hint,
}: {
  label: string
  date?: Date
  active: boolean
  onActivate: () => void
  onType: (date: Date | undefined) => void
  onEnter?: () => void
  /** The year was just finished: a whole date is in. */
  onComplete?: () => void
  inputRef: React.Ref<HTMLInputElement>
  min?: Date
  max?: Date
  /** Gray text while empty, such as the data's first or last date. */
  hint?: Date
}) {
  return (
    <label
      data-active={active || undefined}
      className={cn(
        "flex h-8 w-[5.75rem] grow cursor-text items-center rounded-lg border px-1.5 transition-colors sm:w-32 sm:grow-0 sm:px-2.5",
        active ? "border-foreground/40 bg-muted/40" : "border-border hover:bg-muted/40",
      )}
    >
      <DateInput
        inputRef={inputRef}
        aria-label={label}
        value={date}
        min={min}
        max={max}
        onFocus={onActivate}
        onValueChange={onType}
        onEnter={onEnter}
        onComplete={onComplete}
        placeholder={hint ? formatDate(hint) : undefined}
        className={cn("text-[13px] sm:text-sm", date && "font-medium")}
      />
    </label>
  )
}

function DateRangePicker({
  value,
  onChange,
  min,
  max,
  placeholder = "Select dates",
  presets,
  timeZone = "America/New_York",
  dataRange,
  fields,
  field,
  onFieldChange,
  iconOnly = false,
  className,
}: {
  /**
   * The trigger is a 36px square with the calendar alone (a Toolbar's date range, owner 12/08/2026). The
   * range it holds is in the hover tip and for screen readers, and a dot on the corner says one is set.
   */
  iconOnly?: boolean
  /** Only the calendar day of each date counts; a time of day is ignored. */
  value: DateRange
  /**
   * Called when the picker closes with a complete range that differs from `value` (Done, a click
   * outside, Enter), when a preset is picked, and when the range is cleared. Never while the person
   * is still typing or clicking inside the popup (owner, 12/02/2026: the page used to refetch and
   * redraw on every keystroke).
   */
  onChange: (range: DateRange) => void
  min?: Date
  max?: Date
  placeholder?: string
  /** Quick ranges in a Presets menu at the top. Leave out to hide it. */
  presets?: DateRangePreset[]
  /** Decides what "today" is for the presets. */
  timeZone?: string
  /** Earliest and latest date in the data now shown. While no range is set, the Start and End fields
      show these (in gray) and the calendar opens on them. */
  dataRange?: DateRange
  /** The date columns the range can apply to, when the data has more than one. The field names the
      one in use ("Funding date: ...") and the picker has a menu to change it. */
  fields?: Array<{ id: string; label: string }>
  /** The date column in use, by id. */
  field?: string
  onFieldChange?: (field: string) => void
  className?: string
}) {
  // Every date is read as its calendar day. A page that passed "now" or noon used to make each
  // comparison below come out wrong: the field thought a date had been retyped whenever it lost
  // focus, moved on to End, and the next calendar click set the wrong end of the range (12/03/2026).
  const fromTime = value.from ? startOfDay(value.from).getTime() : undefined
  const toTime = value.to ? startOfDay(value.to).getTime() : undefined
  const v = React.useMemo<DateRange>(
    () => ({ from: fromTime == null ? undefined : new Date(fromTime), to: toTime == null ? undefined : new Date(toTime) }),
    [fromTime, toTime],
  )
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState<DateRange>(v)
  const [picking, setPicking] = React.useState<"from" | "to">("from")
  const [hover, setHover] = React.useState<Date | undefined>()
  const [month, setMonth] = React.useState<Date>(v.from ?? dataRange?.from ?? new Date())
  const [pickedId, setPickedId] = React.useState<string>()
  const fromRef = React.useRef<HTMLInputElement>(null)
  const toRef = React.useRef<HTMLInputElement>(null)
  /** The popup's top row: the presets menu hangs from it and takes its width. */
  const headRef = React.useRef<HTMLDivElement>(null)
  const months = useMonths()

  /* The draft reaches the page only when the popup closes with a whole range that changed. */
  const commit = (typed: DateRange) => {
    const r = ordered(typed)
    if (!r.from || !r.to) return
    if (sameDay(r.from, v.from) && sameDay(r.to, v.to)) return
    onChange(r)
  }

  const openWith = (next: boolean) => {
    setOpen(next)
    if (next) {
      setDraft(v)
      setPicking("from")
      setHover(undefined)
      // A set range opens on its start. Otherwise the calendar ends on the data's last date, or today.
      const end = dataRange?.to ?? new Date()
      setMonth(v.from ?? new Date(end.getFullYear(), end.getMonth() - (months - 1), 1))
    } else {
      commit(draft)
    }
  }

  /* Bring a typed date into view, leaving the calendar alone if it already shows. */
  const show = (d: Date) => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1)
    const after = new Date(month.getFullYear(), month.getMonth() + months, 1)
    if (d >= first && d < after) return
    setMonth(new Date(d.getFullYear(), d.getMonth() - (d < first ? 0 : months - 1), 1))
  }

  /* Typing and the calendar work on the same draft, each on its own and together (owner, 12/03/2026).
     A typed date lands in its own box and nowhere else: nothing moves while a date is half typed, and
     leaving a box never counts as typing. When the year of the start is finished the picker moves on
     to the end, the same as after a calendar click on the start. */
  const typeFrom = (d: Date | undefined) => {
    setDraft((cur) => ({ from: d, to: cur.to }))
    if (d) show(d)
  }
  const typeTo = (d: Date | undefined) => {
    setDraft((cur) => ({ from: cur.from, to: d }))
    if (d) show(d)
  }
  const fromDone = () => {
    // A start after the end begins a new range, as a calendar click does.
    setDraft((cur) => (cur.from && cur.to && cur.from > cur.to ? { from: cur.from, to: undefined } : cur))
    setPicking("to")
    requestAnimationFrame(() => toRef.current?.focus())
  }
  // An end before the start: the two trade places, so the range holds both typed days.
  const toDone = () => setDraft((cur) => ordered(cur))

  /* Picking the start moves on to the end. Once the end is picked it stays the
     active box: another click changes the end (a day before the start begins
     a new range). Click the Start box to change the start instead. */
  const pick = (day: Date) => {
    const cur = ordered(draft)
    if (picking === "from") {
      const keepEnd = cur.to && day <= cur.to ? cur.to : undefined
      setDraft({ from: day, to: keepEnd })
      setPicking("to")
      return
    }
    if (!cur.from || day < cur.from) {
      setDraft({ from: day, to: undefined })
      return
    }
    setDraft({ from: cur.from, to: day })
    setHover(undefined)
  }

  // What the calendar and the counts read: the draft with its two days in order.
  const range = ordered(draft)

  const preview =
    picking === "to" && range.from && hover && hover > range.from ? { from: range.from, to: hover } : undefined

  const days = range.from && range.to ? daysBetween(range.from, range.to) : 0

  const today = presets?.length ? todayIn(timeZone) : undefined
  // Some periods cover the same days ("2 weeks", "14 days"): the one picked keeps its name.
  const covers = (p: DateRangePreset, r: DateRange) => {
    const x = p.range(today!)
    return sameDay(x.from, r.from) && sameDay(x.to, r.to)
  }
  const matchOf = (r: DateRange) =>
    today
      ? (presets?.find((p) => p.id === pickedId && covers(p, r)) ?? presets?.find((p) => covers(p, r)))
      : undefined
  const active = matchOf(v)
  const draftPeriod = matchOf(range)
  // What the field holds, in words: the hover tip and screen reader text of an icon-only trigger.
  const tipOf = fields?.find((f) => f.id === field)?.label ?? "Date range"
  const tip = active && today ? `${tipOf}: ${presetLabel(active, today)}` : v.from && v.to ? `${tipOf}: ${formatDate(v.from)} to ${formatDate(v.to)}` : tipOf

  return (
    <Popover open={open} onOpenChange={openWith}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="lg"
            data-slot="date-range-trigger"
            title={iconOnly ? tip : fields?.find((f) => f.id === field)?.label}
            className={cn(
              iconOnly
                ? "relative size-9! min-w-0 shrink-0 grow-0! basis-9! justify-center gap-0 overflow-visible p-0!"
                : "max-w-full shrink-0 justify-start gap-2 font-normal tabular-nums",
              className,
            )}
          />
        }
      >
        <CalendarIcon aria-hidden="true" />
        {iconOnly ? (
          <>
            <span className="sr-only">{tip}</span>
            {active || (v.from && v.to) ? (
              <span aria-hidden="true" data-date-set="" className="bg-primary ring-card absolute -top-1 -right-1 size-2.5 rounded-full ring-2" />
            ) : null}
          </>
        ) : null}
        {/* Every text the field can show sits in one grid cell, so the field is always as wide as the widest
            (a full date range) and never changes width when dates or a period are picked. */}
        <span data-toolbar-label="" className={cn("grid min-w-0 text-left", iconOnly && "hidden")}>
          {(() => {
            const shown = active ? `p:${active.id}` : v.from && v.to ? "dates" : "empty"
            // Until a range is set, the field names the date column it filters ("Funding Date").
            const fieldLabels = fields?.length ? fields : null
            const layer = (key: string, node: React.ReactNode, extra?: string) => (
              <span
                key={key}
                aria-hidden={key === shown ? undefined : true}
                className={cn(
                  "col-start-1 row-start-1 flex min-w-0 items-center gap-2 overflow-hidden whitespace-nowrap",
                  key !== shown && "invisible",
                  extra,
                )}
              >
                {node}
              </span>
            )
            const sample = new Date(2000, 0, 1)
            const from = v.from && v.to ? v.from : sample
            const to = v.from && v.to ? v.to : sample
            // A period is named with what it is a period of ("Date range: 30 days", or the date column),
            // so the field reads as a date range and not as a bare "30 days" (owner, 12/03/2026).
            const periodOf = fieldLabels?.find((f) => f.id === field)?.label ?? "Date range"
            return [
              ...(fieldLabels
                ? fieldLabels.map((f) =>
                    layer(f.id === field ? "empty" : `f:${f.id}`, f.label, "text-muted-foreground"),
                  )
                : [layer("empty", placeholder, "text-muted-foreground")]),
              // A set range is shown a size smaller, so the field stays compact.
              layer(
                "dates",
                <>
                  {formatDate(from)}
                  <ArrowRightIcon aria-label="to" className="text-muted-foreground size-3" />
                  {formatDate(to)}
                </>,
                "gap-1 text-xs",
              ),
              ...(today
                ? (presets ?? []).map((p) =>
                    layer(
                      `p:${p.id}`,
                      <span>
                        <span className="text-muted-foreground">{periodOf}: </span>
                        {presetLabel(p, today)}
                      </span>,
                    ),
                  )
                : []),
            ]
          })()}
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto gap-0 p-0" initialFocus={fromRef}>
        {/* One row: start, end, then the Period menu. On a phone the date fields narrow to fit; on the
            narrowest phones Period wraps under them. */}
        <div ref={headRef} className="flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-1.5 border-b p-3 sm:flex-nowrap sm:gap-2">
          <DateSlot
            label="Start date"
            date={draft.from}
            active={picking === "from"}
            onActivate={() => setPicking("from")}
            onType={typeFrom}
            onComplete={fromDone}
            inputRef={fromRef}
            min={min}
            max={max}
            hint={dataRange?.from}
          />
          <ArrowRightIcon aria-hidden="true" className="text-muted-foreground size-3.5 shrink-0" />
          <DateSlot
            label="End date"
            date={draft.to}
            active={picking === "to"}
            onActivate={() => setPicking("to")}
            onType={typeTo}
            onComplete={toDone}
            onEnter={() => openWith(false)}
            inputRef={toRef}
            min={min}
            max={max}
            hint={dataRange?.to}
          />
          {presets?.length && today ? (
            <div className="ml-auto shrink-0 sm:pl-2">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label="Period"
                      data-slot="date-range-period"
                      className="h-8 gap-1.5 font-normal"
                    />
                  }
                >
                  {draftPeriod ? presetLabel(draftPeriod, today) : "Presets"}
                  <ChevronDownIcon aria-hidden="true" className="text-muted-foreground" />
                </DropdownMenuTrigger>
                {/* The menu hangs from the popup's top row, not from the button, and is exactly as wide
                    as the popup: it never sticks out past the calendar behind it (owner, 12/08/2026). */}
                <DropdownMenuContent
                anchor={headRef}
                align="start"
                sideOffset={0}
                data-slot="date-range-presets"
                className="max-h-[min(36rem,var(--available-height))] w-(--anchor-width) max-w-(--anchor-width) min-w-0 p-0"
              >
                <DropdownMenuRadioGroup
                  value={draftPeriod ? draftPeriod.id : ""}
                  onValueChange={(v: unknown) => {
                    const preset = presets.find((p) => p.id === v)
                    if (!preset) return
                    const range = preset.range(today)
                    setPickedId(preset.id)
                    setDraft(range)
                    setPicking("to")
                    onChange(range)
                    setOpen(false)
                  }}
                >
                  {/* One row per group (Days, Weeks...), with a thin line between rows. */}
                  {periodGroups(presets).map((g, gi) => (
                    <DropdownMenuGroup
                      key={g.name || gi}
                      className="border-border flex flex-col gap-1.5 border-b px-3 py-2.5 last:border-b-0"
                    >
                      {g.name ? (
                        <DropdownMenuLabel className="px-0 py-0 text-[11px] tracking-wide uppercase">
                          {g.name}
                        </DropdownMenuLabel>
                      ) : null}
                      <div className="flex flex-wrap gap-1">
                        {g.items.map((p) => (
                          <DropdownMenuRadioItem
                            key={p.id}
                            value={p.id}
                            closeOnClick
                            className="border-border data-checked:border-foreground data-checked:bg-foreground data-checked:text-background data-checked:focus:bg-foreground/90 data-checked:focus:text-background h-7 rounded-md border px-2.5 py-0 pr-2.5 text-[12px] whitespace-nowrap tabular-nums [&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden"
                          >
                            {presetLabel(p, today)}
                          </DropdownMenuRadioItem>
                        ))}
                      </div>
                    </DropdownMenuGroup>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : null}
        </div>
        <Calendar
          mode="range"
          numberOfMonths={months}
          // Each month shows its own days only. With the neighbours' days filled in, a range's start or end
          // was drawn twice (11/30 in November and again at the top of December) (owner, 12/03/2026).
          showOutsideDays={months === 1}
          captionLayout="dropdown"
          month={month}
          onMonthChange={setMonth}
          selected={range.from ? { from: range.from, to: range.to } : undefined}
          onSelect={() => {}}
          onDayClick={(day, modifiers) => {
            if (!modifiers.disabled) pick(day)
          }}
          onDayMouseEnter={(day) => setHover(day)}
          onDayMouseLeave={() => setHover(undefined)}
          disabled={[...(min ? [{ before: min }] : []), ...(max ? [{ after: max }] : [])]}
          modifiers={preview ? { preview } : undefined}
          modifiersClassNames={{ preview: "bg-muted/60 [&>button]:bg-transparent" }}
          className="p-3"
        />
        <div className="flex items-center justify-between gap-3 border-t px-3 py-2">
          {fields && fields.length > 1 && onFieldChange ? (
            // Which date column the range applies to. Long lists scroll.
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label="Date to filter by"
                    data-slot="date-range-field"
                    className="h-8 max-w-48 min-w-0 gap-1.5 font-normal"
                  />
                }
              >
                <span className="truncate">{fields.find((f) => f.id === field)?.label ?? "Date"}</span>
                <ChevronDownIcon aria-hidden="true" className="text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="top" className="max-h-72">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Filter by</DropdownMenuLabel>
                  <DropdownMenuRadioGroup value={field ?? ""} onValueChange={(v: unknown) => onFieldChange(String(v))}>
                    {fields.map((f) => (
                      <DropdownMenuRadioItem key={f.id} value={f.id} closeOnClick>
                        {f.label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          <span
            className={cn(
              "text-muted-foreground text-xs tabular-nums",
              fields && fields.length > 1 && onFieldChange && "max-sm:sr-only",
            )}
            aria-live="polite"
          >
            {picking === "to" && range.from && !range.to
              ? "Now pick the end date"
              : days > 0
                ? `${days} ${days === 1 ? "day" : "days"} selected`
                : "Pick the start date"}
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={!draft.from}
              onClick={() => {
                setDraft({})
                setPicking("from")
                onChange({})
              }}
            >
              Clear
            </Button>
            <Button size="sm" onClick={() => openWith(false)}>
              Done
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export { DateRangePicker, defaultDatePresets, todayIn }
export type { DateRange, DateRangePreset }
