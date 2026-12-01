---
"@nateadmin/ui": patch
---

One close X everywhere (owner, 12/01/2026): the Dialog's ghost X is the style for every X in the library. ToolbarSearch hides the browser's own clear button on a search field and draws that X, which clears the box through the page's onChange; it takes an `end` node shown before the X, for a match count. Filter chips and email chips use the same X.
