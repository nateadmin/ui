---
"@nateadmin/ui": minor
---

DataList never cuts a cell for want of room (owner, 12/01/2026). A column is never narrower than its widest rendered cell: the list reads what each cell needs beyond its measured text (a pill's padding, a dot) after every render and only ever widens the column. Columns are never squeezed and rows never turn into cards; when the columns outgrow the window the list scrolls sideways, with no scrollbar drawn (as on the vertical axis), so nothing shifts when it starts to scroll. Only a text column past its own maxWidth is cut with "...". `minWidth` no longer has an effect.
