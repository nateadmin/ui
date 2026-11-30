"use client"

/*
 * UploadDialog: the one way files get into an app. A button opens it; the person drops
 * files on the zone (or anywhere on the dialog), or browses; each file shows its name,
 * size, a progress bar while it goes up, then Uploaded or the error with Retry and
 * Remove. The app supplies `upload(file, { onProgress, signal })`: usually
 * `uploadWithProgress(url, formData, ...)` below, which is an XMLHttpRequest so the bar
 * moves. Files are checked against `accept` and `maxBytes` before they are queued, and
 * `concurrency` files go up at a time (3 by default). Closing is held while anything is
 * still uploading; Cancel stops it. Nothing on the dialog changes size as files are added:
 * the list scrolls inside a fixed window.
 */

import * as React from "react"
import { AlertCircleIcon, CheckIcon, FileIcon, UploadCloudIcon, XIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export type UploadStatus = "queued" | "uploading" | "done" | "error"

export type UploadItem = {
  id: string
  file: File
  status: UploadStatus
  /** 0 to 100 while uploading; 100 once done. */
  progress: number
  error: string
}

export type UploadHandlers = {
  /** Called with 0 to 100 as the bytes go up. */
  onProgress: (percent: number) => void
  /** Aborted when the person cancels or removes the file. */
  signal: AbortSignal
}

export type UploadDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: React.ReactNode
  description?: React.ReactNode
  /** What the drop zone says: "Drop PDFs here or browse". */
  dropLabel?: React.ReactNode
  /** As on an `<input type="file">`: "application/pdf,.pdf". Files that do not match are refused with a message. */
  accept?: string
  /** Files over this size are refused with a message. */
  maxBytes?: number
  /** One file at a time when false. */
  multiple?: boolean
  /** How many files go up at once. */
  concurrency?: number
  /** Files to queue as the dialog opens (dropped on the page before it was open). */
  initialFiles?: File[] | null
  /** Sends one file. Resolve when it is stored; reject with an Error whose message the row shows. */
  upload: (file: File, handlers: UploadHandlers) => Promise<unknown>
  /** After one file is stored. */
  onUploaded?: (file: File) => void
  /** After the dialog closes with at least one file stored. */
  onClose?: (uploaded: number) => void
  className?: string
}

const DEFAULT_CONCURRENCY = 3

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

/** Does the file match an `accept` list (mime types, `type/*`, or `.ext` entries)? */
export function matchesAccept(file: File, accept?: string) {
  if (!accept) return true
  const name = file.name.toLowerCase()
  const type = (file.type || "").toLowerCase()
  return accept
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith(".")) return name.endsWith(rule)
      if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1))
      return type === rule
    })
}

/**
 * POST a FormData (or any body) with upload progress and cancel, for `UploadDialog.upload`.
 * Resolves with the response status and text; rejects with an Error on a network failure,
 * an abort, or a status outside 2xx (the message is `errorMessage(status, text)` when given,
 * otherwise the server's `error` or `message` field, or "Upload failed").
 */
export function uploadWithProgress(
  url: string,
  body: FormData | Blob | string,
  handlers: UploadHandlers,
  options: {
    method?: string
    headers?: Record<string, string>
    timeoutMs?: number
    withCredentials?: boolean
    errorMessage?: (status: number, text: string) => string
  } = {},
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(options.method || "POST", url)
    xhr.withCredentials = options.withCredentials ?? false
    if (options.timeoutMs) xhr.timeout = options.timeoutMs
    for (const [key, value] of Object.entries(options.headers || {})) xhr.setRequestHeader(key, value)
    const abort = () => xhr.abort()
    handlers.signal.addEventListener("abort", abort, { once: true })
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) handlers.onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)))
    }
    xhr.onload = () => {
      handlers.signal.removeEventListener("abort", abort)
      if (xhr.status >= 200 && xhr.status < 300) {
        handlers.onProgress(100)
        resolve({ status: xhr.status, text: xhr.responseText })
        return
      }
      let message = options.errorMessage?.(xhr.status, xhr.responseText) || ""
      if (!message) {
        try {
          const data = JSON.parse(xhr.responseText) as { error?: unknown; message?: unknown }
          const raw = data.error ?? data.message
          message = typeof raw === "string" ? raw : typeof raw === "object" && raw && "message" in raw ? String((raw as { message: unknown }).message) : ""
        } catch {
          message = ""
        }
      }
      reject(new Error(message || "Upload failed"))
    }
    xhr.onerror = () => {
      handlers.signal.removeEventListener("abort", abort)
      reject(new Error("Could not reach the server"))
    }
    xhr.ontimeout = () => {
      handlers.signal.removeEventListener("abort", abort)
      reject(new Error("The upload timed out"))
    }
    xhr.onabort = () => {
      handlers.signal.removeEventListener("abort", abort)
      reject(new Error("Cancelled"))
    }
    xhr.send(body)
  })
}

function newId(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`
}

function UploadDialog({
  open,
  onOpenChange,
  title = "Upload files",
  description,
  dropLabel,
  accept,
  maxBytes,
  multiple = true,
  concurrency = DEFAULT_CONCURRENCY,
  initialFiles,
  upload,
  onUploaded,
  onClose,
  className,
}: UploadDialogProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [items, setItems] = React.useState<UploadItem[]>([])
  const [over, setOver] = React.useState(false)
  const controllers = React.useRef(new Map<string, AbortController>())
  const running = React.useRef(0)
  const uploadedRef = React.useRef(0)
  const uploadRef = React.useRef(upload)
  uploadRef.current = upload
  const onUploadedRef = React.useRef(onUploaded)
  onUploadedRef.current = onUploaded

  const patch = React.useCallback((id: string, next: Partial<UploadItem>) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...next } : item)))
  }, [])

  const start = React.useCallback(
    async (item: UploadItem) => {
      const controller = new AbortController()
      controllers.current.set(item.id, controller)
      running.current += 1
      patch(item.id, { status: "uploading", progress: 0, error: "" })
      try {
        await uploadRef.current(item.file, {
          onProgress: (percent) => patch(item.id, { progress: Math.max(0, Math.min(100, percent)) }),
          signal: controller.signal,
        })
        patch(item.id, { status: "done", progress: 100 })
        uploadedRef.current += 1
        onUploadedRef.current?.(item.file)
      } catch (error) {
        if (controller.signal.aborted) {
          patch(item.id, { status: "error", error: "Cancelled" })
        } else {
          patch(item.id, { status: "error", error: error instanceof Error ? error.message : "Upload failed" })
        }
      } finally {
        controllers.current.delete(item.id)
        running.current -= 1
      }
    },
    [patch],
  )

  // Queued files go up `concurrency` at a time, in the order they were added.
  React.useEffect(() => {
    if (!open) return
    const free = concurrency - running.current
    if (free <= 0) return
    const next = items.filter((item) => item.status === "queued").slice(0, free)
    for (const item of next) void start(item)
  }, [items, open, concurrency, start])

  const add = React.useCallback(
    (list: FileList | File[] | null | undefined) => {
      if (!list) return
      const files = Array.from(list)
      if (!files.length) return
      const incoming: UploadItem[] = []
      for (const file of multiple ? files : files.slice(0, 1)) {
        const id = newId(file)
        if (!matchesAccept(file, accept)) {
          incoming.push({ id, file, status: "error", progress: 0, error: "This type of file is not accepted" })
        } else if (!file.size) {
          incoming.push({ id, file, status: "error", progress: 0, error: "The file is empty" })
        } else if (maxBytes && file.size > maxBytes) {
          incoming.push({ id, file, status: "error", progress: 0, error: `Over the ${formatBytes(maxBytes)} limit` })
        } else {
          incoming.push({ id, file, status: "queued", progress: 0, error: "" })
        }
      }
      setItems((current) => (multiple ? [...current, ...incoming] : incoming))
    },
    [accept, maxBytes, multiple],
  )

  // Files dropped on the page before the dialog opened are queued as it opens.
  const seeded = React.useRef<File[] | null>(null)
  React.useEffect(() => {
    if (!open) {
      seeded.current = null
      return
    }
    if (initialFiles && initialFiles.length && seeded.current !== initialFiles) {
      seeded.current = initialFiles
      add(initialFiles)
    }
  }, [open, initialFiles, add])

  const uploading = items.some((item) => item.status === "uploading" || item.status === "queued")
  const doneCount = items.filter((item) => item.status === "done").length
  const errorCount = items.filter((item) => item.status === "error").length

  function cancelAll() {
    for (const controller of controllers.current.values()) controller.abort()
    setItems((current) => current.map((item) => (item.status === "queued" ? { ...item, status: "error", error: "Cancelled" } : item)))
  }

  function remove(item: UploadItem) {
    controllers.current.get(item.id)?.abort()
    setItems((current) => current.filter((row) => row.id !== item.id))
  }

  function close(next: boolean) {
    if (next) {
      onOpenChange(true)
      return
    }
    if (uploading) return
    const uploaded = uploadedRef.current
    uploadedRef.current = 0
    setItems([])
    setOver(false)
    onOpenChange(false)
    if (uploaded > 0) onClose?.(uploaded)
  }

  const summary = !items.length
    ? null
    : uploading
      ? `${doneCount} of ${items.length} uploaded`
      : errorCount
        ? `${doneCount} uploaded, ${errorCount} failed`
        : `${doneCount} uploaded`

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        data-slot="upload-dialog"
        className={cn("sm:max-w-lg", className)}
        showCloseButton={!uploading}
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes("Files")) {
            event.preventDefault()
            setOver(true)
          }
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
        }}
        onDrop={(event) => {
          if (!event.dataTransfer.files.length) return
          event.preventDefault()
          setOver(false)
          add(event.dataTransfer.files)
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          tabIndex={-1}
          accept={accept}
          multiple={multiple}
          aria-hidden="true"
          onChange={(event) => {
            add(event.target.files)
            event.target.value = ""
          }}
        />
        <button
          type="button"
          data-slot="upload-dropzone"
          data-over={over || undefined}
          className={cn(
            "flex min-h-32 w-full flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-border px-4 py-6 text-center text-sm transition-colors outline-none",
            "hover:border-primary/60 hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3",
            "data-over:border-primary data-over:bg-primary/5",
          )}
          onClick={() => inputRef.current?.click()}
        >
          <UploadCloudIcon aria-hidden="true" className="size-7 text-muted-foreground" />
          <span className="font-medium">{dropLabel ?? (multiple ? "Drop files here or browse" : "Drop a file here or browse")}</span>
          {accept || maxBytes ? (
            <span className="text-xs text-muted-foreground">
              {[accept ? accept.split(",").map((part) => part.trim().replace(/^\./, "").toUpperCase().replace(/^APPLICATION\//, "").replace(/^IMAGE\//, "")).join(", ") : "", maxBytes ? `up to ${formatBytes(maxBytes)} each` : ""].filter(Boolean).join(" · ")}
            </span>
          ) : null}
        </button>
        {items.length ? (
          <ul data-slot="upload-list" className="m-0 flex max-h-64 list-none flex-col gap-1.5 overflow-y-auto p-0" aria-live="polite">
            {items.map((item) => (
              <li key={item.id} data-status={item.status} className="flex items-center gap-3 rounded-md border bg-background px-3 py-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  {item.status === "done" ? <CheckIcon aria-hidden="true" className="size-4 text-primary" /> : item.status === "error" ? <AlertCircleIcon aria-hidden="true" className="size-4 text-destructive" /> : <FileIcon aria-hidden="true" className="size-4" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-sm font-medium" title={item.file.name}>{item.file.name}</span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {item.status === "uploading" ? `${item.progress}%` : item.status === "done" ? "Uploaded" : item.status === "queued" ? "Waiting" : formatBytes(item.file.size)}
                    </span>
                  </span>
                  {item.status === "error" ? (
                    <span className="truncate text-xs text-destructive" title={item.error}>{item.error}</span>
                  ) : (
                    <span className="h-1 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`${item.file.name} upload`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.progress}>
                      <span className={cn("block h-full rounded-full bg-primary transition-[width] duration-200", item.status === "queued" && "opacity-40")} style={{ width: `${item.status === "done" ? 100 : item.progress}%` }} />
                    </span>
                  )}
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  {item.status === "error" && item.error !== "This type of file is not accepted" && !item.error.startsWith("Over the") && item.error !== "The file is empty" ? (
                    <Button type="button" variant="outline" size="xs" onClick={() => patch(item.id, { status: "queued", progress: 0, error: "" })}>Retry</Button>
                  ) : null}
                  {item.status !== "done" ? (
                    <Button type="button" variant="ghost" size="icon-xs" aria-label={item.status === "uploading" ? `Cancel ${item.file.name}` : `Remove ${item.file.name}`} onClick={() => remove(item)}>
                      <XIcon aria-hidden="true" />
                    </Button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <DialogFooter className="sm:items-center sm:justify-between">
          <span className="text-xs text-muted-foreground" aria-live="polite">{summary}</span>
          <span className="flex gap-2">
            {uploading ? (
              <Button type="button" variant="outline" onClick={cancelAll}>Cancel</Button>
            ) : (
              <Button type="button" variant={doneCount ? "default" : "outline"} onClick={() => close(false)}>{doneCount ? "Done" : "Close"}</Button>
            )}
          </span>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { UploadDialog }
