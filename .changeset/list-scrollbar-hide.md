---
"@nateadmin/ui": patch
---

DataList: the sideways scroll bar goes away as soon as nothing scrolls (it is measured again on every draw, and the last column's drag edge no longer sticks out past the row).
