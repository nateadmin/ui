---
"@nateadmin/ui": patch
---

DateRangePicker applies on close (owner, 12/02/2026): the page hears the range only when the popup closes with a whole range that changed (Done, Enter in a date box, a click outside), when a preset is picked, or on Clear. It used to call onChange on every finished keystroke and calendar click, so a page refetched and redrew while the person was still typing, and a typed start dropped the end before the person could set it.
