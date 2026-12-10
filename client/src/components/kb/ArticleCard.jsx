import { Link } from "react-router"
import { motion } from "motion/react"
import { ArrowUpRight, Clock } from "lucide-react"
import { excerpt, readingTime, timeAgo } from "../../helpers/format"
import { fadeUp } from "../../constants/motion"
import { Tag } from "../ui/Badge"
import Avatar from "../ui/Avatar"

export default function ArticleCard({ article, featured = false }) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className={featured ? "sm:col-span-2" : ""}
    >
      <Link
        to={`/kb/${article.id}`}
        className={`focus-ring group surface relative flex h-full flex-col overflow-hidden p-5 transition-shadow hover:shadow-[var(--shadow-lift)] ${featured ? "sm:p-7" : ""}`}
      >
        {featured && (
          <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-gradient-to-br from-brand-300/40 to-lime-300/30 blur-3xl dark:from-brand-500/20 dark:to-lime-400/10" />
        )}
        <div className="relative mb-3 flex items-center gap-2">
          {article.Category && <Tag>{article.Category.name}</Tag>}
          {!article.isPublished && (
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300">
              Draft
            </span>
          )}
          <ArrowUpRight className="ml-auto h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-500" />
        </div>
        <h2
          className={`relative font-semibold text-slate-900 group-hover:text-brand-700 dark:text-white dark:group-hover:text-brand-300 ${featured ? "text-xl" : ""}`}
        >
          {article.title}
        </h2>
        <p className="relative mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-500">
          {excerpt(article.content)}…
        </p>
        <div className="relative mt-5 flex items-center gap-2 text-xs text-slate-400">
          <Avatar user={article.author} size="xs" />
          <span className="font-medium text-slate-600 dark:text-slate-400">{article.author?.username}</span>
          <span>· {timeAgo(article.updatedAt)}</span>
          <span className="ml-auto flex items-center gap-1">
            <Clock className="h-3 w-3" /> {readingTime(article.content)} min
          </span>
        </div>
      </Link>
    </motion.div>
  )
}
