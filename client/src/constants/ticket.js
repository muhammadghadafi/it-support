import { CheckCircle2, CircleDashed, CircleDot, Lock } from "lucide-react"

export const STATUSES = {
  open: {
    label: "Open",
    icon: CircleDashed,
    badge: "bg-sky-50 text-sky-700 ring-sky-600/15 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/20",
    dot: "bg-sky-500",
  },
  in_progress: {
    label: "In Progress",
    icon: CircleDot,
    badge:
      "bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20",
    dot: "bg-amber-500",
  },
  resolved: {
    label: "Resolved",
    icon: CheckCircle2,
    badge:
      "bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20",
    dot: "bg-emerald-500",
  },
  closed: {
    label: "Closed",
    icon: Lock,
    badge: "bg-slate-100 text-slate-600 ring-slate-500/15 dark:bg-white/5 dark:text-slate-400 dark:ring-white/10",
    dot: "bg-slate-400",
  },
}

export const PRIORITIES = {
  low: { label: "Low", bars: 1, color: "text-slate-400" },
  medium: { label: "Medium", bars: 2, color: "text-sky-500" },
  high: { label: "High", bars: 3, color: "text-orange-500" },
  urgent: { label: "Urgent", bars: 4, color: "text-rose-500" },
}

export const ROLES = {
  user: "Employee",
  technician: "Technician",
  admin: "Admin",
}

// Sama dengan aturan server (utils/ticketFlow.js). Server tetap yang memutuskan.
export function canTransition(ticket, user, toStatus) {
  const isAdmin = user.role === "admin"
  const isReporter = ticket.userId === user.id
  const isAssignee = ticket.technicianId === user.id
  const key = `${ticket.status}>${toStatus}`

  const rules = {
    "open>in_progress": (isAdmin || isAssignee) && Boolean(ticket.technicianId),
    "in_progress>resolved": isAdmin || isAssignee,
    "resolved>closed": isAdmin || isReporter,
    "resolved>in_progress": isAdmin || isReporter,
    "open>closed": isAdmin,
    "in_progress>closed": isAdmin,
  }
  return Boolean(rules[key])
}

export function availableActions(ticket, user) {
  const actions = [
    { status: "in_progress", from: "open", label: "Start working", variant: "primary" },
    { status: "resolved", from: "in_progress", label: "Mark as resolved", variant: "primary" },
    { status: "closed", from: "resolved", label: "Confirm & close", variant: "primary" },
    { status: "in_progress", from: "resolved", label: "Reopen, still broken", variant: "secondary" },
    { status: "closed", from: "open", label: "Force close", variant: "danger" },
    { status: "closed", from: "in_progress", label: "Force close", variant: "danger" },
  ]
  return actions.filter((action) => action.from === ticket.status && canTransition(ticket, user, action.status))
}

export const MAX_ATTACHMENT_MB = 2
export const ATTACHMENT_TYPES = ["image/png", "image/jpeg", "image/webp"]
