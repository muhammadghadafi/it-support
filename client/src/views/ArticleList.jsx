import { useEffect, useState } from "react"
import { useSearchParams } from "react-router"
import { motion } from "motion/react"
import { BookOpen, Plus, Search } from "lucide-react"
import api, { errorMessage } from "../helpers/api"
import useAuth from "../stores/useAuth"
import useCategories from "../stores/useCategories"
import { spring, stagger } from "../constants/motion"
import Pagination from "../components/layout/Pagination"
import Button from "../components/ui/Button"
import { SkeletonCards } from "../components/ui/Skeleton"
import { EmptyState, ErrorState } from "../components/ui/States"
import ArticleCard from "../components/kb/ArticleCard"

export default function ArticleList() {
  const user = useAuth((state) => state.user)
  const categories = useCategories((state) => state.categories)
  const fetchCategories = useCategories((state) => state.fetchCategories)
  const [searchParams, setSearchParams] = useSearchParams()
  const [result, setResult] = useState({ data: [], page: 1, totalPages: 0, totalItems: 0 })
  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const canWrite = user.role !== "user"
  const search = searchParams.get("search") || ""
  const categoryId = searchParams.get("categoryId") || ""
  const page = searchParams.get("page") || "1"

  async function fetchArticles() {
    try {
      setLoading(true)
      setError("")
      const { data } = await api.get("/articles", { params: { search, categoryId, page, limit: 9 } })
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
    fetchArticles()
  }, [searchParams])

  useEffect(() => {
    fetchCategories()
  }, [])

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

  const featuredFirst = !search && !categoryId && page === "1"

  return (
    <>
      {/* Hero pencarian */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative mb-8 overflow-hidden rounded-3xl bg-ink-950 px-6 py-10 text-white sm:px-10 sm:py-12"
      >
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
        <motion.div
          className="pointer-events-none absolute -top-24 -right-10 h-72 w-72 rounded-full bg-brand-500/40 blur-3xl"
          animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.9, 0.6] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-lime-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wider text-brand-300 uppercase">
              <BookOpen className="h-3.5 w-3.5" /> Knowledge Base
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Fix it in minutes, not hours.</h1>
            <p className="mt-2 text-sm text-slate-400">
              Step-by-step guides from the IT team. Try these before opening a ticket.
            </p>
          </div>
          {canWrite && (
            <Button to="/kb/new" icon={Plus}>
              New article
            </Button>
          )}
        </div>
        <div className="relative mt-7">
          <Search className="pointer-events-none absolute top-1/2 left-4 z-10 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            className="h-13 w-full rounded-2xl border border-white/10 bg-white/[0.07] pr-4 pl-12 text-[15px] text-white backdrop-blur transition outline-none placeholder:text-slate-400 focus:border-brand-400 focus:bg-white/10 focus:ring-4 focus:ring-brand-400/20"
            placeholder="Search e.g. VPN, printer, password…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search articles"
          />
        </div>
      </motion.section>

      <div
        className="scrollbar-thin -mx-1 mb-6 flex gap-1 overflow-x-auto px-1 pb-1"
        role="group"
        aria-label="Filter by category"
      >
        {[{ id: "", name: "All" }, ...categories].map((category) => {
          const active = String(category.id) === categoryId
          return (
            <button
              key={category.id || "all"}
              type="button"
              onClick={() => updateParams({ categoryId: String(category.id) })}
              className={`focus-ring relative shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                active ? "text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5"
              }`}
              aria-pressed={active}
            >
              {active && (
                <motion.span
                  layoutId="kb-category"
                  transition={spring}
                  className="absolute inset-0 rounded-full bg-slate-900 dark:bg-brand-600"
                />
              )}
              <span className="relative">{category.name}</span>
            </button>
          )
        })}
      </div>

      {loading ? (
        <SkeletonCards count={6} className="sm:grid-cols-2 lg:grid-cols-3" />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchArticles} />
      ) : result.data.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No articles found"
          description={
            search || categoryId
              ? "Try another keyword or category."
              : "Articles written by technicians will appear here."
          }
          action={
            <Button to="/tickets/new" variant="secondary" icon={Plus}>
              Open a ticket instead
            </Button>
          }
        />
      ) : (
        <>
          <motion.div
            key={searchParams.toString()}
            variants={stagger(0.06)}
            initial="hidden"
            animate="show"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {result.data.map((article, i) => (
              <ArticleCard key={article.id} article={article} featured={featuredFirst && i === 0} />
            ))}
          </motion.div>
          <Pagination {...result} onChange={(next) => updateParams({ page: String(next) })} />
        </>
      )}
    </>
  )
}
