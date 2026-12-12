import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { AnimatePresence, motion } from "motion/react"
import { ArrowUpRight, Columns3, List, Paperclip, Plus, Search, SlidersHorizontal, Ticket, X } from "lucide-react"
import api, { errorMessage } from "../helpers/api"
import { timeAgo } from "../helpers/format"
import useAuth from "../stores/useAuth"
import useCategories from "../stores/useCategories"
import { PRIORITIES, STATUSES } from "../constants/ticket"
import { fadeUp, spring, stagger } from "../constants/motion"
import PageHeader from "../components/layout/PageHeader"
import Pagination from "../components/layout/Pagination"
import Button from "../components/ui/Button"
import Avatar from "../components/ui/Avatar"
import Segmented from "../components/ui/Segmented"
import Skeleton, { SkeletonRows } from "../components/ui/Skeleton"
import { PriorityBadge, StatusBadge, TicketId } from "../components/ui/Badge"
import { EmptyState, ErrorState } from "../components/ui/States"
import TicketCard from "../components/ticket/TicketCard"
import TicketBoard from "../components/ticket/TicketBoard"

const FILTER_KEYS = ["search", "status", "priority", "categoryId", "technicianId", "sort", "page"]
const TITLE_BY_ROLE = { user: "My tickets", technician: "My assigned tickets", admin: "All tickets" }

function BoardSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading board">
      {[1, 2, 3, 4].map((col) => (
        <div key={col} className="space-y-2.5 rounded-2xl bg-slate-100/70 p-2.5 dark:bg-white/[0.025]">
          <Skeleton className="mx-1.5 my-2 h-4 w-24" />
          {[1, 2].map((card) => (
            <div key={card} className="surface space-y-3 p-4">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-2/3" />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function FilterSelect({ label, value, onChange, children }) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        className={`focus-ring h-9 cursor-pointer appearance-none rounded-xl border bg-white pr-8 pl-3 text-sm font-medium transition dark:bg-white/[0.03] ${
          value
            ? "border-brand-300 text-brand-700 dark:border-brand-400/40 dark:text-brand-300"
            : "border-slate-200 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:text-slate-300"
        }`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
      <SlidersHorizontal className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </label>
  )
}

export default function TicketList() {
  const navigate = useNavigate()
  const user = useAuth((state) => state.user)
  const categories = useCategories((state) => state.categories)
  const fetchCategories = useCategories((state) => state.fetchCategories)
  const [searchParams, setSearchParams] = useSearchParams()
  const [result, setResult] = useState({ data: [], page: 1, totalPages: 0, totalItems: 0 })
  const [technicians, setTechnicians] = useState([])
  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const isAdmin = user.role === "admin"
  const view = searchParams.get("view") === "board" ? "board" : "list"
  // Filter disimpan di URL supaya bisa di-refresh / dibagikan
  const params = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) || ""]))
  const hasFilter = ["search", "status", "priority", "categoryId", "technicianId"].some((key) => params[key])

  async function fetchTickets() {
    try {
      setLoading(true)
      setError("")
      const query = Object.fromEntries(Object.entries(params).filter(([, value]) => value))
      // papan kanban: semua status sekaligus, tanpa halaman
      if (view === "board") {
        delete query.status
        delete query.page
      }
      const { data } = await api.get("/tickets", { params: { ...query, limit: view === "board" ? 100 : 10 } })
      setResult(data)
      // halaman di luar jangkauan (mis. ?page=999) → pindah ke halaman terakhir
      if (!data.data.length && data.totalPages && data.page > data.totalPages) {
        updateParams({ page: String(data.totalPages) })
      }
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
    fetchTickets()
  }, [searchParams])

  useEffect(() => {
    fetchCategories()
    if (isAdmin) fetchTechnicians()
  }, [isAdmin])

  // pencarian otomatis setelah berhenti mengetik
  useEffect(() => {
    const keyword = searchInput.trim()
    if (keyword === (searchParams.get("search") || "")) return
    const timer = setTimeout(() => updateParams({ search: keyword }), 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  function updateParams(changes) {
    const next = new URLSearchParams(searchParams)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!("page" in changes)) next.delete("page") // filter berubah → kembali ke halaman 1
    setSearchParams(next)
  }

  function handleReset() {
    setSearchInput("")
    setSearchParams(view === "board" ? { view: "board" } : {})
  }

  // dipanggil papan kanban setelah kartu dipindah (optimistis / hasil server)
  function handleTicketChange(ticket) {
    setResult((prev) => ({ ...prev, data: prev.data.map((t) => (t.id === ticket.id ? { ...t, ...ticket } : t)) }))
  }

  const statusTabs = [
    { value: "", label: "All" },
    ...Object.entries(STATUSES).map(([value, { label }]) => ({ value, label })),
  ]

  return (
    <>
      <PageHeader
        eyebrow="Tickets"
        title={TITLE_BY_ROLE[user.role]}
        description={
          view === "board"
            ? "Drag a card to another column to move it along."
            : "Search, filter and track the progress of IT tickets."
        }
        actions={
          <>
            <Segmented
              id="ticket-view"
              value={view}
              onChange={(value) => updateParams({ view: value === "board" ? "board" : "" })}
              options={[
                { value: "list", label: "List", icon: List },
                { value: "board", label: "Board", icon: Columns3 },
              ]}
            />
            <Button to="/tickets/new" icon={Plus}>
              New ticket
            </Button>
          </>
        }
      />

      {/* Toolbar filter */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" className="mb-5 space-y-3">
        {view === "list" && (
          <div className="scrollbar-thin -mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
            {statusTabs.map((tab) => {
              const active = params.status === tab.value
              return (
                <button
                  key={tab.value || "all"}
                  type="button"
                  onClick={() => updateParams({ status: tab.value })}
                  className={`focus-ring relative shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "text-white"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="status-tab"
                      transition={spring}
                      className="absolute inset-0 rounded-full bg-slate-900 dark:bg-brand-600"
                    />
                  )}
                  <span className="relative flex items-center gap-1.5">
                    {tab.value && <span className={`h-1.5 w-1.5 rounded-full ${STATUSES[tab.value].dot}`} />}
                    {tab.label}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="field h-9 py-0 pl-9"
              placeholder="Search title or description…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search tickets"
            />
          </div>
          <FilterSelect
            label="Priority"
            value={params.priority}
            onChange={(value) => updateParams({ priority: value })}
          >
            <option value="">Any priority</option>
            {Object.entries(PRIORITIES).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            label="Category"
            value={params.categoryId}
            onChange={(value) => updateParams({ categoryId: value })}
          >
            <option value="">Any category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </FilterSelect>
          {isAdmin && (
            <FilterSelect
              label="Technician"
              value={params.technicianId}
              onChange={(value) => updateParams({ technicianId: value })}
            >
              <option value="">Any technician</option>
              <option value="unassigned">Unassigned</option>
              {technicians.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {tech.username}
                </option>
              ))}
            </FilterSelect>
          )}
          {view === "list" && (
            <FilterSelect label="Sort" value={params.sort} onChange={(value) => updateParams({ sort: value })}>
              <option value="">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="priority">Highest priority</option>
            </FilterSelect>
          )}
          <AnimatePresence>
            {hasFilter && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <Button variant="ghost" size="sm" icon={X} onClick={handleReset}>
                  Reset
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {loading ? (
        view === "board" ? (
          <BoardSkeleton />
        ) : (
          <SkeletonRows rows={6} />
        )
      ) : error ? (
        <ErrorState message={error} onRetry={fetchTickets} />
      ) : result.data.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title={hasFilter ? "No tickets match your filters" : "No tickets yet"}
          description={
            hasFilter
              ? "Try a different keyword or reset the filters."
              : "When something breaks, create a ticket and we'll take it from there."
          }
          action={
            hasFilter ? (
              <Button variant="secondary" onClick={handleReset}>
                Reset filters
              </Button>
            ) : (
              <Button to="/tickets/new" icon={Plus}>
                New ticket
              </Button>
            )
          }
        />
      ) : view === "board" ? (
        <TicketBoard tickets={result.data} onTicketChange={handleTicketChange} />
      ) : (
        <>
          {/* Desktop: tabel */}
          <div className="surface hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-xs text-slate-500 dark:border-white/5">
                <tr>
                  <th className="py-3 pr-4 pl-5 font-medium">Ticket</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">{user.role === "user" ? "Technician" : "Reporter"}</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <motion.tbody variants={stagger(0.035)} initial="hidden" animate="show" key={searchParams.toString()}>
                {result.data.map((ticket) => {
                  const person = user.role === "user" ? ticket.technician : ticket.reporter
                  return (
                    <motion.tr
                      key={ticket.id}
                      variants={fadeUp}
                      tabIndex={0}
                      onClick={() => navigate(`/tickets/${ticket.id}`)}
                      onKeyDown={(e) => e.key === "Enter" && navigate(`/tickets/${ticket.id}`)}
                      className="group cursor-pointer border-b border-slate-50 transition-colors last:border-0 hover:bg-brand-50/40 focus:bg-brand-50/40 focus:outline-none dark:border-white/[0.03] dark:hover:bg-white/[0.03] dark:focus:bg-white/[0.03]"
                    >
                      <td className="py-3.5 pr-4 pl-5">
                        <div className="flex items-center gap-3">
                          <TicketId id={ticket.id} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 group-hover:text-brand-700 dark:text-slate-100 dark:group-hover:text-brand-300">
                              {ticket.title}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                              {ticket.Category?.name}
                              {ticket.attachmentUrl && <Paperclip className="h-3 w-3" aria-label="Has attachment" />}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={ticket.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={ticket.priority} />
                      </td>
                      <td className="px-4 py-3.5">
                        {person ? (
                          <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                            <Avatar user={person} size="xs" /> {person.username}
                          </span>
                        ) : (
                          <span className="rounded-md border border-dashed border-slate-300 px-2 py-0.5 text-xs text-slate-400 dark:border-white/15">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-slate-500">{timeAgo(ticket.createdAt)}</td>
                      <td className="pr-4">
                        <ArrowUpRight className="h-4 w-4 text-slate-300 opacity-0 transition group-hover:opacity-100" />
                      </td>
                    </motion.tr>
                  )
                })}
              </motion.tbody>
            </table>
          </div>

          {/* Mobile: kartu */}
          <motion.ul variants={stagger(0.05)} initial="hidden" animate="show" className="space-y-3 md:hidden">
            {result.data.map((ticket) => (
              <motion.li key={ticket.id} variants={fadeUp}>
                <TicketCard ticket={ticket} />
              </motion.li>
            ))}
          </motion.ul>

          <Pagination {...result} onChange={(page) => updateParams({ page: String(page) })} />
        </>
      )}
    </>
  )
}
