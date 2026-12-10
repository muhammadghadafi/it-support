import { useContext, useEffect, useState } from "react"
import { useNavigate } from "react-router"
import { AnimatePresence, motion } from "motion/react"
import { Command } from "cmdk"
import { BookOpen, CornerDownLeft, Loader2, Monitor, Moon, Search, Sun, Ticket } from "lucide-react"
import useUI from "../../stores/useUI"
import useAuth from "../../stores/useAuth"
import api from "../../helpers/api"
import { navFor, QUICK_ACTIONS } from "../../constants/nav"
import { themeContext } from "../../contexts/initialContext"
import { scaleIn } from "../../constants/motion"
import { StatusBadge } from "../ui/Badge"
import Kbd from "../ui/Kbd"

function Item({ onSelect, icon: Icon, children, hint, value }) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300"
    >
      {Icon && <Icon className="h-4 w-4 shrink-0 text-slate-400" />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint}
    </Command.Item>
  )
}

export default function CommandPalette() {
  const navigate = useNavigate()
  const open = useUI((state) => state.commandOpen)
  const setOpen = useUI((state) => state.setCommandOpen)
  const toggle = useUI((state) => state.toggleCommand)
  const user = useAuth((state) => state.user)
  const { setTheme } = useContext(themeContext)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState({ tickets: [], articles: [] })
  const [searching, setSearching] = useState(false)

  // Ctrl/Cmd + K dari halaman mana pun
  useEffect(() => {
    function handleKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        toggle()
      }
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("keydown", handleKey)
    return () => document.removeEventListener("keydown", handleKey)
  }, [toggle, setOpen])

  useEffect(() => {
    if (!open) {
      setQuery("")
      setResults({ tickets: [], articles: [] })
    }
  }, [open])

  // Cari tiket & artikel di server (debounce 250ms)
  async function fetchResults(search) {
    try {
      setSearching(true)
      const [tickets, articles] = await Promise.all([
        api.get("/tickets", { params: { search, limit: 5 } }),
        api.get("/articles", { params: { search, limit: 4 } }),
      ])
      setResults({ tickets: tickets.data.data, articles: articles.data.data })
    } catch {
      setResults({ tickets: [], articles: [] })
    } finally {
      setSearching(false)
    }
  }

  useEffect(() => {
    const search = query.trim()
    if (search.length < 2) {
      setResults({ tickets: [], articles: [] })
      return
    }
    const timer = setTimeout(() => fetchResults(search), 250)
    return () => clearTimeout(timer)
  }, [query])

  function go(to) {
    setOpen(false)
    navigate(to)
  }

  function handleTheme(theme) {
    setTheme(theme)
    setOpen(false)
  }

  const q = query.trim().toLowerCase()
  const pages = [...QUICK_ACTIONS, ...navFor(user?.role)].filter((item) => item.label.toLowerCase().includes(q))
  const themes = [
    { value: "light", label: "Light theme", icon: Sun },
    { value: "dark", label: "Dark theme", icon: Moon },
    { value: "system", label: "System theme", icon: Monitor },
  ].filter((item) => item.label.toLowerCase().includes(q))
  const nothing =
    !searching &&
    pages.length === 0 &&
    themes.length === 0 &&
    results.tickets.length === 0 &&
    results.articles.length === 0

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.div
            variants={scaleIn}
            initial="hidden"
            animate="show"
            exit="exit"
            className="relative w-full max-w-xl"
          >
            <Command
              shouldFilter={false}
              label="Command palette"
              className="surface overflow-hidden shadow-[var(--shadow-lift)] dark:bg-slate-900"
            >
              <div className="flex items-center gap-3 border-b border-slate-100 px-4 dark:border-white/5">
                {searching ? (
                  <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
                ) : (
                  <Search className="h-4 w-4 text-slate-400" />
                )}
                <Command.Input
                  autoFocus
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Search tickets, articles, or jump to…"
                  className="h-14 flex-1 bg-transparent text-[15px] text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                />
                <Kbd>Esc</Kbd>
              </div>

              <Command.List className="scrollbar-thin max-h-[min(60vh,420px)] overflow-y-auto p-2">
                {nothing && <div className="py-10 text-center text-sm text-slate-500">No results for “{query}”.</div>}

                {results.tickets.length > 0 && (
                  <Command.Group heading="Tickets">
                    {results.tickets.map((ticket) => (
                      <Item
                        key={ticket.id}
                        value={`ticket-${ticket.id}`}
                        icon={Ticket}
                        onSelect={() => go(`/tickets/${ticket.id}`)}
                        hint={<StatusBadge status={ticket.status} />}
                      >
                        <span className="mr-1.5 font-mono text-xs text-slate-400">#{ticket.id}</span>
                        {ticket.title}
                      </Item>
                    ))}
                  </Command.Group>
                )}

                {results.articles.length > 0 && (
                  <Command.Group heading="Knowledge Base">
                    {results.articles.map((article) => (
                      <Item
                        key={article.id}
                        value={`article-${article.id}`}
                        icon={BookOpen}
                        onSelect={() => go(`/kb/${article.id}`)}
                      >
                        {article.title}
                      </Item>
                    ))}
                  </Command.Group>
                )}

                {pages.length > 0 && (
                  <Command.Group heading="Go to">
                    {pages.map((item) => (
                      <Item key={item.to} value={`page-${item.to}`} icon={item.icon} onSelect={() => go(item.to)}>
                        {item.label}
                      </Item>
                    ))}
                  </Command.Group>
                )}

                {themes.length > 0 && (
                  <Command.Group heading="Appearance">
                    {themes.map((item) => (
                      <Item
                        key={item.value}
                        value={`theme-${item.value}`}
                        icon={item.icon}
                        onSelect={() => handleTheme(item.value)}
                      >
                        {item.label}
                      </Item>
                    ))}
                  </Command.Group>
                )}
              </Command.List>

              <div className="flex items-center gap-4 border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-400 dark:border-white/5">
                <span className="flex items-center gap-1.5">
                  <Kbd>↑</Kbd>
                  <Kbd>↓</Kbd> navigate
                </span>
                <span className="flex items-center gap-1.5">
                  <Kbd>
                    <CornerDownLeft className="h-3 w-3" />
                  </Kbd>
                  open
                </span>
                <span className="ml-auto">Type 2+ letters to search tickets</span>
              </div>
            </Command>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
