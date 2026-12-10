import { motion } from "motion/react"
import { fadeUp } from "../../constants/motion"
import AnimatedNumber from "../ui/AnimatedNumber"

const TONES = {
  brand: "from-brand-400 to-brand-600 shadow-brand-500/30",
  amber: "from-amber-400 to-orange-500 shadow-orange-500/30",
  emerald: "from-emerald-400 to-teal-600 shadow-emerald-500/30",
  violet: "from-violet-400 to-indigo-600 shadow-violet-500/30",
  rose: "from-rose-400 to-pink-600 shadow-rose-500/30",
  slate: "from-slate-400 to-slate-600 shadow-slate-500/30",
}

// Tile angka: angka menghitung naik, kartu sedikit terangkat saat hover
export default function StatTile({ label, value, display, hint, icon: Icon, tone = "brand" }) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className="surface group relative overflow-hidden p-5"
    >
      <div
        className={`pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-gradient-to-br opacity-[0.08] blur-xl transition-opacity duration-300 group-hover:opacity-20 ${TONES[tone]}`}
      />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        {Icon && (
          <span className={`rounded-xl bg-gradient-to-br p-2 text-white shadow-lg ${TONES[tone]}`}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="relative mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
        {display ?? <AnimatedNumber value={value} />}
      </p>
      {hint && <p className="relative mt-1 text-xs text-slate-500">{hint}</p>}
    </motion.div>
  )
}
