# @nateadmin/ui

Shared React UI library for every app. shadcn/ui (base-nova style, Base UI primitives), Tailwind CSS v4, light and dark mode. Private package on GitHub Packages.

## Use it in an app

1. Add an `.npmrc` to the app root:
   ```
   @nateadmin:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
   ```
   `GITHUB_TOKEN` is a personal access token with `read:packages`.
2. `npm i @nateadmin/ui`
3. In the app's global CSS:
   ```css
   @import "tailwindcss";
   @import "@nateadmin/ui/styles.css";
   ```
4. Import components: `import { Toolbar, ToolbarSearch } from "@nateadmin/ui"`.

Each app sets its brand color by overriding `--primary`, `--primary-foreground`, `--ring`, and `--sidebar-primary` after the import, in both `:root` and `.dark`.

## Adopt it in an app that has its own theme

An app that already has a shadcn theme (same token names: `--primary`, `--border`, and so on) can take components one at a time and keep its own colors:

```css
@import "tailwindcss";
@import "@nateadmin/ui/components.css";
@source "../node_modules/@nateadmin/ui/dist/index.js";
```

Do not import `styles.css` there; it would replace the app's colors. `components.css` holds only what components need beyond Tailwind classes. The bundle is marked `"use client"`, so server pages can render components; call helpers such as `cn` only from client code.

## Catalog

https://ui.wefoundd.com lists every component, built with the library itself. The header has Desktop, Tablet, and Mobile preview sizes and a light/dark switch. The URL keeps the current component, size, and theme, so links can be shared.

## Pages are components

A page type an app builds more than once (the reports page) is one component here, `Report`. It owns everything a person sees and does: the bar and its order, the grid, sorting, column widths, dragging, scrolling, the footer. An app passes data and handlers.

- Filters are multi-select. Anything a person could want more than one of, they can pick more than one of; nothing picked means all. A single-choice filter is the exception and needs a reason (the choices exclude each other, like a sort order).
- Every icon on a bar is unique. A bar shows icons only on a phone, so two parts with the same icon cannot be told apart. This holds for every kind of part: filters, actions, menus. `ListPage` requires an icon on each filter and reports a repeat while developing.
- Every report can freeze columns and rows. Right-click (or long-press) a column title or a cell: a frozen column stays at the left, a frozen row stays under the titles, and the same menu unfreezes. `Report` does this on its own; an app passes `frozen` and `onFrozenChange` only to save the choice.
- Every report can change a column's width. Drag the right edge of a column title, as in a spreadsheet; double-click the edge to give the width back. The widths are for viewing only and are not kept.
- One space everywhere on a page: 12px between the bar, the figures, the charts, the grids and the footer. The app gives the page the same 12px above the bar.
- Everything a person chooses is on the bar: the tabs first, then the report, its period (`period`, a dropdown of checkboxes in groups), its other choices (`controls`), then Export. Nothing is picked from inside the page.
- Nothing on the bar moves after a choice. A dropdown is as wide as its widest choice from the start (up to its limit), and a part of the bar never appears or disappears while data loads: it is disabled instead.
- A catalog page holds placeholder data and handlers only. If a catalog page needs state or markup to make something look or behave right, that belongs in the component.
- An app never assembles a page from the smaller parts, and never re-creates a behavior. If an app needs something the component does not do, add it to the component.

## Change a component

1. Edit it under `src/components/ui/`. Add or update its examples in `src/catalog/entries.tsx`.
2. `npm run dev` and check it in light and dark, and at desktop, tablet, and mobile widths.
3. `npm run changeset` and write one line: which component changed and why.
4. Commit and push to `main`. The Release workflow opens a "Release @nateadmin/ui" pull request that bumps the version and updates `CHANGELOG.md`. Merge it and the new version publishes.

## Add a shadcn component

The library is the only place shadcn lives. Apps never run `shadcn init` or `shadcn add`. Add official components here in the base-nova style.

## Components

| Component | Notes |
| --- | --- |
| Toolbar | The bar on top of a list, table, or board. Parts below. Include only the parts a page needs. Wraps on narrow screens. |
| StatStrip | Headline numbers above a list. Starts as one thin row with each title and value side by side; the row or its tiny arrow opens it into tiles. Every number sits in its own tinted box, closed or open. The bar measures its widest number and puts as many on a row as fit at that width (four small counts share one row), in even columns with balanced rows, and each box clips its own text so none run into each other. A number with `onClick` opens the rows behind it, in the row and in the tiles. |
| MultiSelect | Searchable checkbox dropdown for long lists (people, statuses). |
| DatePicker | Calendar in a popover, shows mm/dd/yyyy, optional label and min/max. The date can be typed (DateInput, also exported). |
| DateRangePicker | One field for a start and end date. The page hears the range only when the popup closes (Done, Enter, a click outside) with a whole range that changed, when a preset is picked, or on Clear; nothing reaches the page while dates are being typed or clicked. Opens two months side by side (one on phones), like an airline site: first click sets the start, second the end, hover previews the range. Optional `presets` add a Period dropdown at the top; its menu hangs from the popup's top row and is exactly as wide as the popup, never wider than the calendar behind it. Start and End can be typed (mm/dd/yyyy; slashes fill in). |
| Button | Variants: default, outline, secondary, ghost, destructive, link |
| Focus (every control) | One focus style, the class `sf-focus` from components.css: a soft glow in the text color, no border change and no thick ring. Every library control carries it; put it on any control an app builds itself (never a Tailwind `focus-visible:ring-*` or outline). `sf-focus-within` lights a wrapper when a field inside it has focus. |
| Input | Text input |
| Table | Table primitives: header, body, row, head, cell, footer, caption |
| ListTextarea | Notes field in a row, as on the Sales Deals table: 64px tall, full column width, no scroll bar inside the box, drag the corner to make it taller, saved when you leave it, locked while `saving`, 4,000 characters max. Column needs `interactive: true`. Use `notesColumn` instead of building the column by hand. |
| notesColumn() | The notes column of a list: a ListTextarea in every row, 200px wide by default whatever the notes say (the person can drag it wider), no scroll bar inside the box. Give it `value(row)` (null for a row with no box), `onValueChange(row, text)`, and optionally `saving(row)`, `label(row)`, `fieldClassName(row)`. A column can also take `size` (px) directly: a set width for a column whose cell is a field, not text. |
| ListPagination | Footer under a list, always one row (on phones the labels shorten to "50", "1-50 of 878" and arrow buttons): rows-per-page dropdown (50 to 2,000), "Showing x-y of total", Previous / Next and a page field you can type into. Controlled: the app saves page size to the user's profile (never the browser) and passes it back. |
| ColumnsMenu | The one column manager of every list and every report: an icon-only 36px Columns button on the Toolbar; tick to show or hide, drag to reorder, Show all, Reset. Lists feed it from `useListColumns`; `Report` draws it from its `columnsMenu` prop, which can also carry sections and settings. Never build a second column picker. |
| useListColumns, ListColumnsMenu | Columns the person chooses, on every list (`ListColumnsMenu` is `ColumnsMenu` under its list name). `useListColumns(columns, saved, onSave)` takes the list's full columns and the saved choice (shown column ids in order, or null for the list's own) and returns `columns` to hand to DataList and `menu` to spread into `ListColumnsMenu`, the icon-only Columns button that goes on the list's Toolbar before its actions: tick to show or hide, drag to reorder, Reset. The first column always shows first. A column with no text title needs `label` to be offered; one without it (a buttons column) keeps its place. `pinned` names more columns that always show. Save the value per person and per list. |
| DataList | The list itself, built from columns. A column can carry a small dropdown beside its title (`headerMenu`: label, value, options, onValueChange) for a choice that changes what it shows, such as Days, Weeks or Months; the title still sorts and the page saves the choice. Column widths are fixed: each is settled from every row the list can show (`sizeFrom`, all pages) and its title, capped at the column's maxWidth, so a page turn or a sort never moves a column; give every column a `text()` for that. Numbers, dates and badges (`width: "auto"`) take their widest value. A text column (`"fit"`, `"grow"`) follows the two-thirds rule: it is as wide as two thirds of its values need, plus 30% so nothing is cut for a few letters; the few longer outliers are cut with "…" and show whole on hover, and when more than a third of the values are long the column goes out to its maxWidth. Empty cells are not counted. Every column can also be resized by the person, like a spreadsheet: drag a column's right edge in the title row, double-click the edge to give the column back to the list. A dragged column is exactly that wide and cuts longer text with "…". Right-click the title row and choose "Reset column widths" to clear every dragged width at once and make the list responsive again. The first drag turns the list into a sheet, and it behaves like a spreadsheet: dragging a column's edge changes that column's width, the columns to its right move along with it, and nothing to its left ever moves. Nothing moves by a pixel when the first drag begins, not the text and not the lines. Every column is its own width, the last one too: the last column is not stuck to the window's right edge, its line sits right after it and can be dragged like any other, and the room left over is empty space after it. A sheet has no wide gaps: the free room the gaps were sharing is handed to one of the two columns beside each gap, whichever can take it without its content moving (a text column on the left, else a number column on the right), and the space between columns becomes a plain 24px (kept beside the widths under the key `gap--list`). Only where numbers are followed by text does the left column keep that room as empty space on its right (key `pad--<column id>`), and dragging it narrower uses that space up first. So an edge can always be dragged across all the empty room beside it, down to a 24px column. In a sheet a column's content stops at its own lines: what does not fit runs to 2px short of the line, the same for the title and every row, and is cut there with "…" for text; nothing crosses a line or draws over a neighbour, and no other column changes when one is dragged. Before a list is dragged, a column narrower than its text or title still runs over the gap beside it, stopping 4px short of the next column's content, with one cut line for the title and every row. Each column's line always shows in the title row, the last column's too: a light line nearly the height of the row, as thin as the lines between rows, darker under the pointer. It is drawn at the column's edge, where it will stay once the list is dragged: just before the next column after a text column, just after the numbers when numbers follow numbers. Double-click a line to give that column back to the list; right-click the title row and choose "Reset column widths" to clear every dragged width and make the list share its free room again. A list saved under an earlier version converts on its next drag. A title that does not fit is cut with "…" and keeps its sort arrows whole. Pass `columnWidths` (px by column id) and `onColumnWidthsChange` and save the value per person and per list; without them the list still resizes but forgets on reload. A column with `overflow: "visible"` lets a control larger than the column (the splash checkbox) draw over its neighbours instead of being cut. No column takes the free room: the gaps between columns share it evenly, on every list. Sizes each column to its content with equal 24px gaps and scrolls rows in their own window with pinned titles, so the footer stays in view. Nothing is ever cut for want of room: a column is never narrower than its widest rendered cell (a pill is wider than its text), and when the columns outgrow the window the list scrolls sideways instead of squeezing them or turning rows into cards; the scrollbars are drawn over the window and take no room, so nothing shifts when one appears: the sideways bar on every list, the vertical bar only on a report (`scrollbars="both"`); only a text column past its own maxWidth is cut with "...". Text never wraps. Optional: sub-rows (`children`: rows under a row in the same columns, a click on a row that has sub-rows opens or closes them, on every list, and the toolbar's `ToolbarFoldAll` opens or closes all; a click on the row's name link or a control does not fold it; `foldOnRowClick={false}` for the rare list where such a row must do `onRowClick` instead), sum rows on a muted band (`rowBand`, for a report's subtotals and totals), the row the person just came back from in the hover shade (`rowVisited`; rows carry `data-row-id` so the page can scroll it into view), bulk select (Shift range; once a page is all selected and more rows lie beyond it, a line offers "Select all N" across every page, from `sizeFrom` or, for a list paged on the server, from `allCount` and `onSelectAll`), sortable titles, three-dot menu or chevron per row (a row whose `rowMenu` returns nothing shows no button), expandable rows, dimmed rows, right-click bulk menu (it opens on a row, or anywhere in the list once rows are picked; never on the titles or empty room with nothing picked), three row heights, CAPS or hidden titles, cards layout. Cell parts: ListTitle, ListBadge, ListNumber, ListDate, ListMono, ListMuted, ListNone. sortRows() sorts by a column. |
| CustomizeMenu | One dropdown to choose which parts or columns show and in what order: tick to show or hide, drag (or Alt and the up or down arrow) to reorder, search long lists, Show all, Reset. The list sits on the left and extra settings on the right, so the menu stays short; on a phone they stack. Extra settings go inside as CustomizeOption (a row of choices) and CustomizeSwitch (on/off). The value is the ordered list of shown keys; save it to the user's profile. |
| EmailInput | Field for several email addresses: Enter, comma, semicolon, space, leaving the field or pasting a list turns them into chips; Backspace removes the last; invalid addresses show in red. `isEmail()` checks one address. |
| SplashCheckbox | Round checkbox that splashes in the accent color when ticked; boxes that load checked show filled without the splash. Clicks don't reach the row underneath. Styles are in styles.css (`.sf-cte`). From Uiverse.io by Shoh2008, MIT. The simpler round checkbox is `ListCheckbox` (on, off, some selected). |
| DropdownMenu | Items, checkbox items, radio items, submenus |
| ContextMenu | Right-click menu: items, labels, separators, submenus |
| Dialog | Modal with header, footer, and close button |
| UploadDialog | The one way files get into an app: a modal with a drop zone (drop anywhere on it, or browse), several files at a time, each with its size, a progress bar, Uploaded or the error with Retry and Remove, Cancel while anything is going up, and a count in the footer. `accept` and `maxBytes` refuse the wrong files before they queue; three go up at a time. The app passes `upload(file, { onProgress, signal })`, usually `uploadWithProgress(url, formData, handlers)`, the XMLHttpRequest helper that reports progress and cancels. Open it from a `size="lg"` button so it matches Export on a toolbar. |
| Calendar, Popover | Building blocks for the date picker. The month and year in the caption open lists (100 years back, 10 ahead by default). |
| Toggle, ToggleGroup | Single toggle or a segmented group |

Toolbar parts:

| Part | Does |
| --- | --- |
| `ToolbarViews` | Switch between views (Board, List). Up to 3 show as a segmented switch, 4 or more as a dropdown. Optional counts. |
| `ToolbarTabs` | Status tabs that filter the list (Active 128, Monitor 41). Stay tabs at any number; when the row of tabs is wider than the whole bar (a small screen) they turn into a dropdown with the same choices. They fill the free space on the row (`stretch={false}` keeps them at their own width). |
| `ToolbarSearch` | Search box that fills the free space. Always the first part on the left when a bar has one. With `matches`, the matches drop down right under the box in titled sections, each row with a name, a detail, a note and one action. |
| `ToolbarFilter` | One filter. Use `multiple` unless the choices exclude each other. Over 10 options it becomes a searchable dropdown. The button keeps one width whatever is picked. |
| `ToolbarFilterDialog` | "Filters" button with a count, opening every filter group in a dialog. Groups up to 8 options show as pills, longer ones as a searchable dropdown (`pillLimit`). Multi-select pills all start selected (everything shows); unselect to hide, the last can't be turned off, Select all puts them back. `required` groups get a red star. Pass `columns`, `conditions` and `onConditionsChange` for a Column filters section (column, condition, value; text, number and date columns); apply them with `matchesCondition`. |
| `ToolbarDateRange` | One compact field: "Custom range" (or the date column's name, such as "Funding Date") until set, then the range; one fixed width so nothing moves. Opens a DateRangePicker: Start and End (typed or picked) and a Presets menu with one row per group (Days, Weeks, Months, Quarters, Years). `dataRange` fills the fields in gray with the first and last date in the rows shown. `fields` and `field` name the date column being filtered. With more than one column, choosing among them is its own filter on the bar ("Date: Submitted"), beside the calendar and never inside it: pass `onFieldsChange` with an array in `field` for a multi-select (the range matches any picked date; none picked means any), or `onFieldChange` for a single choice. "Today" follows `timeZone`, America/New_York by default. Weeks start Sunday. |
| `ToolbarSavedViews` | Named views of a list (filters, search, sort) for interactive browsing. Pick a view, see a dot when filters changed, "Update" the active view, "Save current view as..." with a name, delete views. The app stores views on the user's profile. Not the same as saving a report on a reports page. |
| `ToolbarExport` | Export button that opens a dropdown to pick the format (CSV or PDF by default; pass `formats` to change). |
| `ExportMenu` | The same export menu as a component of its own, for a dialog or a panel outside a bar: CSV, Excel, PDF or Email, the one way anything is exported or printed. |
| `ToolbarFoldAll` | Expand all / Collapse all for a list with sub-rows: the one place sub-rows fold. Always an icon-only 36px square; the words are the hover tip and the screen reader name. |
| `ToolbarField` | The place for an app's own picker on a bar (a combobox the library does not have). It takes the bar's width rules with nothing passed: a 10rem starting width, a share of the free room, the small width when the bar is tight. Never size a picker on a page. |
| `ToolbarCount` | Result count text ("6,113 rows"). |
| `ToolbarActions` | Buttons pinned to the right edge. |
| `ToolbarActiveFilters` | Applied filters as removable chips under the bar, with Clear all. Hidden when nothing is applied. |

All dropdown triggers on the toolbar follow one width rule: picking a value never changes the field's width, so nothing on the bar moves. Every text a field can show (nothing picked, each option, "N selected") is laid out in the same spot and only the one in use is visible, so the field is always as wide as its widest text. One text is capped at 11rem and cut with "..." past that.

Date fields (`DateInput`, `DatePicker`, `DateRangePicker`, `ToolbarDateRange`) are typed in three parts, month / day / year. Typing fills the highlighted part and moves on by itself; click or double-click a part to retype only that part. A range moves from Start to End only when the year of the start is finished. Typing and calendar clicks work on the same range and can be mixed freely. Only the calendar day of a date counts; a time of day is ignored. On the calendar only a range's start and end are filled; today carries a dot under its number, and with two months open each month shows only its own days. A period picked from Presets shows as "Date range: 30 days" (or with the date column's name when the range has `fields`).

In the catalog, the Toolbar page is a builder: switch parts on and off, then drag them (or focus one and use the arrow keys) to set their order. "Push right" is a spacer: parts after it sit at the right edge. Every toolbar dropdown opens left-aligned under its button.

Rule of thumb: a filter is multi-select whenever picking two values makes sense (people, statuses, services, priorities). Single-select is only for choices that exclude each other (views, status tabs, sort order).

### Toolbar

```tsx
<Toolbar labels="icons-on-phones">
  <ToolbarViews views={[{ value: "board", label: "Board" }, { value: "list", label: "List" }]} value={view} onValueChange={setView} />
  <ToolbarSearch placeholder="Search projects" value={q} onChange={(e) => setQ(e.target.value)} />
  <ToolbarFilter label="Owner" options={ownerOptions} value={owner} onValueChange={setOwner} />
  <ToolbarFilter multiple label="Status" placeholder="All" options={statusOptions} values={statuses} onValuesChange={setStatuses} />
  <ToolbarFilterDialog filters={filterGroups} values={filters} onValuesChange={setFilters} />
  <ToolbarActions>
    <Button size="lg"><Plus /><ToolbarLabel>New project</ToolbarLabel></Button>
  </ToolbarActions>
</Toolbar>
<ToolbarActiveFilters items={activeFilterItems(filterGroups, filters, setFilters)} onClearAll={() => setFilters({})} />
```

`ToolbarReportLibrary` is the saved-reports menu for reports pages: categories on the left (add, rename, delete), the category's reports as tiles on the right (open, rename, delete), Save as report with a name and a category, and Update report (with a confirmation) or Save as new once the open report has unsaved changes. The app stores reports and categories; pass `modified` and `canSave` so the right actions show. Leave out a handler to hide that action.

`ToolbarExport` takes `onEmail` to add Email to its menu: a dialog with several addresses, the format and an optional message, which calls `onEmail({ to, format, message })`. Return a promise to show "Sending..." until it settles.

The bar is always full width: the fields and dropdowns stretch so no row ends in empty space, on one row or when the parts wrap onto more (tablet, phone). Tabs take the free room first, dropdown buttons grow up to their cap, and buttons (Expand All, Export, Chat, your own), the count and `ToolbarActions` stay at their own size beside a field. The bar stays on one row as long as it can: when the parts do not fit at their usual widths it goes tight, every field (the search too) starting from 7rem and sharing the row, before anything wraps; the date range keeps its width. It only wraps when even that does not fit, and then a row that holds buttons alone (Export by itself) has them fill the row. A page sets no widths on the parts. Every field on a bar is one height, 36px, an app's own picker included. `labels` is `"show"` (default), `"icons"` (icons only, fewer rows; text stays readable by screen readers) or `"icons-on-phones"` (icons only below 640px). Wrap your own button text in `ToolbarLabel` so it hides too.

`activeFilterItems` builds the chips from the same filter groups and values the Filters dialog uses. For inline filters, pass chips yourself: `{ id, label, value, onRemove }`.

## Scripts

| Script | Does |
| --- | --- |
| `npm run dev` | Component catalog at localhost:5173 |
| `npm run build` | Builds `dist/` (JS, types, styles.css) |
| `npm run typecheck` | TypeScript check |
| `npm run build-site` | Builds the catalog to `site-dist/`, deployed to https://ui.wefoundd.com on every push to main |
