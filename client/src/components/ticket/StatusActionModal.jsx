import { useEffect, useState } from "react"
import { STATUSES } from "../../constants/ticket"
import Modal from "../ui/Modal"
import Button from "../ui/Button"
import { Textarea } from "../ui/Field"
import { StatusBadge } from "../ui/Badge"

const PLACEHOLDERS = {
  resolved: "What did you do to fix it?",
  closed: "Anything to add before closing?",
  in_progress: "What are you going to check first?",
}

// Konfirmasi perubahan status + catatan opsional
export default function StatusActionModal({ ticket, action, onClose, onConfirm, busy }) {
  const [note, setNote] = useState("")

  useEffect(() => {
    if (action) setNote("")
  }, [action])

  function handleSubmit(e) {
    e.preventDefault()
    onConfirm(action, note.trim())
  }

  return (
    <Modal
      open={Boolean(action)}
      onClose={onClose}
      title={action?.label}
      description={action && `Move ticket #${ticket.id} to ${STATUSES[action.status].label}.`}
    >
      {action && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 dark:bg-white/[0.03]">
            <StatusBadge status={ticket.status} />
            <span className="text-slate-400">→</span>
            <StatusBadge status={action.status} />
          </div>
          <Textarea
            label="Note (optional)"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={PLACEHOLDERS[action.status] || "Add a short note…"}
            autoFocus
          />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant={action.variant === "danger" ? "danger" : "primary"} loading={busy}>
              Confirm
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
