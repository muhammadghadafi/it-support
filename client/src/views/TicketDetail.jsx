import { useContext, useEffect, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  History,
  Maximize2,
  Pencil,
  Trash2,
  UserCog,
  Zap,
} from "lucide-react"
import { toast } from "sonner"
import api, { errorMessage } from "../helpers/api"
import { celebrate } from "../helpers/celebrate"
import { formatDate, timeAgo } from "../helpers/format"
import useAuth from "../stores/useAuth"
import { confirm } from "../stores/useConfirm"
import { socket } from "../socket/socket"
import { socketContext } from "../contexts/initialContext"
import { STATUSES, availableActions } from "../constants/ticket"
import { fadeUp, stagger } from "../constants/motion"
import Button from "../components/ui/Button"
import Avatar from "../components/ui/Avatar"
import Modal from "../components/ui/Modal"
import Skeleton from "../components/ui/Skeleton"
import { Select } from "../components/ui/Field"
import { PriorityBadge, StatusBadge, Tag, TicketId } from "../components/ui/Badge"
import { ErrorState } from "../components/ui/States"
import LiveDot from "../components/layout/LiveDot"
import AiSuggestion from "../components/ticket/AiSuggestion"
import CommentThread from "../components/ticket/CommentThread"
import TicketTimeline from "../components/ticket/TicketTimeline"
import StatusStepper from "../components/ticket/StatusStepper"
import StatusActionModal from "../components/ticket/StatusActionModal"

function Detail({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-sm">
      <dt className="flex items-center gap-2 text-slate-500">
        <Icon className="h-4 w-4 text-slate-400" /> {label}
      </dt>
      <dd className="text-right font-medium text-slate-800 dark:text-slate-200">{children}</dd>
    </div>
  )
}

function Person({ user, empty = "-" }) {
  if (!user) return <span className="font-normal text-slate-400">{empty}</span>
  return (
    <span className="inline-flex items-center gap-2">
      <Avatar user={user} size="xs" /> {user.username}
    </span>
  )
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading ticket">
      <Skeleton className="mb-4 h-4 w-24" />
      <Skeleton className="mb-3 h-6 w-48" />
      <Skeleton className="mb-8 h-9 w-2/3" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  )
}

export default function TicketDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useAuth((state) => state.user)
  const { isConnected } = useContext(socketContext)
  const [ticket, setTicket] = useState(null)
  const [technicians, setTechnicians] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState("")
  // status terakhir yang diketahui & aksi milik sendiri, supaya toast realtime tidak dobel
  const statusRef = useRef(null)
  const selfStatusRef = useRef(null)
  const deletingRef = useRef(false)
  const [pendingAction, setPendingAction] = useState(null)
  const [imageOpen, setImageOpen] = useState(false)

  const isAdmin = user.role === "admin"

  async function fetchTicket() {
    try {
      setLoading(true)
      setError("")
      const { data } = await api.get(`/tickets/${id}`)
      statusRef.current = data.data.status
      setTicket(data.data)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  async function fetchTechnicians() {
    try {
      const { data } = await api.get("/users/technicians")
      setTechnicians(data.data)
    } catch {
      setTechnicians([])
    }
  }

  useEffect(() => {
    fetchTicket()
  }, [id])

  useEffect(() => {
    if (isAdmin) fetchTechnicians()
  }, [isAdmin])

  // Realtime: join room tiket, ikut menerima komentar & perubahan status
  useEffect(() => {
    if (!isConnected) return

    function handleComment(comment) {
      setTicket((prev) =>
        prev && !prev.Comments.some((c) => c.id === comment.id)
          ? { ...prev, Comments: [...prev.Comments, comment] }
          : prev,
      )
    }
    function handleCommentDeleted({ id: commentId }) {
      setTicket((prev) => prev && { ...prev, Comments: prev.Comments.filter((c) => c.id !== commentId) })
    }
    function handleUpdated(updated) {
      if (statusRef.current !== updated.status && selfStatusRef.current !== updated.status) {
        toast.info(`Status changed to ${STATUSES[updated.status].label}`)
      }
      statusRef.current = updated.status
      setTicket(updated)
    }
    function handleDeleted() {
      if (deletingRef.current) return // dihapus sendiri, toast sudah dari handleDelete
      toast.info("This ticket was deleted")
      navigate("/tickets")
    }

    socket.emit("ticket:join", Number(id))
    socket.on("comment:new", handleComment)
    socket.on("comment:deleted", handleCommentDeleted)
    socket.on("ticket:updated", handleUpdated)
    socket.on("ticket:deleted", handleDeleted)

    return () => {
      socket.emit("ticket:leave", Number(id))
      socket.off("comment:new", handleComment)
      socket.off("comment:deleted", handleCommentDeleted)
      socket.off("ticket:updated", handleUpdated)
      socket.off("ticket:deleted", handleDeleted)
    }
  }, [id, isConnected])

  async function handleStatus(action, note) {
    try {
      setBusy(`status-${action.status}`)
      selfStatusRef.current = action.status
      const { data } = await api.patch(`/tickets/${id}/status`, { status: action.status, note })
      statusRef.current = data.data.status
      setTicket(data.data)
      setPendingAction(null)
      if (action.status === "closed") {
        celebrate()
        toast.success("Ticket closed", { description: "Thanks for confirming the fix!" })
      } else {
        toast.success(`Moved to ${STATUSES[action.status].label}`)
      }
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      selfStatusRef.current = null
      setBusy("")
    }
  }

  async function handleAssign(e) {
    const technicianId = e.target.value
    if (!technicianId) return
    try {
      setBusy("assign")
      const { data } = await api.patch(`/tickets/${id}/assign`, { technicianId: Number(technicianId) })
      setTicket(data.data)
      toast.success(`Assigned to ${data.data.technician.username}`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy("")
    }
  }

  async function handleDelete() {
    const ok = await confirm({
      title: "Delete this ticket?",
      description: "This cannot be undone.",
      confirmText: "Delete",
      danger: true,
    })
    if (!ok) return
    try {
      deletingRef.current = true
      await api.delete(`/tickets/${id}`)
      toast.success("Ticket deleted")
      navigate("/tickets")
    } catch (error) {
      deletingRef.current = false
      toast.error(errorMessage(error))
    }
  }

  if (loading) return <DetailSkeleton />
  if (error) return <ErrorState message={error} onRetry={fetchTicket} />

  const isReporter = ticket.userId === user.id
  const canEdit = isAdmin || (isReporter && ticket.status === "open")
  const actions = availableActions(ticket, user)

  return (
    <>
      <Button to="/tickets" variant="ghost" size="sm" icon={ArrowLeft} className="mb-3 -ml-2">
        All tickets
      </Button>

      {/* Header tiket */}
      <motion.div
        variants={stagger(0.06)}
        initial="hidden"
        animate="show"
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
      >
        <div className="min-w-0">
          <motion.div variants={fadeUp} className="mb-3 flex flex-wrap items-center gap-2">
            <TicketId id={ticket.id} />
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            {ticket.Category && <Tag>{ticket.Category.name}</Tag>}
            {isConnected && (
              <span className="flex items-center gap-1.5 text-xs font-medium text-lime-700 dark:text-lime-400">
                <LiveDot live /> Live
              </span>
            )}
          </motion.div>
          <motion.h1 variants={fadeUp} className="text-2xl font-bold tracking-tight text-balance wrap-anywhere sm:text-[28px]">
            {ticket.title}
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-1.5 text-sm text-slate-500">
            Opened by{" "}
            <span className="font-medium text-slate-700 dark:text-slate-300">{ticket.reporter?.username}</span> ·{" "}
            {timeAgo(ticket.createdAt)}
          </motion.p>
        </div>
        {canEdit && (
          <motion.div variants={fadeUp} className="flex shrink-0 gap-2">
            <Button to={`/tickets/${id}/edit`} variant="secondary" icon={Pencil}>
              Edit
            </Button>
            <Button variant="danger-ghost" icon={Trash2} onClick={handleDelete}>
              Delete
            </Button>
          </motion.div>
        )}
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div
          variants={stagger(0.08)}
          initial="hidden"
          animate="show"
          className="min-w-0 space-y-6 lg:col-span-2"
        >
          <motion.section variants={fadeUp} className="surface overflow-x-auto p-5 sm:p-6">
            <StatusStepper status={ticket.status} />
          </motion.section>

          <motion.section variants={fadeUp} className="surface p-5 sm:p-6">
            <h2 className="mb-3 text-sm font-semibold">Description</h2>
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap wrap-anywhere text-slate-700 dark:text-slate-300">
              {ticket.description}
            </p>
            {ticket.attachmentUrl && (
              <button
                type="button"
                onClick={() => setImageOpen(true)}
                className="focus-ring group relative mt-5 block overflow-hidden rounded-xl border border-slate-200 dark:border-white/10"
              >
                <img
                  src={ticket.attachmentUrl}
                  alt="Ticket attachment"
                  className="max-h-80 transition duration-500 group-hover:scale-[1.02]"
                />
                <span className="absolute top-3 right-3 rounded-lg bg-slate-900/70 p-1.5 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                  <Maximize2 className="h-4 w-4" />
                </span>
              </button>
            )}
          </motion.section>

          {ticket.aiSuggestion && (
            <motion.div variants={fadeUp}>
              <AiSuggestion suggestion={ticket.aiSuggestion} />
            </motion.div>
          )}

          <motion.div variants={fadeUp}>
            <CommentThread
              ticket={ticket}
              comments={ticket.Comments}
              currentUser={user}
              onAdded={(comment) =>
                setTicket((prev) =>
                  prev.Comments.some((c) => c.id === comment.id)
                    ? prev
                    : { ...prev, Comments: [...prev.Comments, comment] },
                )
              }
              onDeleted={(commentId) =>
                setTicket((prev) => ({ ...prev, Comments: prev.Comments.filter((c) => c.id !== commentId) }))
              }
            />
          </motion.div>
        </motion.div>

        <motion.aside variants={stagger(0.08)} initial="hidden" animate="show" className="space-y-6">
          <AnimatePresence>
            {ticket.status === "resolved" && isReporter && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="flex gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-4 text-sm text-emerald-800 dark:border-emerald-400/20 dark:from-emerald-500/10 dark:to-teal-500/5 dark:text-emerald-200"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <p>
                  The technician marked this as resolved. Please confirm it works, or reopen it if the problem is still
                  there.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {actions.length > 0 && (
            <motion.section variants={fadeUp} className="surface relative overflow-hidden p-5">
              <div className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-brand-400/15 blur-2xl" />
              <h2 className="relative mb-3 flex items-center gap-2 text-sm font-semibold">
                <Zap className="h-4 w-4 text-brand-500" /> Next step
              </h2>
              <div className="relative space-y-2">
                {actions.map((action) => (
                  <Button
                    key={`${action.status}-${action.label}`}
                    variant={action.variant}
                    className="w-full"
                    onClick={() => setPendingAction(action)}
                    disabled={Boolean(busy)}
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
            </motion.section>
          )}

          <motion.section variants={fadeUp} className="surface px-5 py-2">
            <dl className="divide-y divide-slate-100 dark:divide-white/5">
              <Detail icon={UserCog} label="Reporter">
                <Person user={ticket.reporter} />
              </Detail>
              {ticket.reporter?.department && (
                <Detail icon={Building2} label="Department">
                  {ticket.reporter.department}
                </Detail>
              )}
              {isAdmin && ticket.status !== "closed" ? (
                <div className="py-3">
                  <Select
                    label="Technician"
                    value={ticket.technicianId || ""}
                    onChange={handleAssign}
                    disabled={busy === "assign"}
                  >
                    <option value="">Unassigned</option>
                    {technicians.map((tech) => (
                      <option key={tech.id} value={tech.id}>
                        {tech.username} ({tech.activeTickets} active)
                      </option>
                    ))}
                  </Select>
                </div>
              ) : (
                <Detail icon={UserCog} label="Technician">
                  <Person user={ticket.technician} empty="Waiting for assignment" />
                </Detail>
              )}
              <Detail icon={CalendarClock} label="Created">
                {formatDate(ticket.createdAt)}
              </Detail>
              {ticket.resolvedAt && (
                <Detail icon={CheckCircle2} label="Resolved">
                  {formatDate(ticket.resolvedAt)}
                </Detail>
              )}
              {ticket.closedAt && (
                <Detail icon={CheckCircle2} label="Closed">
                  {formatDate(ticket.closedAt)}
                </Detail>
              )}
            </dl>
          </motion.section>

          <motion.section variants={fadeUp} className="surface p-5">
            <h2 className="mb-5 flex items-center gap-2 text-sm font-semibold">
              <History className="h-4 w-4 text-slate-400" /> Activity
            </h2>
            <TicketTimeline logs={ticket.TicketLogs} />
          </motion.section>
        </motion.aside>
      </div>

      <StatusActionModal
        ticket={ticket}
        action={pendingAction}
        onClose={() => setPendingAction(null)}
        onConfirm={handleStatus}
        busy={Boolean(busy)}
      />

      {ticket.attachmentUrl && (
        <Modal open={imageOpen} onClose={() => setImageOpen(false)} size="lg">
          <img
            src={ticket.attachmentUrl}
            alt="Ticket attachment, full size"
            className="mx-auto max-h-[75vh] rounded-lg"
          />
        </Modal>
      )}
    </>
  )
}
