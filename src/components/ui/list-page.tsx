"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { DataList, ListColumnsMenu, sortRows, useListColumns, type DataListProps, type ListSort } from "@/components/ui/data-list"
import { DEFAULT_PAGE_SIZES, ListPagination } from "@/components/ui/list-pagination"
import {
  Toolbar,
  ToolbarExport,
  ToolbarFilter,
  ToolbarFilterDialog,
  ToolbarLabel,
  ToolbarSearch,
} from "@/components/ui/toolbar"

/*
 * ListPage: a whole list page as one component (users, applications, anything
 * that is a list of things you open). An app plugs its rows in and gets every
 * rule of the page from here, the same on every page and in every app:
 *
 *   - filters are multi-select, always: anything a person could want more than
 *     one of, they can pick more than one of
 *   - the bar, always in this order: Search, the filters, Filters (when there
 *     are more than fit), Export, Columns, then the page's actions with the main
 *     one last; icons only on a phone, and every part's icon is its own: two
 *     parts of one bar never share an icon, whatever kind of filter they are
 *   - Columns is always there (a standard of every list): the person picks which
 *     columns show and drags them into their order. Pass `columns` and
 *     `onColumnsChange` to keep the choice on their profile; without them it
 *     lasts until the page is left
 *   - the list: column titles that sort (up, down, then back to the list's own
 *     order), rows that open, bulk select, cards on a phone
 *   - the footer: page size, "Showing x-y of total", Previous, a page number
 *     you can type, Next
 *
 * Two ways to feed it:
 *   - hand it every row (`rows`): the page sorts and pages them itself
 *   - hand it one page of rows with `total`, and `page`, `sort` and their
 *     change handlers: for a list the server sorts and pages
 *
 * The app owns the data and nothing else: the rows, what a cell shows, what
 * the filters are, and what happens on a click. It never styles, sizes, orders
 * or wires any of the above.
 */

type ListPageAction = {
  label: string
  /** An icon element, shown before the label and alone on a phone. */
  icon?: React.ReactNode
  onClick: () => void
  /** The page's main action (one per page, drawn filled). Others are outlined. */
  primary?: boolean
  disabled?: boolean
}

type ListPageFilter = {
  key: string
  /** Shown before the value, as "Status: Active". */
  label: string
  /** Unique on the bar. */
  icon: React.ReactNode
  options: Array<{ value: string; label: string; color?: string }>
  /** The picked values. Empty means every value. */
  values: string[]
  onValuesChange: (values: string[]) => void
  /** Shown when nothing is picked. Default "All". */
  placeholder?: string
  className?: string
}

type ListPageProps<T> = {
  /** Search field. Any input props; leave out to hide it. */
  search?: React.ComponentProps<typeof ToolbarSearch>
  /**
   * Filters shown on the bar, each a dropdown ("Status: Active"). Keep it to the few people use most.
   * Every filter is multi-select: a person can pick any number of values, and none picked means all.
   * Each needs its own `icon`: on a phone the bar shows icons only, so two filters with the same icon
   * cannot be told apart. No two parts of the bar may share an icon.
   */
  filters?: ListPageFilter[]
  /** Every other filter, behind one Filters button. */
  filterDialog?: React.ComponentProps<typeof ToolbarFilterDialog>
  /** Export: formats, download and email. */
  exportMenu?: React.ComponentProps<typeof ToolbarExport>
  /** Buttons at the end of the bar, for example "Add user". */
  actions?: ListPageAction[]

  /** The rows: all of them, or one page of them when `total` is given. */
  rows: T[]
  /** Everything else the list takes: columns, row click, select, row menu, what dims a row... */
  list: Omit<DataListProps<T>, "rows" | "sort" | "onSortChange" | "footer" | "scrollKey">

  /** Set these when the server pages and sorts. Leave them out and the page does it over `rows`. */
  total?: number
  page?: number
  onPageChange?: (page: number) => void
  sort?: ListSort
  onSortChange?: (sort: ListSort) => void

  /** Rows per page: a preference the app saves to the person's profile and passes back in. */
  pageSize?: number
  onPageSizeChange?: (size: number) => void
  pageSizes?: number[]

  /**
   * The person's own columns: the shown ids in their order, or null for the list's own. A preference
   * the app saves to the person's profile and passes back in, like the rows per page.
   */
  columns?: string[] | null
  onColumnsChange?: (columns: string[] | null) => void

  /** Shown above the bar, for example an error. */
  notice?: React.ReactNode
  /** Shown in place of the list, for example a loader on first load. */
  placeholder?: React.ReactNode
  className?: string
}

function ListPage<T>({
  search,
  filters,
  filterDialog,
  exportMenu,
  actions,
  rows,
  list,
  total,
  page,
  onPageChange,
  sort,
  onSortChange,
  pageSize,
  onPageSizeChange,
  pageSizes = DEFAULT_PAGE_SIZES,
  columns,
  onColumnsChange,
  notice,
  placeholder,
  className,
}: ListPageProps<T>) {
  // Every icon on the bar is unique. Checked while developing, so a page that repeats one is caught at once.
  if (process.env.NODE_ENV !== "production") {
    const seen = new Map<unknown, string>()
    const check = (icon: React.ReactNode, name: string) => {
      const type = React.isValidElement(icon) ? icon.type : null
      if (!type) return
      const other = seen.get(type)
      if (other) console.error(`ListPage: "${name}" and "${other}" use the same icon. Every part of the bar needs its own icon.`)
      else seen.set(type, name)
    }
    for (const filter of filters ?? []) check(filter.icon, filter.label ?? filter.key)
    for (const action of actions ?? []) check(action.icon, action.label)
  }

  const served = total != null // the server pages and sorts
  const [ownPage, setOwnPage] = React.useState(1)
  const [ownSort, setOwnSort] = React.useState<ListSort>(null)
  const [ownSize, setOwnSize] = React.useState(pageSizes[0] ?? 50)

  // Which columns show, and in what order: the person's choice, on every list.
  const [ownColumns, setOwnColumns] = React.useState<string[] | null>(null)
  const setColumns = React.useCallback(
    (next: string[] | null) => (onColumnsChange ? onColumnsChange(next) : setOwnColumns(next)),
    [onColumnsChange],
  )
  const cols = useListColumns(list.columns, onColumnsChange ? columns : ownColumns, setColumns)

  const size = pageSize ?? ownSize
  const activeSort = sort !== undefined ? sort : ownSort
  const count = served ? total : rows.length
  const pageCount = Math.max(1, Math.ceil(count / size))
  const current = Math.min(Math.max(1, page ?? ownPage), pageCount)

  const shown = React.useMemo(() => {
    if (served) return rows
    const sorted = sortRows(rows, list.columns, activeSort)
    return sorted.slice((current - 1) * size, current * size)
  }, [served, rows, list.columns, activeSort, current, size])

  // A search or filter changes how many rows there are: start again from the first page.
  const rowCount = rows.length
  React.useEffect(() => {
    if (!served) setOwnPage(1)
  }, [served, rowCount])

  const setPage = (next: number) => (onPageChange ? onPageChange(next) : setOwnPage(next))
  const setSort = (next: ListSort) => {
    if (onSortChange) onSortChange(next)
    else setOwnSort(next)
    setPage(1)
  }

  return (
    <div data-slot="list-page" className={cn("flex h-full min-h-0 min-w-0 flex-col gap-3", className)}>
      {notice}
      <Toolbar labels="icons-on-phones">
        {search ? <ToolbarSearch {...search} /> : null}
        {filters?.map(({ key, placeholder, ...filter }) => (
          <ToolbarFilter key={key} multiple placeholder={placeholder ?? "All"} {...filter} />
        ))}
        {filterDialog ? <ToolbarFilterDialog {...filterDialog} /> : null}
        {exportMenu ? <ToolbarExport {...exportMenu} /> : null}
        <ListColumnsMenu {...cols.menu} />
        {actions?.map((action) => (
          <Button
            key={action.label}
            type="button"
            size="lg"
            variant={action.primary ? "default" : "outline"}
            className={cn("shrink-0 gap-2", !action.primary && "font-normal")}
            aria-label={action.label}
            disabled={action.disabled}
            onClick={action.onClick}
          >
            {action.icon}
            {action.icon ? <ToolbarLabel>{action.label}</ToolbarLabel> : action.label}
          </Button>
        ))}
      </Toolbar>
      <div className="min-h-0 flex-1">
        {placeholder ?? (
          <DataList<T>
            {...list}
            columns={cols.columns}
            rows={shown}
            sizeFrom={total == null ? rows : undefined}
            sort={activeSort}
            onSortChange={setSort}
            scrollKey={`${current}:${activeSort?.column ?? ""}:${activeSort?.dir ?? ""}`}
            footer={
              <ListPagination
                page={current}
                pageSize={size}
                total={count}
                pageSizes={pageSizes}
                onPageChange={setPage}
                onPageSizeChange={(next) => (onPageSizeChange ? onPageSizeChange(next) : setOwnSize(next))}
              />
            }
          />
        )}
      </div>
    </div>
  )
}

export { ListPage }
export type { ListPageProps, ListPageAction, ListPageFilter }
