import * as React from "react"
import { CalendarIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

function formatDate(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, "0")
  const dd = String(date.getDate()).padStart(2, "0")
  return `${mm}/${dd}/${date.getFullYear()}`
}

/** Reads a typed date: m/d/yyyy or mm/dd/yyyy (slashes, dashes or dots), or
    8 digits as mmddyyyy. Returns undefined unless it is a real calendar day. */
function parseDate(text: string): Date | undefined {
  const t = text.trim()
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(t)
  if (!m) return undefined
  const [mm, dd, yyyy] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const d = new Date(yyyy, mm - 1, dd)
  return d.getFullYear() === yyyy && d.getMonth() === mm - 1 && d.getDate() === dd ? d : undefined
}

const sameDate = (a?: Date, b?: Date) =>
  a && b
    ? a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
    : !a && !b

/* The three parts of a typed date, as the digits typed so far: month, day, year. */
type Parts = [string, string, string]
const PART_SPAN = [
  [0, 2],
  [3, 5],
  [6, 10],
] as const
const PART_HOLD = ["mm", "dd", "yyyy"]
const partsOf = (d?: Date): Parts =>
  d
    ? [String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0"), String(d.getFullYear()).padStart(4, "0")]
    : ["", "", ""]
const showParts = (p: Parts) => p.map((v, i) => (v ? v.padStart(i === 2 ? 4 : 2, "0") : PART_HOLD[i])).join("/")
/** The date the parts make, if they make a real one. A year before 1900 is a slip of the hand, not a date. */
const dateOfParts = (p: Parts) =>
  p[0] && p[1] && p[2].length === 4 && Number(p[2]) >= 1900 ? parseDate(`${p[0]}/${p[1]}/${p[2]}`) : undefined
const partsEmpty = (p: Parts) => !p[0] && !p[1] && !p[2]
/** A year typed as two digits means this century. */
const wholeYear = (p: Parts): Parts => (p[2].length === 2 ? [p[0], p[1], `20${p[2]}`] : p)

/*
 * A text field for one date, typed the way a date field is on any good picker (owner, 12/03/2026):
 * the field is three parts, month / day / year, and one part is highlighted at a time. Typing fills
 * the highlighted part and moves on by itself: month, then day, then year, without touching the
 * slashes. Click or double-click a part to retype just that part; the arrow keys and "/" move between
 * parts, Backspace empties one. A whole, real date is taken as soon as its last part is filled, and
 * `onComplete` fires only when the year is finished, so a range can move on to its end date then and
 * never in the middle of a date. Leaving the field takes a whole date or goes back to the last one.
 * A date set from outside (a calendar click) always shows at once, focused or not.
 */
function DateInput({
  value,
  onValueChange,
  min,
  max,
  placeholder = "mm/dd/yyyy",
  className,
  inputRef,
  onEnter,
  onComplete,
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "onChange" | "min" | "max"> & {
  value?: Date
  /** Gets the typed date, or undefined when the field is emptied. */
  onValueChange: (date: Date | undefined) => void
  min?: Date
  max?: Date
  inputRef?: React.Ref<HTMLInputElement>
  /** Called after Enter takes a date. */
  onEnter?: () => void
  /** Called when the last digit of the year (or a pasted date) finishes a real date. */
  onComplete?: () => void
}) {
  // The working state lives in a ref so several characters in one event (a paste, a phone keyboard)
  // each see the one before; `redraw` shows it.
  const state = React.useRef<{ parts: Parts; active: number; fresh: boolean }>({ parts: partsOf(value), active: 0, fresh: true })
  const [, redraw] = React.useReducer((n: number) => n + 1, 0)
  const [focused, setFocused] = React.useState(false)
  const el = React.useRef<HTMLInputElement | null>(null)
  const byMouse = React.useRef(false)
  const s = state.current

  // A date set from outside shows at once. Compared by calendar day, never by the time of day.
  const valueKey = value ? `${value.getFullYear()}-${value.getMonth()}-${value.getDate()}` : ""
  React.useEffect(() => {
    if (!sameDate(dateOfParts(state.current.parts), value)) {
      state.current.parts = partsOf(value)
      state.current.fresh = true
      redraw()
    }
  }, [valueKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // The highlighted part is the selection, after every draw.
  React.useLayoutEffect(() => {
    const input = el.current
    if (!focused || !input || document.activeElement !== input) return
    const [from, to] = PART_SPAN[s.active] ?? PART_SPAN[0]
    if (input.selectionStart !== from || input.selectionEnd !== to) input.setSelectionRange(from, to)
  })

  const inRange = (d: Date) => (!min || d >= min) && (!max || d <= max)
  const whole = s.parts[0] !== "" && s.parts[1] !== "" && s.parts[2].length === 4
  const typed = dateOfParts(s.parts)
  const invalid = whole && (!typed || !inRange(typed))

  /** Hands a whole, real date to the owner. Says whether the parts make one. */
  const take = (parts: Parts) => {
    const d = dateOfParts(parts)
    if (!d || !inRange(d)) return false
    if (!sameDate(d, value)) onValueChange(d)
    return true
  }
  const go = (part: number) => {
    s.active = Math.min(2, Math.max(0, part))
    s.fresh = true
  }
  const digit = (ch: string) => {
    const i = s.active
    const before = s.fresh ? "" : (s.parts[i] ?? "")
    const parts: Parts = [...s.parts]
    let filled = false
    if (i === 2) {
      parts[2] = before.length >= 4 ? ch : before + ch
      filled = parts[2].length === 4
    } else {
      const top = i === 0 ? 12 : 31
      let next = before + ch
      // "15" is no month: the 5 starts the part again.
      if (next.length > 2 || (next.length === 2 && (Number(next) > top || Number(next) === 0))) next = ch
      parts[i] = next
      // A first digit that can only be the whole part ("5" for a month, "4" for a day) moves on too.
      filled = next.length === 2 || Number(next) > (i === 0 ? 1 : 3)
    }
    s.parts = parts
    s.fresh = false
    if (!filled) return
    const ok = take(parts)
    if (i < 2) go(i + 1)
    else {
      s.fresh = true
      if (ok) onComplete?.()
    }
  }
  const erase = () => {
    if (s.parts[s.active]) {
      const parts: Parts = [...s.parts]
      parts[s.active] = ""
      s.parts = parts
      s.fresh = true
      if (partsEmpty(parts) && value) onValueChange(undefined)
    } else if (s.active > 0) go(s.active - 1)
  }
  const nudge = (by: number) => {
    const i = s.active
    const parts: Parts = [...s.parts]
    if (i === 2) {
      const year = parts[2].length === 4 ? Number(parts[2]) + by : new Date().getFullYear()
      parts[2] = String(Math.min(9999, Math.max(1, year))).padStart(4, "0")
    } else {
      const top = i === 0 ? 12 : 31
      const now = parts[i] ? Number(parts[i]) : by > 0 ? 0 : top + 1
      parts[i] = String(((now - 1 + by + top) % top) + 1).padStart(2, "0")
    }
    s.parts = parts
    s.fresh = true
    take(parts)
  }
  const paste = (text: string) => {
    const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text.trim())
    const d = parseDate(iso ? `${iso[2]}/${iso[3]}/${iso[1]}` : text)
    if (!d) return false
    s.parts = partsOf(d)
    go(2)
    if (take(s.parts)) onComplete?.()
    return true
  }
  const revert = () => {
    s.parts = partsOf(value)
    s.fresh = true
  }

  // Text that arrives without a key press (a phone keyboard, dictation, a drop) is read before the
  // browser writes it, so the field never holds anything but its three parts. React's own change event
  // is no use here: it stays silent when the new text equals the old, as "2026" typed over "2026" does.
  const feed = React.useRef<(event: InputEvent) => void>(() => {})
  feed.current = (event) => {
    const kind = String(event.inputType || "")
    if (kind.startsWith("delete")) erase()
    else if (kind.startsWith("insert")) {
      const text = event.data ?? event.dataTransfer?.getData("text") ?? ""
      if (!paste(text)) for (const ch of text.replace(/D/g, "")) digit(ch)
    } else return
    event.preventDefault()
    redraw()
  }
  React.useEffect(() => {
    const input = el.current
    if (!input) return
    const on = (event: Event) => feed.current(event as InputEvent)
    input.addEventListener("beforeinput", on)
    return () => input.removeEventListener("beforeinput", on)
  }, [])

  return (
    <input
      {...props}
      ref={(node) => {
        el.current = node
        if (typeof inputRef === "function") inputRef(node)
        else if (inputRef) (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = node
      }}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder}
      value={focused || !partsEmpty(s.parts) ? showParts(s.parts) : ""}
      aria-invalid={invalid || undefined}
      data-empty={partsEmpty(s.parts) || undefined}
      onMouseDown={(e) => {
        byMouse.current = true
        props.onMouseDown?.(e)
      }}
      onMouseUp={(e) => {
        // A click or a double-click picks the part under it.
        byMouse.current = false
        const at = e.currentTarget.selectionStart ?? 0
        go(at < 3 ? 0 : at < 6 ? 1 : 2)
        redraw()
        props.onMouseUp?.(e)
      }}
      onFocus={(e) => {
        if (!byMouse.current) go(0)
        setFocused(true)
        props.onFocus?.(e)
      }}
      onKeyDown={(e) => {
        props.onKeyDown?.(e)
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
        const key = e.key
        if (/^\d$/.test(key)) digit(key)
        else if (key === "Backspace" || key === "Delete") erase()
        else if (key === "ArrowLeft") go(s.active - 1)
        else if (key === "ArrowRight") go(s.active + 1)
        else if (key === "ArrowUp") nudge(1)
        else if (key === "ArrowDown") nudge(-1)
        else if (key === "/" || key === "-" || key === "." || key === " ") {
          if (s.parts[s.active]) go(s.active + 1)
        } else if (key === "Enter") {
          s.parts = wholeYear(s.parts)
          if (partsEmpty(s.parts)) {
            if (value) onValueChange(undefined)
            onEnter?.()
          } else if (take(s.parts)) onEnter?.()
        } else if (key === "Escape") {
          // Escape first undoes what was typed; with nothing to undo it is left to the popup.
          if (sameDate(dateOfParts(s.parts), value) && (value || partsEmpty(s.parts))) return
          e.stopPropagation()
          revert()
        } else if (key.length !== 1) return // Tab, Home, function keys: the browser's own.
        e.preventDefault()
        redraw()
      }}
      onChange={(e) => {
        // Keys and typed text are handled before they land. What reaches here was written by the browser
        // itself (autofill): a whole date is taken, anything else is dropped at the next draw.
        paste(e.target.value)
        redraw()
      }}
      onPaste={(e) => {
        e.preventDefault()
        paste(e.clipboardData.getData("text"))
        redraw()
        props.onPaste?.(e)
      }}
      onBlur={(e) => {
        byMouse.current = false
        s.parts = wholeYear(s.parts)
        if (partsEmpty(s.parts)) {
          if (value) onValueChange(undefined)
        } else if (!take(s.parts)) revert()
        s.fresh = true
        setFocused(false)
        props.onBlur?.(e)
      }}
      className={cn(
        "placeholder:text-muted-foreground aria-invalid:text-destructive data-empty:text-muted-foreground w-full min-w-0 bg-transparent tabular-nums outline-none",
        className,
      )}
    />
  )
}

export type DatePickerProps = {
  value?: Date
  onChange?: (date: Date | undefined) => void
  placeholder?: string
  /** Shown before the date, as "Label: 11/06/2026". Also names the button for screen readers. */
  label?: string
  /** Earliest and latest days that can be picked. */
  min?: Date
  max?: Date
  size?: "default" | "lg"
  disabled?: boolean
  className?: string
}

function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  label,
  min,
  max,
  size = "default",
  disabled,
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [month, setMonth] = React.useState<Date>(value ?? new Date())
  const typeRef = React.useRef<HTMLInputElement>(null)
  return (
    <Popover
      open={open}
      onOpenChange={(next: boolean) => {
        setOpen(next)
        if (next) setMonth(value ?? new Date())
      }}
    >
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size={size}
            disabled={disabled}
            data-slot="date-picker-trigger"
            className={cn("w-56 justify-start font-normal", className)}
          />
        }
      >
        <CalendarIcon />
        <span>
          {label ? <span className="text-muted-foreground">{label}: </span> : null}
          <span className={cn("tabular-nums", !value && "text-muted-foreground")}>
            {value ? formatDate(value) : placeholder}
          </span>
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-auto gap-0 p-0" align="start" initialFocus={typeRef}>
        {/* Type the date, or pick it below. */}
        <div className="border-b p-2">
          <label className="border-input focus-within:border-foreground/40 flex h-8 items-center gap-2 rounded-lg border px-2.5 text-sm">
            <span className="text-muted-foreground text-xs">{label ?? "Date"}</span>
            <DateInput
              inputRef={typeRef}
              aria-label={label ?? "Date"}
              value={value}
              min={min}
              max={max}
              onValueChange={(d) => {
                onChange?.(d)
                if (d) setMonth(d)
              }}
              onEnter={() => setOpen(false)}
            />
          </label>
        </div>
        <Calendar
          mode="single"
          selected={value}
          captionLayout="dropdown"
          month={month}
          onMonthChange={setMonth}
          disabled={[...(min ? [{ before: min }] : []), ...(max ? [{ after: max }] : [])]}
          onSelect={(date) => {
            onChange?.(date)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

export { DateInput, DatePicker, formatDate, parseDate, sameDate }
