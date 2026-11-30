---
"@nateadmin/ui": minor
---

UploadDialog: the one way files get into an app. A button opens a modal with a drop zone (drop anywhere on the dialog, or browse), several files at a time, each with its size, a progress bar, Uploaded or the error with Retry and Remove, a Cancel while anything is going up, and a count in the footer. Files are checked against `accept` and `maxBytes` before they queue; three go up at a time. `uploadWithProgress(url, formData, handlers)` is the matching request helper (XMLHttpRequest, so the bar moves, with cancel and timeout).
