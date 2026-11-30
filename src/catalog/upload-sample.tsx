import { useState } from "react"
import { UploadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { UploadDialog } from "@/components/ui/upload-dialog"

/** A pretend server: every file takes a couple of seconds, and a file named "fail" is refused. */
function fakeUpload(file: File, { onProgress, signal }: { onProgress: (percent: number) => void; signal: AbortSignal }) {
  return new Promise<void>((resolve, reject) => {
    let percent = 0
    const timer = setInterval(() => {
      percent = Math.min(99, percent + 7 + Math.random() * 10)
      onProgress(Math.round(percent))
      if (percent >= 99) {
        clearInterval(timer)
        if (/fail/i.test(file.name)) reject(new Error("The server refused this file"))
        else resolve()
      }
    }, 180)
    signal.addEventListener("abort", () => {
      clearInterval(timer)
      reject(new Error("Cancelled"))
    })
  })
}

export function UploadDialogDemo() {
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(0)
  return (
    <div className="flex flex-col items-start gap-3">
      <Button size="lg" onClick={() => setOpen(true)}>
        <UploadIcon data-icon="inline-start" aria-hidden="true" />
        Upload PDF
      </Button>
      <p className="text-sm text-muted-foreground">
        {count ? `${count} file${count === 1 ? "" : "s"} uploaded so far.` : "Nothing uploaded yet. Drop PDFs on the dialog; name one \"fail.pdf\" to see an error."}
      </p>
      <UploadDialog
        open={open}
        onOpenChange={setOpen}
        title="Upload invoices"
        description="Murray Law invoice PDFs. Each file is parsed as it lands."
        dropLabel="Drop PDFs here or browse"
        accept="application/pdf,.pdf"
        maxBytes={25 * 1024 * 1024}
        upload={fakeUpload}
        onUploaded={() => setCount((n) => n + 1)}
      />
    </div>
  )
}
