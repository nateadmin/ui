---
"@nateadmin/ui": minor
---

One column manager everywhere: `ColumnsMenu`, an icon-only Columns button on the Toolbar. Lists use it through `useListColumns` (also exported as `ListColumnsMenu`), so every list can let the person choose which columns show and in what order; the first column always shows. `Report` draws the same button from its `columnsMenu` prop, so its Columns button is now icon only like a list's.
