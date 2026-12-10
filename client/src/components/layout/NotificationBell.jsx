import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router"
import { AnimatePresence, motion } from "motion/react"
import { Bell, BellOff, CheckCheck, MessageSquare, PlusCircle, RefreshCw, UserCheck } from "lucide-react"
import useNotifications from "../../stores/useNotifications"
import { timeAgo } from "../../helpers/format"
import { scaleIn, spring } from "../../constants/motion"

const ICONS = { comment: MessageSquare, status_changed: RefreshCw, assigned: UserCheck, ticket_created: PlusCircle }

export default function NotificationBell() {
  const navigate = useNavigate()
  const items = useNotifications((state) => state.items)
  const unread = useNotifications((state) => state.unread)
  const markAllRead = useNotifications((state) => state.markAllRead)
  const [open, setOpen] = useState(false)
  const panelRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) setOpen(false)
    }
    function handleKey(event) {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKey)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKey)
    }
  }, [])

  function handleToggle() {
    setOpen(!open)
    if (!open) markAllRead()
  }

  function handleOpenTicket(ticketId) {
    setOpen(false)
    navigate(`/tickets/${ticketId}`)
  }

  return (
    <div className="relative" ref={panelRef}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        className="focus-ring relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
        onClick={handleToggle}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
      >
        <motion.span
          key={unread}
          animate={unread ? { rotate: [0, -14, 12, -8, 0] } : {}}
          transition={{ duration: 0.5 }}
        >
          <Bell className="h-[18px] w-[18px]" />
        </motion.span>
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              key="badge"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={spring}
              className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-ink-950"
            >
              {unread > 9 ? "9+" : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            variants={scaleIn}
            initial="hidden"
            animate="show"
            exit="exit"
            style={{ transformOrigin: "top right" }}
            className="surface absolute right-0 z-40 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden shadow-[var(--shadow-lift)] dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/5">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Notifications</p>
              {items.length > 0 && (
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <CheckCheck className="h-3.5 w-3.5" /> All read
                </span>
              )}
            </div>
            {items.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <BellOff className="mb-2 h-6 w-6 text-slate-300 dark:text-slate-600" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">You're all caught up</p>
                <p className="text-xs text-slate-500">Live updates about your tickets appear here.</p>
              </div>
            ) : (
              <motion.ul
                initial="hidden"
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.03 } } }}
                className="scrollbar-thin max-h-96 overflow-y-auto py-1"
              >
                {items.map((item) => {
                  const Icon = ICONS[item.type] || Bell
                  return (
                    <motion.li key={item.id} variants={{ hidden: { opacity: 0, x: 8 }, show: { opacity: 1, x: 0 } }}>
                      <button
                        type="button"
                        className="flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                        onClick={() => handleOpenTicket(item.ticketId)}
                      >
                        <span className="mt-0.5 rounded-lg bg-brand-50 p-1.5 text-brand-600 dark:bg-brand-400/10 dark:text-brand-300">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm text-slate-800 dark:text-slate-200">{item.message}</span>
                          <span className="mt-0.5 block truncate text-xs text-slate-500">
                            #{item.ticketId} {item.title} · {timeAgo(item.createdAt)}
                          </span>
                        </span>
                      </button>
                    </motion.li>
                  )
                })}
              </motion.ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
