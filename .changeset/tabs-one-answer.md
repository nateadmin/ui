---
"@nateadmin/ui": patch
---

Toolbar dropdowns cap at 12rem (a Status field sized to its longest status was far too wide for "All"), and ToolbarTabs gives one answer per page: the same tabs on different bars remember the most room any bar needed, so when one tab's bar needs the dropdown every tab shows it.
