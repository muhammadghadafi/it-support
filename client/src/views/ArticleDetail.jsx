import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router"
import Markdown from "react-markdown"
import { motion, useScroll, useSpring } from "motion/react"
import { ArrowLeft, Clock, LifeBuoy, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import api, { errorMessage } from "../helpers/api"
import { formatDate, readingTime } from "../helpers/format"
import useAuth from "../stores/useAuth"
import { confirm } from "../stores/useConfirm"
import { fadeUp, stagger } from "../constants/motion"
import Button from "../components/ui/Button"
import Avatar from "../components/ui/Avatar"
import Skeleton from "../components/ui/Skeleton"
import { Tag } from "../components/ui/Badge"
import { ErrorState } from "../components/ui/States"

export default function ArticleDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useAuth((state) => state.user)
  const [article, setArticle] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  // bar progres membaca di atas layar
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30 })

  async function fetchArticle() {
    try {
      setLoading(true)
      setError("")
      const { data } = await api.get(`/articles/${id}`)
      setArticle(data.data)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchArticle()
  }, [id])

  async function handleDelete() {
    const ok = await confirm({
      title: "Delete this article?",
      description: "It will disappear from the knowledge base.",
      confirmText: "Delete",
      danger: true,
    })
    if (!ok) return
    try {
      await api.delete(`/articles/${id}`)
      toast.success("Article deleted")
      navigate("/kb")
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" role="status" aria-label="Loading article">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="mt-8 h-72 w-full rounded-2xl" />
      </div>
    )
  }
  if (error) return <ErrorState message={error} onRetry={fetchArticle} />

  const canEdit = user.role === "admin" || article.authorId === user.id

  return (
    <div className="mx-auto max-w-3xl">
      <motion.div
        style={{ scaleX: progress }}
        className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-gradient-to-r from-brand-400 to-lime-400"
      />

      <Button to="/kb" variant="ghost" size="sm" icon={ArrowLeft} className="mb-3 -ml-2">
        Knowledge Base
      </Button>

      <motion.header variants={stagger(0.06)} initial="hidden" animate="show" className="mb-8">
        <motion.div variants={fadeUp} className="mb-4 flex flex-wrap items-center gap-2">
          {article.Category && <Tag>{article.Category.name}</Tag>}
          {!article.isPublished && (
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300">
              Draft
            </span>
          )}
          <span className="flex items-center gap-1 text-xs text-slate-400">
            <Clock className="h-3 w-3" /> {readingTime(article.content)} min read
          </span>
        </motion.div>
        <motion.h1 variants={fadeUp} className="text-3xl font-bold tracking-tight text-balance wrap-anywhere sm:text-4xl">
          {article.title}
        </motion.h1>
        <motion.div variants={fadeUp} className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar user={article.author} size="md" />
            <div className="text-sm">
              <p className="font-semibold">{article.author?.username}</p>
              <p className="text-slate-500">Updated {formatDate(article.updatedAt)}</p>
            </div>
          </div>
          {canEdit && (
            <div className="flex gap-2">
              <Button to={`/kb/${id}/edit`} variant="secondary" size="sm" icon={Pencil}>
                Edit
              </Button>
              <Button variant="danger-ghost" size="sm" icon={Trash2} onClick={handleDelete}>
                Delete
              </Button>
            </div>
          )}
        </motion.div>
      </motion.header>

      <motion.article
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="surface p-6 sm:p-9"
      >
        <div className="markdown wrap-anywhere">
          <Markdown>{article.content}</Markdown>
        </div>
      </motion.article>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="relative mt-6 flex flex-col items-center gap-4 overflow-hidden rounded-2xl bg-ink-950 p-6 text-center text-white sm:flex-row sm:text-left"
      >
        <div className="pointer-events-none absolute -top-16 -left-10 h-40 w-40 rounded-full bg-brand-500/30 blur-3xl" />
        <span className="relative rounded-xl bg-white/10 p-2.5">
          <LifeBuoy className="h-5 w-5 text-brand-300" />
        </span>
        <div className="relative flex-1">
          <p className="font-semibold text-white">Still not working?</p>
          <p className="text-sm text-slate-400">Open a ticket and a technician will take it from here.</p>
        </div>
        <Button to="/tickets/new" icon={Plus} className="relative">
          Open a ticket
        </Button>
      </motion.div>
    </div>
  )
}
