import { AlertTriangle, HelpCircle } from "lucide-react"
import useConfirm from "../../stores/useConfirm"
import Modal from "./Modal"
import Button from "./Button"

// Dipasang sekali di main.jsx; dipanggil lewat confirm({...}) dari stores/useConfirm
export default function ConfirmDialog() {
  const open = useConfirm((state) => state.open)
  const options = useConfirm((state) => state.options)
  const answer = useConfirm((state) => state.answer)
  const { title, description, confirmText = "Confirm", danger = false } = options
  const Icon = danger ? AlertTriangle : HelpCircle

  return (
    <Modal open={open} onClose={() => answer(false)} size="sm">
      <div className="flex flex-col items-center text-center">
        <span
          className={`mb-4 rounded-2xl p-3 ${
            danger
              ? "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
              : "bg-brand-50 text-brand-600 dark:bg-brand-400/10 dark:text-brand-300"
          }`}
        >
          <Icon className="h-6 w-6" />
        </span>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="mt-1.5 text-sm text-slate-500">{description}</p>}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => answer(false)}>
          Cancel
        </Button>
        <Button variant={danger ? "danger" : "primary"} onClick={() => answer(true)} autoFocus>
          {confirmText}
        </Button>
      </div>
    </Modal>
  )
}
