"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { DayPicker, getDefaultClassNames, type DayButton, type DropdownProps, type Locale } from "react-day-picker"

import { Button, buttonVariants } from "@/components/ui/button"
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

function CalendarRoot({
  className,
  rootRef,
  ...props
}: React.ComponentProps<"div"> & { rootRef?: React.Ref<HTMLDivElement> }) {
  return <div data-slot="calendar" ref={rootRef} className={cn(className)} {...props} />
}

function CalendarChevron({
  className,
  orientation,
  ...props
}: React.ComponentProps<"svg"> & {
  orientation?: "up" | "down" | "left" | "right"
  size?: number
  disabled?: boolean
}) {
  const Icon = orientation === "left" ? ChevronLeftIcon : orientation === "right" ? ChevronRightIcon : ChevronDownIcon
  const { size: _size, disabled: _disabled, ...rest } = props as typeof props & { size?: number; disabled?: boolean }
  return <Icon className={cn("size-4", className)} {...rest} />
}

/* The month and the year in the caption are buttons. Each opens a list (the
   months, or every year in range) that opens at the current one, so going
   back decades is two clicks. Nothing else moves: the button is as wide as
   its longest choice, the page keeps its scroll, and the list scrolls only
   itself. */
function CalendarDropdown({ options = [], value, onChange, disabled, "aria-label": ariaLabel }: DropdownProps) {
  const listRef = React.useRef<HTMLDivElement>(null)
  return (
    <DropdownMenu
      modal={false}
      onOpenChange={(open: boolean) => {
        if (!open) return
        requestAnimationFrame(() => {
          const list = listRef.current
          const item = list?.querySelector<HTMLElement>("[data-checked]")
          if (!list || !item) return
          const at = item.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop
          list.scrollTop = at - (list.clientHeight - item.offsetHeight) / 2
        })
      }}
    >
      <DropdownMenuTrigger
        disabled={disabled}
        aria-label={ariaLabel}
        data-slot="calendar-dropdown"
        className="hover:bg-muted data-popup-open:bg-muted flex h-7 cursor-pointer items-center justify-center rounded-(--cell-radius) px-1.5 text-sm font-medium outline-none select-none sf-focus"
      >
        {/* Every choice sits in one grid cell, so the button keeps one width. */}
        <span className="grid justify-items-center text-center">
          {options.map((o) => (
            <span
              key={o.value}
              aria-hidden={String(o.value) === String(value) ? undefined : true}
              className={cn("col-start-1 row-start-1", String(o.value) !== String(value) && "invisible")}
            >
              {o.label}
            </span>
          ))}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent ref={listRef} align="start" className="max-h-72">
        <DropdownMenuRadioGroup
          value={String(value)}
          onValueChange={(v: unknown) =>
            onChange?.({ target: { value: String(v) } } as unknown as React.ChangeEvent<HTMLSelectElement>)
          }
        >
          {options.map((o) => (
            <DropdownMenuRadioItem
              key={o.value}
              value={String(o.value)}
              disabled={o.disabled}
              closeOnClick
              className="tabular-nums"
            >
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function CalendarWeekNumber({ children, ...props }: React.ComponentProps<"td"> & { week?: unknown }) {
  const { week: _week, ...rest } = props as typeof props & { week?: unknown }
  return (
    <td {...rest}>
      <div className="flex size-(--cell-size) items-center justify-center text-center">{children}</div>
    </td>
  )
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "dropdown",
  buttonVariant = "ghost",
  locale,
  formatters,
  components,
  startMonth,
  endMonth,
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"]
}) {
  const defaultClassNames = getDefaultClassNames()
  // The year list reaches 100 years back and 10 ahead unless a range is given.
  const thisYear = new Date().getFullYear()
  const firstMonth = startMonth ?? new Date(thisYear - 100, 0, 1)
  const lastMonth = endMonth ?? new Date(thisYear + 10, 11, 1)

  // Parts must keep the same identity between renders. Defined inline, every
  // hover or focus rebuilt each day button, so the first click was lost.
  const parts = React.useMemo(
    () => ({
      Root: CalendarRoot,
      Chevron: CalendarChevron,
      DayButton: (props: React.ComponentProps<typeof DayButton>) => <CalendarDayButton locale={locale} {...props} />,
      WeekNumber: CalendarWeekNumber,
      Dropdown: CalendarDropdown,
      ...components,
    }),
    [locale, components],
  )

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)] group/calendar bg-background in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
        String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
        String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
        className,
      )}
      captionLayout={captionLayout}
      startMonth={firstMonth}
      endMonth={lastMonth}
      locale={locale}
      formatters={{
        formatMonthDropdown: (date) => date.toLocaleString(locale?.code, { month: "long" }),
        ...formatters,
      }}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn("relative flex flex-col gap-4 md:flex-row", defaultClassNames.months),
        month: cn("flex w-full flex-col gap-4", defaultClassNames.month),
        // The arrow bar lies over the captions; only its buttons take clicks, so the month and year stay clickable.
        nav: cn(
          "pointer-events-none absolute inset-x-0 top-0 z-10 flex w-full items-center justify-between gap-1 [&>button]:pointer-events-auto",
          defaultClassNames.nav,
        ),
        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
          defaultClassNames.button_previous,
        ),
        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
          defaultClassNames.button_next,
        ),
        month_caption: cn(
          "flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)",
          defaultClassNames.month_caption,
        ),
        dropdowns: cn(
          "flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium",
          defaultClassNames.dropdowns,
        ),
        dropdown_root: cn(
          "has- border-input has- border relative rounded-(--cell-radius) sf-focus-within",
          defaultClassNames.dropdown_root,
        ),
        dropdown: cn("absolute inset-0 bg-popover opacity-0", defaultClassNames.dropdown),
        caption_label: cn(
          "font-medium select-none",
          captionLayout === "label"
            ? "text-sm"
            : "h-6 pr-1 pl-1.5 flex items-center gap-1 rounded-(--cell-radius) text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
          defaultClassNames.caption_label,
        ),
        month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal text-muted-foreground select-none",
          defaultClassNames.weekday,
        ),
        week: cn("mt-2 flex w-full", defaultClassNames.week),
        week_number_header: cn("w-(--cell-size) select-none", defaultClassNames.week_number_header),
        week_number: cn("text-[0.8rem] text-muted-foreground select-none", defaultClassNames.week_number),
        day: cn(
          "group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)",
          props.showWeekNumber
            ? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)"
            : "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
          defaultClassNames.day,
        ),
        range_start: cn(
          "relative isolate z-0 rounded-l-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-muted",
          defaultClassNames.range_start,
        ),
        range_middle: cn("rounded-none", defaultClassNames.range_middle),
        range_end: cn(
          "relative isolate z-0 rounded-r-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-muted",
          defaultClassNames.range_end,
        ),
        // Today is marked with a dot under its number (see CalendarDayButton), never with a fill: a filled
        // today read as a third picked date beside a range's start and end (owner, 12/03/2026).
        today: cn("text-foreground", defaultClassNames.today),
        outside: cn("text-muted-foreground aria-selected:text-muted-foreground", defaultClassNames.outside),
        disabled: cn("text-muted-foreground opacity-50", defaultClassNames.disabled),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={parts}
      {...props}
    />
  )
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  ...props
}: React.ComponentProps<typeof DayButton> & { locale?: Partial<Locale> }) {
  const defaultClassNames = getDefaultClassNames()

  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  return (
    <Button
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={
        modifiers.selected && !modifiers.range_start && !modifiers.range_end && !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      data-today={modifiers.today && !modifiers.outside ? true : undefined}
      className={cn(
        "relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal focus-visible:border-transparent focus-visible:ring-0 focus-visible:not-data-[range-start=true]:not-data-[range-end=true]:not-data-[selected-single=true]:bg-muted data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:rounded-r-(--cell-radius) data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-muted data-[range-middle=true]:text-foreground data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:rounded-l-(--cell-radius) data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70 data-[today=true]:font-semibold data-[today=true]:after:absolute data-[today=true]:after:bottom-1 data-[today=true]:after:left-1/2 data-[today=true]:after:size-1 data-[today=true]:after:-translate-x-1/2 data-[today=true]:after:rounded-full data-[today=true]:after:bg-primary data-[today=true]:data-[range-start=true]:after:bg-primary-foreground data-[today=true]:data-[range-end=true]:after:bg-primary-foreground data-[today=true]:data-[selected-single=true]:after:bg-primary-foreground",
        defaultClassNames.day,
        className,
      )}
      {...props}
    />
  )
}

export { Calendar, CalendarDayButton }
