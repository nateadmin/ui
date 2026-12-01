---
"@nateadmin/ui": patch
---

DataList: a column can set `overflow: "visible"` so a control larger than its column (the splash checkbox's burst in a narrow CTE column) draws over the columns beside it instead of being cut at the column edge. Text columns keep their "..." cut; the list still clips at its own edge.
