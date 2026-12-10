import { motion } from "motion/react"
import { spring } from "../../constants/motion"

// Pilihan bersegmen dengan indikator yang "meluncur" (layoutId)
export default function Segmented({ options, value, onChange, id, size = "md" }) {
  const pad = size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-sm"
  return (
    <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-white/[0.05]" role="tablist">
      {options.map((option) => {
        const active = option.value === value
        const Icon = option.icon
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={option.label}
            onClick={() => onChange(option.value)}
            className={`focus-ring relative flex items-center gap-1.5 rounded-lg font-medium transition-colors ${pad} ${
              active
                ? "text-slate-900 dark:text-white"
                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`segmented-${id}`}
                transition={spring}
                className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-white/10"
              />
            )}
            <span className="relative flex items-center gap-1.5">
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {!option.iconOnly && option.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
