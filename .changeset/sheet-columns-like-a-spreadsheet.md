---
"@nateadmin/ui": patch
---

DataList: dragged columns behave like a spreadsheet. Dragging an edge moves the columns to its right along with it and never anything to its left. The last column is no longer stuck to the window's right edge: it has its own width and its own line to drag. In a dragged list content stops at its column's lines (2px short, the same for the title and every row) and never runs into a neighbour, so no other column changes when one is dragged. Lines are drawn at the column's edge before the first drag, so neither lines nor text move when it begins. Empty space is kept inside a column only where numbers are followed by text.
