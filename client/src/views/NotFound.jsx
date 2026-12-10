import { motion } from "motion/react"
import { Compass, Home } from "lucide-react"
import Button from "../components/ui/Button"

export default function NotFound() {
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <motion.div
        initial={{ rotate: -20, scale: 0.8, opacity: 0 }}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 14 }}
        className="relative mb-6"
      >
        <span className="absolute inset-0 rounded-3xl bg-brand-400/30 blur-2xl" />
        <span className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-400 to-brand-700 text-white">
          <motion.span animate={{ rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: "linear" }}>
            <Compass className="h-9 w-9" />
          </motion.span>
        </span>
      </motion.div>
      <p className="font-mono text-sm font-semibold text-brand-600 dark:text-brand-400">404</p>
      <h1 className="mt-1 text-2xl font-bold">This page went off the grid</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        The page you are looking for doesn't exist or has been moved.
      </p>
      <Button to="/" icon={Home} className="mt-6">
        Back to overview
      </Button>
    </div>
  )
}
