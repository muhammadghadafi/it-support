import { useContext } from "react"
import { NavLink } from "react-router"
import { motion } from "motion/react"
import { LogOut, Plus } from "lucide-react"
import useAuth from "../../stores/useAuth"
import { socketContext } from "../../contexts/initialContext"
import { navFor } from "../../constants/nav"
import { ROLES } from "../../constants/ticket"
import { spring } from "../../constants/motion"
import Avatar from "../ui/Avatar"
import Logo from "./Logo"
import LiveDot from "./LiveDot"

export default function Sidebar({ onLogout, onNavigate }) {
  const user = useAuth((state) => state.user)
  const { isConnected } = useContext(socketContext)

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-ink-950 text-slate-400">
      {/* cahaya brand di pojok atas */}
      <div className="pointer-events-none absolute -top-24 -left-20 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_40%)]" />

      <div className="relative flex h-16 items-center px-5 text-white">
        <Logo />
      </div>

      <div className="relative px-3 pt-2">
        <NavLink
          to="/tickets/new"
          onClick={onNavigate}
          className="focus-ring group flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm font-semibold text-white transition hover:border-brand-400/40 hover:bg-brand-500/10"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-500 text-white transition group-hover:rotate-90">
            <Plus className="h-4 w-4" />
          </span>
          Report an issue
        </NavLink>
      </div>

      <nav className="relative flex-1 space-y-1 px-3 py-5" aria-label="Main">
        <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">Workspace</p>
        {navFor(user?.role).map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate} className="focus-ring relative block rounded-xl">
            {({ isActive }) => (
              <span
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? "text-white" : "hover:text-slate-200"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active"
                    transition={spring}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-500/25 to-brand-500/5 ring-1 ring-brand-400/30"
                  />
                )}
                {isActive && (
                  <motion.span
                    layoutId="sidebar-bar"
                    transition={spring}
                    className="absolute top-2 bottom-2 -left-3 w-1 rounded-r-full bg-brand-400"
                  />
                )}
                <Icon className={`relative h-[18px] w-[18px] ${isActive ? "text-brand-300" : ""}`} />
                <span className="relative">{label}</span>
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="relative m-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
        <div className="flex items-center gap-3">
          <Avatar user={user} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.username}</p>
            <p className="flex items-center gap-1.5 text-xs">
              <LiveDot live={isConnected} /> {ROLES[user?.role]} · {isConnected ? "Live" : "Offline"}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="focus-ring rounded-lg p-2 transition hover:bg-white/10 hover:text-white"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
