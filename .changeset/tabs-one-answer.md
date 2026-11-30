---
"@nateadmin/ui": patch
---

Toolbar dropdowns cap at 12rem (a Status field sized to its longest status was far too wide for "All"). ToolbarTabs gives one answer per page: the same tabs on different bars remember the most room any bar needed, and a page can pass `collapseBelow` (the inside width its widest bar needs) so every tab shows tabs or the dropdown alike from the first load on.
