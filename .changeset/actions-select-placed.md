---
"@nateadmin/ui": minor
---

DataList: the row menu is a titled "Actions" column (`actionsLabel` renames it), and it and the select circle are placed and hidden like any column. `useListColumns` lists "Select" and "Actions" in the Columns menu when the list has them, lets the first column be moved and hidden too, and takes `optional` for columns that start off. Hidden parts are saved as `no-select--list` and `no-actions--list`.
