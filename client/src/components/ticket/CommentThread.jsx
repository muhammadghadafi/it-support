import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Lock, MessageSquare, Send, Trash2 } from "lucide-react"
import { toast } from "sonner"
import api, { errorMessage } from "../../helpers/api"
import { confirm } from "../../stores/useConfirm"
import { timeAgo } from "../../helpers/format"
import { ROLES } from "../../constants/ticket"
import Avatar from "../ui/Avatar"
import Button from "../ui/Button"
import Kbd from "../ui/Kbd"

export default function CommentThread({ ticket, comments, currentUser, onAdded, onDeleted }) {
  const [content, setContent] = useState("")
  const [sending, setSending] = useState(false)
  const isClosed = ticket.status === "closed"

  async function handleSubmit(e) {
    e?.preventDefault()
    if (!content.trim() || sending) return
    try {
      setSending(true)
      const { data } = await api.post(`/tickets/${ticket.id}/comments`, { content })
      onAdded(data.data)
      setContent("")
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSending(false)
    }
  }

  async function handleDelete(comment) {
    const ok = await confirm({
      title: "Delete this comment?",
      description: "Everyone on this ticket will stop seeing it.",
      confirmText: "Delete",
      danger: true,
    })
    if (!ok) return
    try {
      await api.delete(`/comments/${comment.id}`)
      onDeleted(comment.id)
      toast.success("Comment deleted")
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <section className="surface p-5 sm:p-6">
      <h2 className="mb-5 flex items-center gap-2 text-sm font-semibold">
        <MessageSquare className="h-4 w-4 text-slate-400" /> Conversation
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500 dark:bg-white/5">
          {comments.length}
        </span>
      </h2>

      {comments.length === 0 && (
        <p className="py-6 text-center text-sm text-slate-500">No messages yet. Start the conversation below.</p>
      )}

      <ul className="space-y-4">
        <AnimatePresence initial={false}>
          {comments.map((comment) => {
            const author = comment.User
            const mine = comment.userId === currentUser.id
            return (
              <motion.li
                key={comment.id}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
                className={`group flex gap-3 ${mine ? "flex-row-reverse" : ""}`}
              >
                <Avatar user={author} size="sm" />
                <div className={`flex max-w-[85%] flex-col ${mine ? "items-end" : "items-start"}`}>
                  <div
                    className={`mb-1 flex items-center gap-2 text-xs text-slate-400 ${mine ? "flex-row-reverse" : ""}`}
                  >
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {mine ? "You" : author?.username}
                    </span>
                    {author?.role && author.role !== "user" && (
                      <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700 dark:bg-brand-400/10 dark:text-brand-300">
                        {ROLES[author.role]}
                      </span>
                    )}
                    <span>{timeAgo(comment.createdAt)}</span>
                    {(mine || currentUser.role === "admin") && (
                      <button
                        type="button"
                        onClick={() => handleDelete(comment)}
                        className="rounded p-0.5 opacity-0 transition group-hover:opacity-100 hover:text-rose-600 focus:opacity-100"
                        aria-label="Delete comment"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere ${
                      mine
                        ? "rounded-tr-md bg-gradient-to-br from-brand-500 to-brand-600 text-white"
                        : "rounded-tl-md bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-200"
                    }`}
                  >
                    {comment.content}
                  </p>
                </div>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>

      {isClosed ? (
        <p className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500 dark:bg-white/[0.03]">
          <Lock className="h-4 w-4" /> This ticket is closed. The conversation is read-only.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6">
          <label htmlFor="comment" className="sr-only">
            Write a message
          </label>
          <div className="rounded-2xl border border-slate-200 bg-white transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15 dark:border-white/10 dark:bg-white/[0.03]">
            <textarea
              id="comment"
              rows={2}
              className="block w-full resize-none bg-transparent px-4 pt-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100"
              placeholder="Write a message…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSubmit(e)
              }}
            />
            <div className="flex items-center justify-between px-3 pb-3">
              <span className="hidden items-center gap-1 text-[11px] text-slate-400 sm:flex">
                <Kbd>Ctrl</Kbd> + <Kbd>Enter</Kbd> to send
              </span>
              <Button
                type="submit"
                size="sm"
                icon={Send}
                loading={sending}
                disabled={!content.trim()}
                className="ml-auto"
                aria-label="Send comment"
              >
                Send
              </Button>
            </div>
          </div>
        </form>
      )}
    </section>
  )
}
