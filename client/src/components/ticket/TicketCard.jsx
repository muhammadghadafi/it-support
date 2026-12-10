import { Link } from "react-router"
import { motion } from "motion/react"
import { Paperclip } from "lucide-react"
import { timeAgo } from "../../helpers/format"
import { PriorityBadge, StatusBadge, Tag, TicketId } from "../ui/Badge"
import Avatar from "../ui/Avatar"

// Kartu tiket untuk tampilan mobile & papan kanban
export default function TicketCard({ ticket, showStatus = true, dragging = false, asLink = true, className = "" }) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <TicketId id={ticket.id} />
        <PriorityBadge priority={ticket.priority} />
      </div>
      <p className="mt-2 line-clamp-2 text-sm leading-snug font-semibold text-slate-900 dark:text-white">
        {ticket.title}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {showStatus && <StatusBadge status={ticket.status} />}
        {ticket.Category && <Tag>{ticket.Category.name}</Tag>}
        {ticket.attachmentUrl && <Paperclip className="h-3.5 w-3.5 text-slate-400" aria-label="Has attachment" />}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-white/5">
        <div className="flex -space-x-1">
          <Avatar user={ticket.reporter} size="xs" ring />
          {ticket.technician && <Avatar user={ticket.technician} size="xs" ring />}
        </div>
        <span className="text-[11px] text-slate-400">{timeAgo(ticket.createdAt)}</span>
      </div>
    </>
  )

  const classes = `surface block p-4 transition ${dragging ? "rotate-2 shadow-[var(--shadow-lift)] ring-2 ring-brand-400/60" : "hover:border-brand-300/70 dark:hover:border-brand-400/30"} ${className}`

  if (!asLink) return <div className={classes}>{body}</div>
  return (
    <motion.div
      layout
      layoutId={`ticket-card-${ticket.id}`}
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
    >
      <Link to={`/tickets/${ticket.id}`} className={`focus-ring ${classes}`}>
        {body}
      </Link>
    </motion.div>
  )
}
