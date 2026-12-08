---
"@nateadmin/ui": patch
---

DataList: once a person drags a column the list behaves like a sheet. Every column is fixed where it is drawn, a drag moves only that column's edge and the columns to its right, and the spacing of the other columns no longer changes. A column narrower than its text now runs into the next column's empty room and is cut only 6px short of the next column's text, not at its edge.
