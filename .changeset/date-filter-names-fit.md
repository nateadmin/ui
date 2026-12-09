---
"@nateadmin/ui": patch
---

Toolbar: the Date filter beside a date range is wide enough for any one of its date names, so a single picked date ("Submitted") is never cut. `ToolbarFilter` takes `fitNames` for this; other multi-select filters keep their "Label: All" width.
