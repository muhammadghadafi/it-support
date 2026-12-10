import { useEffect } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "motion/react"
import { X } from "lucide-react"
import { scaleIn } from "../../constants/motion"

export default function Modal({ open, onClose, title, description, children, size = "md" }) {
  // Esc menutup modal + kunci scroll halaman
  useEffect(() => {
    if (!open) return
    function handleKey(e) {
      if (e.key === "Escape") onClose()
    }
    document.addEventListener("keydown", handleKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", handleKey)
      document.body.style.overflow = overflow
    }
  }, [open, onClose])

  const width = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" }[size]

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <motion.div
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            variants={scaleIn}
            initial="hidden"
            animate="show"
            exit="exit"
            className={`surface relative w-full ${width} p-6 shadow-[var(--shadow-lift)] dark:bg-slate-900`}
          >
            <button
              type="button"
              onClick={onClose}
              className="focus-ring absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            {title && <h2 className="pr-8 text-lg font-semibold">{title}</h2>}
            {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
            <div className={title || description ? "mt-5" : ""}>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
