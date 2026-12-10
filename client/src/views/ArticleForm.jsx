import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router"
import Markdown from "react-markdown"
import { AnimatePresence, motion } from "motion/react"
import { ArrowLeft, Eye, PenLine, Save } from "lucide-react"
import { toast } from "sonner"
import api, { errorMessage, fieldErrors } from "../helpers/api"
import useCategories from "../stores/useCategories"
import { fadeUp, stagger } from "../constants/motion"
import PageHeader from "../components/layout/PageHeader"
import Button from "../components/ui/Button"
import Segmented from "../components/ui/Segmented"
import Switch from "../components/ui/Switch"
import Skeleton from "../components/ui/Skeleton"
import { Field, Input, Select } from "../components/ui/Field"
import { ErrorState } from "../components/ui/States"

const EMPTY_FORM = { title: "", content: "", categoryId: "", isPublished: true }

export default function ArticleForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const categories = useCategories((state) => state.categories)
  const fetchCategories = useCategories((state) => state.fetchCategories)
  const [form, setForm] = useState(EMPTY_FORM)
  const [tab, setTab] = useState("write")
  const [errors, setErrors] = useState({})
  const [loadError, setLoadError] = useState("")
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)

  async function fetchArticle() {
    try {
      setLoading(true)
      setLoadError("")
      const { data } = await api.get(`/articles/${id}`)
      const article = data.data
      setForm({
        title: article.title,
        content: article.content,
        categoryId: article.categoryId ? String(article.categoryId) : "",
        isPublished: article.isPublished,
      })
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
    if (isEdit) fetchArticle()
    else setForm(EMPTY_FORM)
  }, [id])

  function handleChange(e) {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
    setErrors({ ...errors, [name]: undefined })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const next = {}
    if (!form.title.trim()) next.title = "Title is required"
    if (!form.content.trim()) next.content = "Content is required"
    setErrors(next)
    if (Object.keys(next).length) {
      if (next.content) setTab("write")
      return
    }

    const body = { ...form, categoryId: form.categoryId ? Number(form.categoryId) : null }
    try {
      setSaving(true)
      const { data } = isEdit ? await api.put(`/articles/${id}`, body) : await api.post("/articles", body)
      toast.success(isEdit ? "Article updated" : form.isPublished ? "Article published" : "Draft saved")
      navigate(`/kb/${data.data.id}`)
    } catch (error) {
      setErrors(fieldErrors(error))
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" role="status" aria-label="Loading article">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    )
  }
  if (loadError) return <ErrorState message={loadError} onRetry={fetchArticle} />

  const backTo = isEdit ? `/kb/${id}` : "/kb"
  const words = form.content.trim() ? form.content.trim().split(/\s+/).length : 0

  return (
    <div className="mx-auto max-w-3xl">
      <Button to={backTo} variant="ghost" size="sm" icon={ArrowLeft} className="mb-3 -ml-2">
        Back
      </Button>
      <PageHeader
        eyebrow="Knowledge Base"
        title={isEdit ? "Edit article" : "New article"}
        description="Content supports Markdown: **bold**, lists, `code`, headings."
      />

      <motion.form
        variants={stagger(0.06)}
        initial="hidden"
        animate="show"
        onSubmit={handleSubmit}
        className="surface space-y-5 p-5 sm:p-6"
        noValidate
      >
        <motion.div variants={fadeUp} className="grid gap-4 sm:grid-cols-[1fr_14rem]">
          <Input
            label="Title"
            name="title"
            maxLength={150}
            value={form.title}
            onChange={handleChange}
            error={errors.title}
            placeholder="How to connect to the office VPN"
          />
          <Select label="Category" name="categoryId" value={form.categoryId} onChange={handleChange}>
            <option value="">General</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </motion.div>

        <motion.div variants={fadeUp}>
          <Field error={errors.content}>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="content" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Content
              </label>
              <Segmented
                id="article-tab"
                size="sm"
                value={tab}
                onChange={setTab}
                options={[
                  { value: "write", label: "Write", icon: PenLine },
                  { value: "preview", label: "Preview", icon: Eye },
                ]}
              />
            </div>
            <AnimatePresence mode="wait" initial={false}>
              {tab === "write" ? (
                <motion.textarea
                  key="write"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  id="content"
                  name="content"
                  rows={16}
                  className="field resize-y font-mono text-[13px] leading-relaxed"
                  placeholder={"## Steps\n1. Open Settings\n2. Click **Network**\n3. ..."}
                  value={form.content}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.content)}
                />
              ) : (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="markdown min-h-[22rem] rounded-xl border border-slate-200 p-5 dark:border-white/10"
                >
                  {form.content.trim() ? (
                    <Markdown>{form.content}</Markdown>
                  ) : (
                    <p className="text-slate-400">Nothing to preview yet.</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </Field>
          <p className="mt-1.5 text-right text-xs text-slate-400 tabular-nums">{words} words</p>
        </motion.div>

        <motion.div
          variants={fadeUp}
          className="flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-white/5"
        >
          <Switch
            checked={form.isPublished}
            onChange={(isPublished) => setForm({ ...form, isPublished })}
            label="Published"
            description={form.isPublished ? "Visible to all employees" : "Only staff can see drafts"}
          />
          <div className="flex justify-end gap-2">
            <Button to={backTo} variant="secondary">
              Cancel
            </Button>
            <Button type="submit" icon={Save} loading={saving}>
              {isEdit ? "Save changes" : form.isPublished ? "Publish" : "Save draft"}
            </Button>
          </div>
        </motion.div>
      </motion.form>
    </div>
  )
}
