import { motion } from "motion/react"
import { Check } from "lucide-react"
import { STATUSES } from "../../constants/ticket"

const STEPS = ["open", "in_progress", "resolved", "closed"]

// Progres tiket: Open → In Progress → Resolved → Closed
export default function StatusStepper({ status }) {
  const current = STEPS.indexOf(status)
  return (
    <ol className="flex items-center" aria-label="Ticket progress">
      {STEPS.map((step, i) => {
        // tiket closed = semua langkah selesai
        const done = i < current || status === "closed"
        const active = i === current && !done
        return (
          <li key={step} className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}>
            <div className="flex flex-col items-center gap-1.5">
              <motion.span
                initial={false}
                animate={{ scale: active ? 1.08 : 1 }}
                className={`relative flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors duration-300 ${
                  done
                    ? "bg-brand-600 text-white"
                    : active
                      ? "bg-white text-brand-700 ring-2 ring-brand-500 dark:bg-slate-900 dark:text-brand-300"
                      : "bg-slate-100 text-slate-400 dark:bg-white/5"
                }`}
              >
                {active && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand-400/40" />}
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </motion.span>
              <span
                className={`text-[11px] font-medium whitespace-nowrap ${active ? "text-slate-900 dark:text-white" : "text-slate-400"}`}
              >
                {STATUSES[step].label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className="mx-2 mb-5 h-0.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
                <motion.div
                  className="h-full bg-brand-500"
                  initial={false}
                  animate={{ width: done ? "100%" : "0%" }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
