import { motion } from "motion/react"
import { fadeUp } from "../../constants/motion"

// Kartu dasar; ikut animasi stagger kalau parent memakai variants
export default function Card({ className = "", children, hover = false, as = "section", ...props }) {
  const Component = motion[as]
  return (
    <Component
      variants={fadeUp}
      whileHover={hover ? { y: -3, boxShadow: "var(--shadow-lift)" } : undefined}
      className={`surface ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
}

export function CardHeader({ title, description, icon: Icon, actions }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5">
      <div className="flex items-center gap-2.5">
        {Icon && (
          <span className="rounded-lg bg-slate-100 p-1.5 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400">
            <Icon className="h-4 w-4" />
          </span>
        )}
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && <p className="text-xs text-slate-500">{description}</p>}
        </div>
      </div>
      {actions}
    </div>
  )
}
