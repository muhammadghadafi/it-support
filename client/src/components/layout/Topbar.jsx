import { Menu, Search } from "lucide-react"
import useUI from "../../stores/useUI"
import NotificationBell from "./NotificationBell"
import ThemeToggle from "./ThemeToggle"
import Kbd from "../ui/Kbd"

const isMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform)

export default function Topbar() {
  const setCommandOpen = useUI((state) => state.setCommandOpen)
  const setMobileNavOpen = useUI((state) => state.setMobileNavOpen)

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/75 px-4 backdrop-blur-xl sm:px-6 dark:border-white/[0.06] dark:bg-ink-950/70">
      <button
        type="button"
        className="focus-ring rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-white/5"
        onClick={() => setMobileNavOpen(true)}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="focus-ring group flex h-10 w-full max-w-md items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 text-sm text-slate-400 transition hover:border-slate-300 hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/15"
        aria-label="Open command palette"
      >
        <Search className="h-4 w-4 transition group-hover:text-brand-500" />
        <span className="flex-1 text-left">Search or jump to…</span>
        <span className="hidden items-center gap-1 sm:flex">
          <Kbd>{isMac ? "⌘" : "Ctrl"}</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <NotificationBell />
      </div>
    </header>
  )
}
