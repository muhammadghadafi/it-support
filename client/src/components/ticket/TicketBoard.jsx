import { useState } from "react"
import { useNavigate } from "react-router"
import {
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import { motion } from "motion/react"
import { toast } from "sonner"
import api, { errorMessage } from "../../helpers/api"
import { celebrate } from "../../helpers/celebrate"
import { STATUSES, canTransition } from "../../constants/ticket"
import useAuth from "../../stores/useAuth"
import TicketCard from "./TicketCard"

function DraggableCard({ ticket }) {
  const navigate = useNavigate()
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: ticket.id, data: { ticket } })
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={() => navigate(`/tickets/${ticket.id}`)}
      onKeyDown={(e) => e.key === "Enter" && navigate(`/tickets/${ticket.id}`)}
      className={`cursor-grab touch-manipulation select-none [-webkit-touch-callout:none] active:cursor-grabbing ${isDragging ? "opacity-30" : ""}`}
      aria-label={`Ticket ${ticket.id}: ${ticket.title}. Drag to change status.`}
    >
      <motion.div
        layout
        layoutId={`board-${ticket.id}`}
        whileHover={{ y: -2 }}
        transition={{ type: "spring", stiffness: 400, damping: 32 }}
      >
        <TicketCard ticket={ticket} showStatus={false} asLink={false} />
      </motion.div>
    </div>
  )
}

function Column({ status, tickets, activeTicket, allowed }) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  const { label, icon: Icon, dot } = STATUSES[status]
  const dragging = Boolean(activeTicket) && activeTicket.status !== status

  let state = "border-transparent"
  if (dragging && allowed)
    state = isOver
      ? "border-brand-400 bg-brand-50/70 dark:bg-brand-400/10"
      : "border-dashed border-brand-300/70 dark:border-brand-400/30"
  if (dragging && !allowed)
    state = isOver ? "border-rose-300 bg-rose-50/60 dark:bg-rose-500/5" : "border-transparent opacity-60"

  return (
    <section
      ref={setNodeRef}
      className={`flex w-[78vw] max-w-[300px] shrink-0 snap-start flex-col rounded-2xl border-2 bg-slate-100/70 p-2.5 transition-all duration-200 sm:w-auto sm:max-w-none dark:bg-white/[0.025] ${state}`}
      aria-label={`${label} column`}
    >
      <header className="flex items-center gap-2 px-1.5 pt-1 pb-3">
        <span className={`h-2 w-2 rounded-full ${dot}`} />
        <Icon className="h-4 w-4 text-slate-400" />
        <h2 className="text-sm font-semibold">{label}</h2>
        <motion.span
          key={tickets.length}
          initial={{ scale: 1.4 }}
          animate={{ scale: 1 }}
          className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-500 shadow-xs dark:bg-white/10 dark:text-slate-300"
        >
          {tickets.length}
        </motion.span>
      </header>
      <div className="scrollbar-thin flex max-h-[62vh] min-h-24 flex-col gap-2.5 overflow-y-auto p-0.5">
        {tickets.map((ticket) => (
          <DraggableCard key={ticket.id} ticket={ticket} />
        ))}
        {tickets.length === 0 && (
          <p className="rounded-xl border-2 border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-white/10">
            {dragging && allowed ? "Drop here" : "No tickets"}
          </p>
        )}
      </div>
    </section>
  )
}

// Kolom tujuan = kolom di bawah jari/kursor; kalau di celah antar kolom, pakai irisan kartu
function collisionDetection(args) {
  const hits = pointerWithin(args)
  return hits.length ? hits : rectIntersection(args)
}

// Kanban: geser kartu antar kolom untuk mengubah status (mengikuti aturan alur status server)
export default function TicketBoard({ tickets, onTicketChange }) {
  const user = useAuth((state) => state.user)
  const [activeTicket, setActiveTicket] = useState(null)
  // Mouse: geser 6px. Sentuh: tahan sebentar, supaya swipe & scroll di HP tetap jalan
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  )

  function handleDragStart({ active, activatorEvent }) {
    setActiveTicket(active.data.current.ticket)
    if (activatorEvent?.type === "touchstart") navigator.vibrate?.(12)
  }

  async function handleDragEnd({ active, over }) {
    const ticket = active.data.current.ticket
    setActiveTicket(null)
    if (!over || over.id === ticket.status) return

    const toStatus = over.id
    if (!canTransition(ticket, user, toStatus)) {
      const reason =
        ticket.status === "open" && toStatus === "in_progress" && !ticket.technicianId
          ? "Assign a technician first."
          : `Your role can't move a ${STATUSES[ticket.status].label} ticket to ${STATUSES[toStatus].label}.`
      toast.error("Move not allowed", { description: reason })
      return
    }

    // update optimistis, dikembalikan kalau server menolak
    onTicketChange({ ...ticket, status: toStatus })
    try {
      const { data } = await api.patch(`/tickets/${ticket.id}/status`, { status: toStatus })
      onTicketChange(data.data)
      toast.success(`#${ticket.id} moved to ${STATUSES[toStatus].label}`)
      if (toStatus === "closed") celebrate()
    } catch (error) {
      onTicketChange(ticket)
      toast.error(errorMessage(error))
    }
  }

  const columns = Object.keys(STATUSES)

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      // auto-scroll bawaan terlalu cepat untuk layar HP (kolom ikut terlewat)
      autoScroll={{ acceleration: 3 }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTicket(null)}
      // posisi kolom diukur ulang selama drag, karena papan ikut auto-scroll ke samping
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
    >
      <div
        className={`-mx-4 flex gap-3 ${activeTicket ? "" : "snap-x"} overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4`}
      >
        {columns.map((status) => (
          <Column
            key={status}
            status={status}
            tickets={tickets.filter((t) => t.status === status)}
            activeTicket={activeTicket}
            allowed={activeTicket ? canTransition(activeTicket, user, status) : false}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}>
        {activeTicket && <TicketCard ticket={activeTicket} showStatus={false} asLink={false} dragging />}
      </DragOverlay>
    </DndContext>
  )
}
