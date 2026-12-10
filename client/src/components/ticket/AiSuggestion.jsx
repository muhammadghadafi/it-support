import { Link } from "react-router"
import { motion } from "motion/react"
import { BookOpen, Sparkles } from "lucide-react"
import { PriorityBadge, Tag } from "../ui/Badge"

const reveal = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
}
const line = {
  hidden: { opacity: 0, x: -6, filter: "blur(4px)" },
  show: { opacity: 1, x: 0, filter: "blur(0px)", transition: { duration: 0.35 } },
}

// Animasi saat AI sedang menganalisis
export function AiThinking() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-violet-200/70 bg-gradient-to-br from-violet-50 to-brand-50 p-5 dark:border-violet-400/20 dark:from-violet-500/10 dark:to-brand-500/5">
      <p className="flex items-center gap-2 text-sm font-semibold text-violet-700 dark:text-violet-300">
        <motion.span
          animate={{ rotate: [0, 15, -10, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        >
          <Sparkles className="h-4 w-4" />
        </motion.span>
        Analyzing your issue
        <span className="flex gap-0.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="h-1 w-1 rounded-full bg-violet-500"
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </span>
      </p>
      <div className="mt-4 space-y-2.5">
        {["w-3/4", "w-full", "w-2/3", "w-5/6"].map((width) => (
          <div key={width} className={`shimmer h-3 rounded-full bg-violet-200/50 dark:bg-white/[0.06] ${width}`} />
        ))}
      </div>
    </div>
  )
}

// Kartu saran AI: dipakai di form & detail tiket; baris muncul bertahap
export default function AiSuggestion({ suggestion, compact = false }) {
  if (!suggestion) return null
  const steps = (suggestion.suggestion || "")
    .split("\n")
    .map((text) => text.trim())
    .filter(Boolean)
  const category = suggestion.categoryName || suggestion.category

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="relative overflow-hidden rounded-2xl border border-violet-200/70 bg-gradient-to-br from-violet-50 via-white to-brand-50 p-5 dark:border-violet-400/20 dark:from-violet-500/10 dark:via-slate-900 dark:to-brand-500/5"
    >
      <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-violet-400/20 blur-2xl" />
      <p className="relative flex items-center gap-2 text-sm font-semibold text-violet-700 dark:text-violet-300">
        <span className="rounded-lg bg-gradient-to-br from-violet-500 to-brand-500 p-1 text-white">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        AI first-aid
      </p>
      {!compact && (category || suggestion.priority) && (
        <div className="relative mt-3 flex flex-wrap items-center gap-2">
          {category && <Tag>{category}</Tag>}
          {suggestion.priority && <PriorityBadge priority={suggestion.priority} />}
        </div>
      )}
      {steps.length > 0 && (
        <motion.ol variants={reveal} initial="hidden" animate="show" className="relative mt-4 space-y-2">
          {steps.map((step) => (
            <motion.li
              key={step}
              variants={line}
              className="flex gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
            >
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
              <span>{step.replace(/^\d+[.)]\s*/, "")}</span>
            </motion.li>
          ))}
        </motion.ol>
      )}
      {suggestion.relatedArticles?.length > 0 && (
        <div className="relative mt-4 border-t border-violet-200/60 pt-3 dark:border-white/5">
          <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Related guides</p>
          {suggestion.relatedArticles.map((article) => (
            <Link
              key={article.id}
              to={`/kb/${article.id}`}
              target="_blank"
              className="flex items-center gap-2 py-1 text-sm font-medium text-brand-700 hover:underline dark:text-brand-300"
            >
              <BookOpen className="h-3.5 w-3.5" /> {article.title}
            </Link>
          ))}
        </div>
      )}
    </motion.div>
  )
}
