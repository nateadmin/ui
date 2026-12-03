---
"@nateadmin/ui": patch
---

Toolbar dropdowns never change width when a value is picked: every state is laid out and the field is as wide as its widest text (capped at 11rem per text). Date fields are typed in three parts (month, day, year) that advance by themselves; a range moves to End only when the start's year is finished; typing and calendar clicks work together; dates are compared by calendar day, never by time of day. A picked period shows as "Date range: 30 days". ToolbarTabs with `collapse={false}` and `stretch={false}` keep their own width. The DataList scrollbar thumb moves by transform, once per frame, without a React render.
