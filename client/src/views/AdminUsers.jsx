import { useEffect, useState } from "react"
import { useSearchParams } from "react-router"
import { motion } from "motion/react"
import { ChevronDown, Search, ShieldCheck, Users, Wrench } from "lucide-react"
import { toast } from "sonner"
import api, { errorMessage } from "../helpers/api"
import { formatDate } from "../helpers/format"
import useAuth from "../stores/useAuth"
import { confirm } from "../stores/useConfirm"
import { ROLES } from "../constants/ticket"
import { fadeUp, stagger } from "../constants/motion"
import PageHeader from "../components/layout/PageHeader"
import Pagination from "../components/layout/Pagination"
import Avatar from "../components/ui/Avatar"
import Segmented from "../components/ui/Segmented"
import { SkeletonRows } from "../components/ui/Skeleton"
import { EmptyState, ErrorState } from "../components/ui/States"

const ROLE_STYLE = {
  user: { icon: Users, className: "bg-slate-100 text-slate-700 dark:bg-white/5 dark:text-slate-300" },
  technician: { icon: Wrench, className: "bg-brand-50 text-brand-700 dark:bg-brand-400/10 dark:text-brand-300" },
  admin: { icon: ShieldCheck, className: "bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300" },
}

// Pil role yang sekaligus menjadi <select>
function RolePicker({ user, disabled, onChange }) {
  const { icon: Icon, className } = ROLE_STYLE[user.role]
  return (
    <label
      className={`relative inline-flex items-center gap-1.5 rounded-full py-1 pr-7 pl-2.5 text-xs font-semibold ${className} ${disabled ? "opacity-70" : "cursor-pointer"}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {ROLES[user.role]}
      {!disabled && <ChevronDown className="absolute right-2 h-3.5 w-3.5 opacity-60" />}
      <select
        className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-default"
        value={user.role}
        disabled={disabled}
        onChange={(e) => onChange(user, e.target.value)}
        aria-label={`Role of ${user.username}`}
      >
        {Object.entries(ROLES).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  )
}

export default function AdminUsers() {
  const me = useAuth((state) => state.user)
  const [searchParams, setSearchParams] = useSearchParams()
  const [result, setResult] = useState({ data: [], page: 1, totalPages: 0, totalItems: 0 })
  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [savingId, setSavingId] = useState(null)

  const search = searchParams.get("search") || ""
  const role = searchParams.get("role") || ""
  const page = searchParams.get("page") || "1"

  async function fetchUsers() {
    try {
      setLoading(true)
      setError("")
      const { data } = await api.get("/users", { params: { search, role, page, limit: 10 } })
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

  useEffect(() => {
    fetchUsers()
  }, [searchParams])

  // pencarian otomatis setelah berhenti mengetik
  useEffect(() => {
    const keyword = searchInput.trim()
    if (keyword === search) return
    const timer = setTimeout(() => updateParams({ search: keyword }), 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  function updateParams(changes) {
    const next = new URLSearchParams(searchParams)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!("page" in changes)) next.delete("page")
    setSearchParams(next)
  }

  async function handleRoleChange(user, newRole) {
    const ok = await confirm({
      title: `Change ${user.username}'s role?`,
      description: `${ROLES[user.role]} → ${ROLES[newRole]}`,
      confirmText: "Change role",
    })
    if (!ok) return
    try {
      setSavingId(user.id)
      const { data } = await api.patch(`/users/${user.id}/role`, { role: newRole })
      setResult((prev) => ({ ...prev, data: prev.data.map((u) => (u.id === user.id ? data.data : u)) }))
      toast.success(`${user.username} is now ${ROLES[newRole]}`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSavingId(null)
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Users"
        description="Manage employees, technicians and admins. Click a role to change it."
      />

      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="show"
        className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            className="field h-10 py-0 pl-9"
            placeholder="Search name or email…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search users"
          />
        </div>
        <div className="overflow-x-auto">
          <Segmented
            id="role-filter"
            value={role}
            onChange={(value) => updateParams({ role: value })}
            options={[
              { value: "", label: "All" },
              ...Object.entries(ROLES).map(([value, label]) => ({ value, label })),
            ]}
          />
        </div>
      </motion.div>

      {loading ? (
        <SkeletonRows rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchUsers} />
      ) : result.data.length === 0 ? (
        <EmptyState icon={Users} title="No users found" description="Try another keyword or role." />
      ) : (
        <>
          <div className="surface overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-100 text-xs text-slate-500 dark:border-white/5">
                <tr>
                  <th className="py-3 pr-4 pl-5 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Department</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                </tr>
              </thead>
              <motion.tbody key={searchParams.toString()} variants={stagger(0.035)} initial="hidden" animate="show">
                {result.data.map((user) => (
                  <motion.tr
                    key={user.id}
                    variants={fadeUp}
                    className="border-b border-slate-50 transition-colors last:border-0 hover:bg-slate-50/70 dark:border-white/[0.03] dark:hover:bg-white/[0.02]"
                  >
                    <td className="py-3 pr-4 pl-5">
                      <div className="flex items-center gap-3">
                        <Avatar user={user} size="sm" />
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {user.username}
                            {user.id === me.id && (
                              <span className="ml-1.5 rounded bg-lime-100 px-1.5 py-0.5 text-[10px] font-semibold text-lime-800 dark:bg-lime-400/15 dark:text-lime-300">
                                You
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{user.department || "-"}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3">
                      <RolePicker
                        user={user}
                        disabled={user.id === me.id || savingId === user.id}
                        onChange={handleRoleChange}
                      />
                    </td>
                  </motion.tr>
                ))}
              </motion.tbody>
            </table>
          </div>
          <Pagination {...result} onChange={(next) => updateParams({ page: String(next) })} />
        </>
      )}
    </>
  )
}
