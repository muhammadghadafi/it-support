import { useId } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ChevronDown } from "lucide-react"

// Label + input + pesan error/hint dengan animasi
export function Field({ label, error, hint, children, className = "", htmlFor }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}
      {children}
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.p
            key="error"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
            role="alert"
          >
            {error}
          </motion.p>
        ) : (
          hint && (
            <p key="hint" className="mt-1.5 text-xs text-slate-500">
              {hint}
            </p>
          )
        )}
      </AnimatePresence>
    </div>
  )
}

export function Input({ label, error, hint, className = "", icon: Icon, ...props }) {
  const generated = useId()
  const id = props.id || generated
  return (
    <Field label={label} error={error} hint={hint} className={className} htmlFor={id}>
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        )}
        <input id={id} className={`field ${Icon ? "pl-10" : ""}`} aria-invalid={Boolean(error)} {...props} />
      </div>
    </Field>
  )
}

export function Textarea({ label, error, hint, className = "", ...props }) {
  const generated = useId()
  const id = props.id || generated
  return (
    <Field label={label} error={error} hint={hint} className={className} htmlFor={id}>
      <textarea id={id} className="field resize-y" aria-invalid={Boolean(error)} {...props} />
    </Field>
  )
}

export function Select({ label, error, hint, className = "", children, ...props }) {
  const generated = useId()
  const id = props.id || generated
  return (
    <Field label={label} error={error} hint={hint} className={className} htmlFor={id}>
      <div className="relative">
        <select id={id} className="field appearance-none pr-9" aria-invalid={Boolean(error)} {...props}>
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
    </Field>
  )
}
