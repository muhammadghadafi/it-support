import { motion } from "motion/react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { spring } from "../../constants/motion"

// Nomor halaman yang ditampilkan: 1 … 4 5 6 … 10
function pageList(page, totalPages) {
  const pages = new Set([1, totalPages, page - 1, page, page + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b)
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? ["…", p] : [p]))
}

export default function Pagination({ page, totalPages, totalItems, onChange }) {
  if (totalPages <= 1) return null

  const button =
    "focus-ring flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-sm font-medium transition disabled:pointer-events-none disabled:opacity-40"

  return (
    <nav className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row" aria-label="Pagination">
      <p className="text-sm text-slate-500">
        Page <span className="font-semibold text-slate-700 dark:text-slate-300">{page}</span> of {totalPages} ·{" "}
        {totalItems} items
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={`${button} text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5`}
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pageList(page, totalPages).map((p, i) =>
          p === "…" ? (
            <span key={`gap-${i}`} className="px-1 text-slate-400">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-current={p === page ? "page" : undefined}
              className={`${button} relative ${p === page ? "text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5"}`}
            >
              {p === page && (
                <motion.span
                  layoutId="pagination-active"
                  transition={spring}
                  className="absolute inset-0 rounded-xl bg-brand-600"
                />
              )}
              <span className="relative">{p}</span>
            </button>
          ),
        )}
        <button
          type="button"
          className={`${button} text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5`}
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  )
}
