import { PRIORITIES, STATUSES } from "../../constants/ticket"

export function StatusBadge({ status, size = "sm" }) {
  const { label, icon: Icon, badge } = STATUSES[status]
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-semibold whitespace-nowrap ring-1 ring-inset ${badge} ${
        size === "lg" ? "px-3 py-1 text-xs" : "px-2 py-0.5 text-[11px]"
      }`}
    >
      <Icon className="h-3 w-3" aria-hidden="true" /> {label}
    </span>
  )
}

// Prioritas = bar sinyal (bentuk + teks, bukan hanya warna)
export function PriorityBadge({ priority, showLabel = true }) {
  const { label, bars, color } = PRIORITIES[priority]
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-slate-600 dark:text-slate-400"
      title={`${label} priority`}
    >
      <span className={`flex items-end gap-[2px] ${color}`} aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className={`w-[3px] rounded-full ${n <= bars ? "bg-current" : "bg-slate-200 dark:bg-white/10"}`}
            style={{ height: 3 + n * 2.5 }}
          />
        ))}
      </span>
      {showLabel && label}
    </span>
  )
}

export function Tag({ children, className = "" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-brand-700 ring-1 ring-brand-600/15 ring-inset dark:bg-brand-400/10 dark:text-brand-300 dark:ring-brand-400/20 ${className}`}
    >
      {children}
    </span>
  )
}

export function TicketId({ id }) {
  return <span className="font-mono text-xs font-medium text-slate-400">#{String(id).padStart(3, "0")}</span>
}
