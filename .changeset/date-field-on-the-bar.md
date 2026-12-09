---
"@nateadmin/ui": minor
---

Date range: choosing which date a range applies to (Submitted, Promised...) is no longer a menu inside the calendar. On a Toolbar it is its own filter beside the calendar, "Date: Submitted"; pass `onFieldsChange` and an array in `field` to make it a multi-select (the range matches any picked date, none picked means any). In a Report's Filters panel it sits beside the Date range heading. `DateRangePicker` no longer takes `onFieldChange`, and its `field` accepts several ids.
