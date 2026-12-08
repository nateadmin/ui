---
"@nateadmin/ui": patch
---

DataList: an edge can be dragged across all the empty room beside it. A dragged list used to keep the wide gaps the columns were sharing, and no drag could take that room away, so an edge stopped with space still beside it. The room now belongs to the column on the left of each gap (numbers and centred columns keep it as empty space on their right, used up first when dragged narrower), the gap between columns is a plain 24px, and a column can be dragged down to 24px. Nothing moves when the first drag begins. The edge line in the title row is taller.
