import { motion } from "motion/react"
import { CircleDot, PlusCircle, UserCheck } from "lucide-react"
import { STATUSES } from "../../constants/ticket"
import { formatDate, timeAgo } from "../../helpers/format"

const ICONS = { created: PlusCircle, assigned: UserCheck, status_changed: CircleDot }

function describe(log) {
  if (log.action === "created") return "opened this ticket"
  if (log.action === "assigned") return log.note?.replace("Assigned to", "assigned it to") || "assigned the ticket"
  return (
    <>
      moved it to{" "}
      <span className="font-semibold text-slate-800 dark:text-slate-200">{STATUSES[log.toStatus]?.label}</span>
    </>
  )
}

export default function TicketTimeline({ logs }) {
  return (
    <motion.ol
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.06 } } }}
      className="relative space-y-5"
    >
      <span className="absolute top-2 bottom-2 left-[13px] w-px bg-gradient-to-b from-brand-300 via-slate-200 to-transparent dark:from-brand-500/50 dark:via-white/10" />
      {logs.map((log) => {
        const Icon = ICONS[log.action]
        return (
          <motion.li
            key={log.id}
            layout
            variants={{ hidden: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }}
            className="relative flex gap-3"
          >
            <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-white/10">
              <Icon className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-900 dark:text-white">{log.actor?.username || "System"}</span>{" "}
                {describe(log)}
              </p>
              {log.action === "status_changed" && log.note && (
                <p className="mt-1.5 rounded-lg bg-slate-50 px-3 py-2 text-sm wrap-anywhere text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">
                  “{log.note}”
                </p>
              )}
              <p className="mt-0.5 text-xs text-slate-400" title={formatDate(log.createdAt)}>
                {timeAgo(log.createdAt)}
              </p>
            </div>
          </motion.li>
        )
      })}
    </motion.ol>
  )
}
