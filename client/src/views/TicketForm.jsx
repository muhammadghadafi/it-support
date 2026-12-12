import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router"
import { AnimatePresence, motion } from "motion/react"
import { ArrowLeft, Lightbulb, Send, Sparkles, Wand2 } from "lucide-react"
import { toast } from "sonner"
import api, { errorMessage, fieldErrors } from "../helpers/api"
import useCategories from "../stores/useCategories"
import useAuth from "../stores/useAuth"
import { ATTACHMENT_TYPES, MAX_ATTACHMENT_MB } from "../constants/ticket"
import { fadeUp, stagger } from "../constants/motion"
import PageHeader from "../components/layout/PageHeader"
import Button from "../components/ui/Button"
import { Input, Select, Textarea } from "../components/ui/Field"
import Skeleton from "../components/ui/Skeleton"
import { ErrorState } from "../components/ui/States"
import AiSuggestion, { AiThinking } from "../components/ticket/AiSuggestion"
import UploadDropzone from "../components/ticket/UploadDropzone"
import PriorityPicker from "../components/ticket/PriorityPicker"

const EMPTY_FORM = { title: "", description: "", categoryId: "", priority: "medium" }
const TIPS = [
  "Write what you were doing when the problem appeared.",
  "Copy the exact error message, if there is one.",
  "Let AI suggest quick fixes you can try right away.",
]

function FormSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-3" role="status" aria-label="Loading ticket">
      <div className="surface space-y-5 p-6 lg:col-span-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-10 w-1/2" />
      </div>
      <Skeleton className="h-40 rounded-2xl" />
    </div>
  )
}

export default function TicketForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const user = useAuth((state) => state.user)
  const categories = useCategories((state) => state.categories)
  const fetchCategories = useCategories((state) => state.fetchCategories)

  const [form, setForm] = useState(EMPTY_FORM)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState("")
  const [currentAttachment, setCurrentAttachment] = useState("")
  const [suggestion, setSuggestion] = useState(null)
  const [aiFilled, setAiFilled] = useState(false)
  const [errors, setErrors] = useState({})
  const [loadError, setLoadError] = useState("")
  const [locked, setLocked] = useState("")
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [asking, setAsking] = useState(false)

  async function fetchTicket() {
    try {
      setLoading(true)
      setLoadError("")
      const { data } = await api.get(`/tickets/${id}`)
      const ticket = data.data
      // aturan sama dengan server: pelapor hanya selama open, admin kapan saja
      const canEdit = user.role === "admin" || (ticket.userId === user.id && ticket.status === "open")
      if (!canEdit) {
        setLocked(
          ticket.userId === user.id
            ? "This ticket can only be edited while it is still open."
            : "Only the reporter or an admin can edit this ticket.",
        )
        return
      }
      setForm({
        title: ticket.title,
        description: ticket.description,
        categoryId: String(ticket.categoryId),
        priority: ticket.priority,
      })
      setCurrentAttachment(ticket.attachmentUrl || "")
    } catch (error) {
      setLoadError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    setLocked("")
    if (isEdit) fetchTicket()
    else setForm(EMPTY_FORM)
  }, [id])

  // Bersihkan object URL preview supaya tidak bocor memori
  useEffect(() => {
    if (!file) {
      setPreview("")
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: undefined })
  }

  function handleFile(selected) {
    if (!ATTACHMENT_TYPES.includes(selected.type)) {
      return setErrors({ ...errors, attachment: "Only PNG, JPG or WEBP images are allowed" })
    }
    if (selected.size > MAX_ATTACHMENT_MB * 1024 * 1024) {
      return setErrors({ ...errors, attachment: `Image must be at most ${MAX_ATTACHMENT_MB}MB` })
    }
    setErrors({ ...errors, attachment: undefined })
    setFile(selected)
  }

  async function handleAskAi() {
    if (!form.description.trim()) {
      return setErrors({ ...errors, description: "Describe the problem first so AI can help" })
    }
    try {
      setAsking(true)
      setSuggestion(null)
      const { data } = await api.post("/ai/triage", { title: form.title, description: form.description })
      const result = data.data
      setSuggestion(result)
      setForm((prev) => ({
        ...prev,
        categoryId: result.categoryId ? String(result.categoryId) : prev.categoryId,
        priority: result.priority || prev.priority,
      }))
      setAiFilled(true)
      toast.success("AI filled in category & priority", { description: "Feel free to adjust them." })
    } catch (error) {
      toast.warning(errorMessage(error))
    } finally {
      setAsking(false)
    }
  }

  function validate() {
    const next = {}
    if (!form.title.trim()) next.title = "Title is required"
    if (!form.description.trim()) next.description = "Description is required"
    if (!form.categoryId) next.categoryId = "Category is required"
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return

    // Ada file → kirim multipart, tanpa file → JSON biasa
    let body = { ...form, categoryId: Number(form.categoryId) }
    if (!isEdit && suggestion) {
      body.aiSuggestion = {
        category: suggestion.categoryName,
        priority: suggestion.priority,
        suggestion: suggestion.suggestion,
        relatedArticles: suggestion.relatedArticles,
      }
    }
    if (file) {
      const formData = new FormData()
      Object.entries(body).forEach(([key, value]) =>
        formData.append(key, typeof value === "object" ? JSON.stringify(value) : value),
      )
      formData.append("attachment", file)
      body = formData
    }

    try {
      setSaving(true)
      const { data } = isEdit ? await api.put(`/tickets/${id}`, body) : await api.post("/tickets", body)
      toast.success(isEdit ? "Ticket updated" : "Ticket submitted", {
        description: isEdit ? undefined : "IT has been notified. You'll see updates here live.",
      })
      navigate(`/tickets/${data.data.id}`)
    } catch (error) {
      setErrors(fieldErrors(error))
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const backTo = isEdit ? `/tickets/${id}` : "/tickets"

  if (loading) return <FormSkeleton />
  if (loadError) return <ErrorState message={loadError} onRetry={fetchTicket} />
  if (locked) {
    return (
      <>
        <Button to={backTo} variant="ghost" size="sm" icon={ArrowLeft} className="mb-3 -ml-2">
          Back to ticket
        </Button>
        <ErrorState title="Editing is locked" message={locked} />
      </>
    )
  }

  const imageSrc = preview || currentAttachment
  const aiGlow = aiFilled ? "ring-2 ring-violet-400/40 rounded-xl transition" : ""

  return (
    <>
      <Button to={backTo} variant="ghost" size="sm" icon={ArrowLeft} className="mb-3 -ml-2">
        Back
      </Button>
      <PageHeader
        eyebrow={isEdit ? `Ticket #${String(id).padStart(3, "0")}` : "New ticket"}
        title={isEdit ? "Edit ticket" : "Report an IT issue"}
        description={
          isEdit
            ? "Tickets can only be edited while they are still open."
            : "Describe the problem. AI can suggest a category, priority and quick fixes."
        }
      />

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-3" noValidate>
        <motion.div
          variants={stagger(0.06)}
          initial="hidden"
          animate="show"
          className="surface space-y-5 p-5 sm:p-6 lg:col-span-2"
        >
          <motion.div variants={fadeUp}>
            <Input
              label="Title"
              name="title"
              maxLength={150}
              placeholder="e.g. Laptop won't turn on"
              value={form.title}
              onChange={handleChange}
              error={errors.title}
              autoFocus={!isEdit}
            />
          </motion.div>

          <motion.div variants={fadeUp} className="relative">
            <Textarea
              label="Description"
              name="description"
              rows={6}
              placeholder="What happened? Since when? Any error message?"
              value={form.description}
              onChange={handleChange}
              error={errors.description}
            />
            {!isEdit && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <motion.button
                  type="button"
                  onClick={handleAskAi}
                  disabled={asking}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="focus-ring group relative inline-flex h-10 items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-brand-500 px-4 text-sm font-semibold text-white shadow-[0_8px_24px_-8px_rgb(139_92_246/0.7)] disabled:opacity-70"
                >
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                  {asking ? (
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    >
                      <Wand2 className="h-4 w-4" />
                    </motion.span>
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span className="relative">
                    {asking ? "Analyzing…" : suggestion ? "Ask AI again" : "Ask AI for help"}
                  </span>
                </motion.button>
                <span className="text-xs text-slate-400">Fills category & priority, and suggests quick fixes.</span>
              </div>
            )}
          </motion.div>

          <motion.div variants={fadeUp} className="grid gap-4 sm:grid-cols-2">
            <div className={aiGlow}>
              <Select
                label="Category"
                name="categoryId"
                value={form.categoryId}
                onChange={handleChange}
                error={errors.categoryId}
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className={aiGlow}>
              <PriorityPicker value={form.priority} onChange={(priority) => setForm({ ...form, priority })} />
            </div>
          </motion.div>

          <motion.div variants={fadeUp}>
            <UploadDropzone
              imageSrc={imageSrc}
              canRemove={Boolean(file)}
              onFile={handleFile}
              onRemove={() => setFile(null)}
              error={errors.attachment}
            />
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="flex justify-end gap-2 border-t border-slate-100 pt-5 dark:border-white/5"
          >
            <Button to={backTo} variant="secondary">
              Cancel
            </Button>
            <Button type="submit" icon={Send} loading={saving}>
              {isEdit ? "Save changes" : "Submit ticket"}
            </Button>
          </motion.div>
        </motion.div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <AnimatePresence mode="wait">
            {asking ? (
              <motion.div key="thinking" exit={{ opacity: 0 }}>
                <AiThinking />
              </motion.div>
            ) : suggestion ? (
              <AiSuggestion key="result" suggestion={suggestion} />
            ) : (
              !isEdit && (
                <motion.div
                  key="tips"
                  variants={fadeUp}
                  initial="hidden"
                  animate="show"
                  exit={{ opacity: 0 }}
                  className="surface p-5"
                >
                  <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <span className="rounded-lg bg-amber-100 p-1 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300">
                      <Lightbulb className="h-3.5 w-3.5" />
                    </span>
                    Tips for a faster fix
                  </p>
                  <ol className="space-y-2.5">
                    {TIPS.map((tip, i) => (
                      <li key={tip} className="flex gap-3 text-sm text-slate-600 dark:text-slate-400">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono text-[11px] font-semibold text-slate-500 dark:bg-white/5">
                          {i + 1}
                        </span>
                        {tip}
                      </li>
                    ))}
                  </ol>
                </motion.div>
              )
            )}
          </AnimatePresence>
        </aside>
      </form>
    </>
  )
}
