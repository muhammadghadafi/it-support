import { motion } from "motion/react"
import { spring } from "../../constants/motion"

// Toggle on/off (role="switch")
export default function Switch({ checked, onChange, label, description, disabled }) {
  return (
    <label className={`flex items-center gap-3 ${disabled ? "opacity-60" : "cursor-pointer"}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`focus-ring relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
          checked ? "justify-end bg-brand-600" : "justify-start bg-slate-200 dark:bg-white/10"
        }`}
      >
        <motion.span layout transition={spring} className="h-5 w-5 rounded-full bg-white shadow-sm" />
      </button>
      {(label || description) && (
        <span className="text-sm">
          <span className="font-medium text-slate-800 dark:text-slate-200">{label}</span>
          {description && <span className="block text-xs text-slate-500">{description}</span>}
        </span>
      )}
    </label>
  )
}
