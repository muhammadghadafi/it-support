import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ImagePlus, RefreshCw, UploadCloud, X } from "lucide-react"
import { ATTACHMENT_TYPES, MAX_ATTACHMENT_MB } from "../../constants/ticket"

// Zona unggah screenshot: klik atau seret file ke sini
export default function UploadDropzone({ imageSrc, canRemove, onFile, onRemove, error }) {
  const [over, setOver] = useState(false)

  function handleDrop(e) {
    e.preventDefault()
    setOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) onFile(file)
  }

  function handleInput(e) {
    const file = e.target.files[0]
    e.target.value = ""
    if (file) onFile(file)
  }

  const input = <input type="file" accept={ATTACHMENT_TYPES.join(",")} className="sr-only" onChange={handleInput} />

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
        Screenshot <span className="font-normal text-slate-400">(optional)</span>
      </span>
      <AnimatePresence mode="wait" initial={false}>
        {imageSrc ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/[0.03]"
          >
            <img src={imageSrc} alt="Attachment preview" className="mx-auto max-h-64 object-contain" />
            <div className="absolute inset-x-0 bottom-0 flex justify-end gap-2 bg-gradient-to-t from-slate-950/60 to-transparent p-3 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <label className="focus-ring inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-white/90 px-3 text-xs font-semibold text-slate-800 backdrop-blur hover:bg-white">
                <RefreshCw className="h-3.5 w-3.5" /> Replace
                {input}
              </label>
              {canRemove && (
                <button
                  type="button"
                  onClick={onRemove}
                  className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900/80 px-3 text-xs font-semibold text-white backdrop-blur hover:bg-slate-900"
                >
                  <X className="h-3.5 w-3.5" /> Remove
                </button>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.label
            key="drop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onDragOver={(e) => {
              e.preventDefault()
              setOver(true)
            }}
            onDragLeave={() => setOver(false)}
            onDrop={handleDrop}
            className={`relative flex cursor-pointer flex-col items-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed px-4 py-9 text-center text-sm transition focus-within:ring-4 focus-within:ring-brand-500/15 ${
              over
                ? "border-brand-500 bg-brand-50 dark:bg-brand-400/10"
                : error
                  ? "border-rose-300 dark:border-rose-500/40"
                  : "border-slate-200 hover:border-brand-400 hover:bg-brand-50/40 dark:border-white/10 dark:hover:bg-white/[0.03]"
            }`}
          >
            <motion.span
              animate={over ? { y: -6, scale: 1.1 } : { y: 0, scale: 1 }}
              className="rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 p-3 text-white shadow-[var(--shadow-glow)]"
            >
              {over ? <UploadCloud className="h-6 w-6" /> : <ImagePlus className="h-6 w-6" />}
            </motion.span>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {over ? "Drop it here" : "Drop a screenshot or click to browse"}
            </span>
            <span className="text-xs text-slate-400">PNG, JPG or WEBP · max {MAX_ATTACHMENT_MB}MB</span>
            {input}
          </motion.label>
        )}
      </AnimatePresence>
      {error && (
        <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
