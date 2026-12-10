import { motion } from "motion/react"
import { PRIORITIES } from "../../constants/ticket"
import { spring } from "../../constants/motion"

// Pilihan prioritas berupa tombol dengan bar sinyal (radio group)
export default function PriorityPicker({ value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Priority</legend>
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/[0.05]" role="radiogroup">
        {Object.entries(PRIORITIES).map(([key, priority]) => {
          const active = value === key
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(key)}
              className={`focus-ring relative flex flex-col items-center gap-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                active
                  ? "text-slate-900 dark:text-white"
                  : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="priority-picker"
                  transition={spring}
                  className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-white/10"
                />
              )}
              <span className={`relative flex h-3.5 items-end gap-0.5 ${priority.color}`} aria-hidden="true">
                {[1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    className={`w-1 rounded-sm ${bar <= priority.bars ? "bg-current" : "bg-slate-300 dark:bg-white/15"}`}
                    style={{ height: `${bar * 25}%` }}
                  />
                ))}
              </span>
              <span className="relative">{priority.label}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
