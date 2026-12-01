---
"@nateadmin/ui": minor
---

One focus style for every control (owner, 12/01/2026): the Input's soft glow (a 2px tint of the text color at 8% plus a 5px blur at 12%, no border change, no thick ring) is now the `sf-focus` class in `components.css`, and every button, field, toggle, chip, row and menu item in the library carries it; `sf-focus-within` lights a wrapper when a field inside it has focus. Apps put `sf-focus` on their own controls instead of Tailwind focus rings or outlines.
