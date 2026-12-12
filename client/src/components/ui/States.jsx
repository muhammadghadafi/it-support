import { motion } from "motion/react"
import { AlertTriangle, Inbox, RotateCcw } from "lucide-react"
import Button from "./Button"
import { fadeUp } from "../../constants/motion"

export function EmptyState({ icon: Icon = Inbox, title, description, action, compact = false }) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="show"
      className={`surface relative flex flex-col items-center overflow-hidden text-center ${compact ? "px-6 py-10" : "px-6 py-16"}`}
    >
      <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(circle_at_center,black,transparent_70%)]" />
      <div className="relative mb-4">
        <span className="absolute inset-0 rounded-2xl bg-brand-400/30 blur-xl" />
        <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-[var(--shadow-glow)]">
          <Icon className="h-6 w-6" />
        </span>
      </div>
      <p className="relative font-semibold text-slate-900 dark:text-white">{title}</p>
      {description && <p className="relative mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="relative mt-5">{action}</div>}
    </motion.div>
  )
}

export function ErrorState({ title = "Something went wrong", message, onRetry }) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="show"
      className="surface flex flex-col items-center px-6 py-14 text-center"
    >
      <span className="mb-4 rounded-2xl bg-rose-50 p-3 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
        <AlertTriangle className="h-6 w-6" />
      </span>
      <p className="font-semibold text-slate-900 dark:text-white">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{message}</p>
      {onRetry && (
        <Button variant="secondary" icon={RotateCcw} onClick={onRetry} className="mt-5">
          Try again
        </Button>
      )}
    </motion.div>
  )
}
