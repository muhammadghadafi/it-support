import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { FolderTree, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import api, { errorMessage } from "../helpers/api"
import useCategories from "../stores/useCategories"
import { confirm } from "../stores/useConfirm"
import PageHeader from "../components/layout/PageHeader"
import Button from "../components/ui/Button"
import Modal from "../components/ui/Modal"
import { Input, Textarea } from "../components/ui/Field"
import { SkeletonCards } from "../components/ui/Skeleton"
import { EmptyState, ErrorState } from "../components/ui/States"

const EMPTY_FORM = { name: "", description: "" }
const TONES = [
  "from-brand-400 to-brand-600",
  "from-violet-400 to-indigo-600",
  "from-amber-400 to-orange-500",
  "from-emerald-400 to-teal-600",
  "from-rose-400 to-pink-600",
  "from-sky-400 to-blue-600",
]

export default function AdminCategories() {
  const refreshCategories = useCategories((state) => state.fetchCategories)
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [editing, setEditing] = useState(null) // null = tutup, "new" = tambah, objek = edit
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [formError, setFormError] = useState("")

  async function fetchCategories() {
    try {
      setLoading(true)
      setError("")
      const { data } = await api.get("/categories")
      setCategories(data.data)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  function handleOpen(category) {
    setEditing(category || "new")
    setForm(category ? { name: category.name, description: category.description || "" } : EMPTY_FORM)
    setFormError("")
  }

  function handleClose() {
    setEditing(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim()) return setFormError("Name is required")
    const isEdit = editing !== "new"
    try {
      setSaving(true)
      setFormError("")
      if (isEdit) await api.put(`/categories/${editing.id}`, form)
      else await api.post("/categories", form)
      toast.success(isEdit ? "Category updated" : "Category added")
      handleClose()
      await fetchCategories()
      refreshCategories(true) // segarkan store yang dipakai halaman lain
    } catch (error) {
      setFormError(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(category) {
    const ok = await confirm({
      title: `Delete "${category.name}"?`,
      description: "Categories that are still used by tickets can't be deleted.",
      confirmText: "Delete",
      danger: true,
    })
    if (!ok) return
    try {
      await api.delete(`/categories/${category.id}`)
      toast.success("Category deleted")
      setCategories((prev) => prev.filter((c) => c.id !== category.id))
      refreshCategories(true)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Categories"
        description="Categories group tickets and knowledge base articles."
        actions={
          <Button icon={Plus} onClick={() => handleOpen(null)}>
            Add category
          </Button>
        }
      />

      {loading ? (
        <SkeletonCards count={6} className="sm:grid-cols-2 lg:grid-cols-3" />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchCategories} />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="No categories yet"
          description="Add the first one to start organizing tickets."
          action={
            <Button icon={Plus} onClick={() => handleOpen(null)}>
              Add category
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* animasi per item (bukan variants parent) supaya tetap jalan di dalam AnimatePresence */}
          <AnimatePresence>
            {categories.map((category, i) => (
              <motion.li
                key={category.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }}
                exit={{ opacity: 0, scale: 0.9 }}
                whileHover={{ y: -3 }}
                className="surface group flex items-start gap-4 p-5"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-lg font-bold text-white shadow-md ${TONES[i % TONES.length]}`}
                >
                  {category.name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 dark:text-white">{category.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">
                    {category.description || "No description"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-0.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleOpen(category)}
                    aria-label={`Edit ${category.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="danger-ghost"
                    size="icon"
                    onClick={() => handleDelete(category)}
                    aria-label={`Delete ${category.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <Modal open={Boolean(editing)} onClose={handleClose} title={editing === "new" ? "Add category" : "Edit category"}>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Name"
            maxLength={50}
            value={form.name}
            onChange={(e) => {
              setForm({ ...form, name: e.target.value })
              setFormError("")
            }}
            error={formError}
            autoFocus
          />
          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button variant="secondary" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing === "new" ? "Add" : "Save"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
