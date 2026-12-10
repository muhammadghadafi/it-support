import { motion } from "motion/react"
import { fadeUp, stagger } from "../../constants/motion"

export default function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <motion.div
      variants={stagger(0.06)}
      initial="hidden"
      animate="show"
      className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div>
        {eyebrow && (
          <motion.p
            variants={fadeUp}
            className="mb-1.5 text-xs font-semibold tracking-wider text-brand-600 uppercase dark:text-brand-400"
          >
            {eyebrow}
          </motion.p>
        )}
        <motion.h1 variants={fadeUp} className="text-2xl font-bold tracking-tight sm:text-[28px]">
          {title}
        </motion.h1>
        {description && (
          <motion.p variants={fadeUp} className="mt-1.5 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            {description}
          </motion.p>
        )}
      </div>
      {actions && (
        <motion.div variants={fadeUp} className="flex flex-wrap gap-2">
          {actions}
        </motion.div>
      )}
    </motion.div>
  )
}
