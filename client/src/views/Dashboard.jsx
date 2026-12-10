import { useContext, useEffect, useState } from "react"
import { Link } from "react-router"
import { motion } from "motion/react"
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Gauge,
  Inbox,
  Layers,
  Plus,
  Ticket,
  TrendingUp,
  Users,
  UserX,
} from "lucide-react"
import api, { errorMessage } from "../helpers/api"
import { formatHours, timeAgo } from "../helpers/format"
import useAuth from "../stores/useAuth"
import { PRIORITIES, STATUSES } from "../constants/ticket"
import { fadeUp, stagger } from "../constants/motion"
import PageHeader from "../components/layout/PageHeader"
import Button from "../components/ui/Button"
import Card, { CardHeader } from "../components/ui/Card"
import { PriorityBadge, StatusBadge, TicketId } from "../components/ui/Badge"
import Avatar from "../components/ui/Avatar"
import Skeleton from "../components/ui/Skeleton"
import { EmptyState, ErrorState } from "../components/ui/States"
import StatTile from "../components/dashboard/StatTile"
import { ChartCard, HorizontalBars, TrendArea, WorkloadBars } from "../components/dashboard/Charts"
import { themeContext } from "../contexts/initialContext"
import { CHART_COLORS } from "../constants/chart"

const dayLabel = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric" })

function greeting() {
  const hour = new Date().getHours()
  if (hour < 11) return "Good morning"
  if (hour < 15) return "Good afternoon"
  if (hour < 19) return "Good evening"
  return "Working late"
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard">
      <Skeleton className="mb-2 h-4 w-28" />
      <Skeleton className="mb-8 h-8 w-64" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="surface space-y-3 p-5">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {[1, 2].map((i) => (
          <div key={i} className="surface p-5">
            <Skeleton className="mb-6 h-4 w-40" />
            <Skeleton className="h-52 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

function RecentTickets({ tickets, showReporter }) {
  if (tickets.length === 0) return <p className="px-5 py-10 text-center text-sm text-slate-500">No tickets yet.</p>
  return (
    <motion.ul variants={stagger(0.05)} initial="hidden" animate="show" className="p-2">
      {tickets.map((ticket) => (
        <motion.li key={ticket.id} variants={fadeUp}>
          <Link
            to={`/tickets/${ticket.id}`}
            className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-50 dark:hover:bg-white/[0.04]"
          >
            {showReporter ? <Avatar user={ticket.reporter} size="sm" /> : <TicketId id={ticket.id} />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900 group-hover:text-brand-700 dark:text-slate-100 dark:group-hover:text-brand-300">
                {ticket.title}
              </p>
              <p className="text-xs text-slate-500">
                {showReporter && `#${ticket.id} · ${ticket.reporter?.username} · `}
                {timeAgo(ticket.createdAt)}
              </p>
            </div>
            <div className="hidden shrink-0 items-center gap-2 sm:flex">
              <PriorityBadge priority={ticket.priority} showLabel={false} />
              <StatusBadge status={ticket.status} />
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
          </Link>
        </motion.li>
      ))}
    </motion.ul>
  )
}

// Dashboard karyawan: ringkasan tiket miliknya
function EmployeeDashboard({ user }) {
  const [counts, setCounts] = useState({})
  const [recent, setRecent] = useState([])
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  async function fetchSummary() {
    try {
      setLoading(true)
      setError("")
      const statusKeys = Object.keys(STATUSES)
      const [byStatus, latest, kb] = await Promise.all([
        Promise.all(statusKeys.map((status) => api.get("/tickets", { params: { status, limit: 1 } }))),
        api.get("/tickets", { params: { limit: 5 } }),
        api.get("/articles", { params: { limit: 4 } }),
      ])
      setCounts(Object.fromEntries(statusKeys.map((status, i) => [status, byStatus[i].data.totalItems])))
      setRecent(latest.data.data)
      setArticles(kb.data.data)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSummary()
  }, [])

  if (loading) return <DashboardSkeleton />
  if (error) return <ErrorState message={error} onRetry={fetchSummary} />

  const waiting = counts.resolved || 0

  return (
    <>
      <PageHeader
        eyebrow={greeting()}
        title={`Hi, ${user.username.split(" ")[0]} 👋`}
        description="Something not working? Report it and follow the fix live, right here."
        actions={
          <Button to="/tickets/new" icon={Plus}>
            Report an issue
          </Button>
        }
      />

      {waiting > 0 && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <Link
            to="/tickets?status=resolved"
            className="group flex items-center gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 px-4 py-3 text-sm text-emerald-800 transition hover:shadow-md dark:border-emerald-400/20 dark:from-emerald-500/10 dark:to-teal-500/5 dark:text-emerald-200"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <span className="flex-1">
              <b>{waiting}</b> ticket{waiting > 1 ? "s were" : " was"} resolved. Please confirm the fix and close{" "}
              {waiting > 1 ? "them" : "it"}.
            </span>
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
        </motion.div>
      )}

      <motion.div
        variants={stagger(0.07)}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <StatTile label="Open" value={counts.open} hint="Waiting for a technician" icon={Inbox} tone="brand" />
        <StatTile label="In progress" value={counts.in_progress} hint="Being worked on" icon={Activity} tone="amber" />
        <StatTile
          label="Resolved"
          value={counts.resolved}
          hint="Waiting for your confirmation"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatTile label="Closed" value={counts.closed} hint="All done" icon={Ticket} tone="slate" />
      </motion.div>

      <motion.div variants={stagger(0.08)} initial="hidden" animate="show" className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="My recent tickets"
            icon={Ticket}
            actions={
              <Button to="/tickets" variant="ghost" size="sm">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            }
          />
          {recent.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Ticket}
                compact
                title="No tickets yet"
                description="Everything running smoothly? When something breaks, report it here."
              />
            </div>
          ) : (
            <RecentTickets tickets={recent} />
          )}
        </Card>

        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-brand-400/15 blur-2xl" />
          <CardHeader
            title="Try fixing it yourself"
            description="Quick guides from IT"
            icon={BookOpen}
            actions={
              <Button to="/kb" variant="ghost" size="sm">
                Browse
              </Button>
            }
          />
          {articles.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No articles yet.</p>
          ) : (
            <ul className="space-y-1 p-2">
              {articles.map((article, i) => (
                <li key={article.id}>
                  <Link
                    to={`/kb/${article.id}`}
                    className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 font-mono text-xs font-semibold text-brand-700 dark:bg-brand-400/10 dark:text-brand-300">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1 font-medium text-slate-700 group-hover:text-brand-700 dark:text-slate-300 dark:group-hover:text-brand-300">
                      {article.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </motion.div>
    </>
  )
}

// Dashboard teknisi & admin: statistik dari /dashboard/stats
function StaffDashboard({ user }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const { resolved } = useContext(themeContext)
  const colors = CHART_COLORS[resolved] || CHART_COLORS.light
  const isAdmin = user.role === "admin"

  async function fetchStats() {
    try {
      setLoading(true)
      setError("")
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const { data } = await api.get("/dashboard/stats", { params: { tz } })
      setStats(data.data)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  if (loading) return <DashboardSkeleton />
  if (error) return <ErrorState message={error} onRetry={fetchStats} />

  const statusData = Object.entries(stats.byStatus).map(([key, count]) => ({ name: STATUSES[key].label, count }))
  const priorityData = Object.entries(stats.byPriority).map(([key, count]) => ({ name: PRIORITIES[key].label, count }))
  const categoryData = [...stats.byCategory].sort((a, b) => b.count - a.count)
  const trendTotal = stats.trend.reduce((sum, day) => sum + day.created, 0)

  return (
    <>
      <PageHeader
        eyebrow={`${greeting()}, ${user.username.split(" ")[0]}`}
        title={isAdmin ? "Helpdesk overview" : "My workload"}
        description={
          isAdmin
            ? "Everything happening across the company, live."
            : "Tickets assigned to you, and how they're moving."
        }
        actions={
          <>
            <Button to="/tickets?view=board" variant="secondary" icon={Layers}>
              Open board
            </Button>
            <Button
              to={isAdmin ? "/tickets?technicianId=unassigned" : "/tickets?status=open"}
              icon={isAdmin ? UserX : Ticket}
            >
              {isAdmin ? "Assign tickets" : "My open tickets"}
            </Button>
          </>
        }
      />

      <motion.div
        variants={stagger(0.07)}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <StatTile label="Total tickets" value={stats.total} icon={Ticket} tone="brand" />
        <StatTile label="Active" value={stats.active} hint="Open + in progress" icon={Activity} tone="amber" />
        {isAdmin ? (
          <StatTile label="Unassigned" value={stats.unassigned} hint="Need a technician" icon={UserX} tone="rose" />
        ) : (
          <StatTile
            label="Resolved"
            value={stats.byStatus.resolved + stats.byStatus.closed}
            hint="Resolved + closed"
            icon={CheckCircle2}
            tone="emerald"
          />
        )}
        <StatTile
          label="Avg. resolution"
          display={formatHours(stats.avgResolutionHours)}
          hint="Created → resolved"
          icon={Clock}
          tone="violet"
        />
      </motion.div>

      <motion.div variants={stagger(0.08)} initial="hidden" animate="show" className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="New tickets, last 7 days"
          description={`${trendTotal} tickets created`}
          icon={TrendingUp}
          columns={[
            { key: "day", label: "Day" },
            { key: "created", label: "New tickets", numeric: true },
          ]}
          rows={stats.trend.map((day) => ({ day: dayLabel(day.date), created: day.created }))}
        >
          <TrendArea data={stats.trend} labelFormatter={dayLabel} />
        </ChartCard>

        <ChartCard
          title="Tickets by status"
          icon={Gauge}
          columns={[
            { key: "name", label: "Status" },
            { key: "count", label: "Tickets", numeric: true },
          ]}
          rows={statusData}
        >
          <HorizontalBars data={statusData} />
        </ChartCard>

        <ChartCard
          title="Tickets by category"
          icon={BarChart3}
          columns={[
            { key: "name", label: "Category" },
            { key: "count", label: "Tickets", numeric: true },
          ]}
          rows={categoryData}
        >
          <HorizontalBars data={categoryData} />
        </ChartCard>

        <ChartCard
          title="Tickets by priority"
          icon={Layers}
          columns={[
            { key: "name", label: "Priority" },
            { key: "count", label: "Tickets", numeric: true },
          ]}
          rows={priorityData}
        >
          <HorizontalBars data={priorityData} />
        </ChartCard>

        {isAdmin && stats.workload.length > 0 && (
          <ChartCard
            title="Technician workload"
            icon={Users}
            columns={[
              { key: "username", label: "Technician" },
              { key: "active", label: "Active", numeric: true },
              { key: "done", label: "Resolved / closed", numeric: true },
            ]}
            rows={stats.workload}
            legend={[
              { label: "Active", color: colors.primary },
              { label: "Resolved / closed", color: colors.secondary },
            ]}
          >
            <WorkloadBars data={stats.workload} />
          </ChartCard>
        )}

        <Card>
          <CardHeader
            title="Latest tickets"
            icon={Inbox}
            actions={
              <Button to="/tickets" variant="ghost" size="sm">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            }
          />
          <RecentTickets tickets={stats.recent} showReporter />
        </Card>
      </motion.div>
    </>
  )
}

export default function Dashboard() {
  const user = useAuth((state) => state.user)
  return user.role === "user" ? <EmployeeDashboard user={user} /> : <StaffDashboard user={user} />
}
