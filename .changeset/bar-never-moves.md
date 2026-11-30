---
"@nateadmin/ui": patch
---

The Toolbar's grow rule no longer keys on aria-hidden (a spacer is `data-toolbar-spacer`): an open popup marks every other part aria-hidden, which handed the open picker all the free room and moved the bar on every click. Nothing on the bar changes width when a part opens.
