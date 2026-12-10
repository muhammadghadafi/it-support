import { useContext } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Monitor, Moon, Sun } from "lucide-react"
import { themeContext } from "../../contexts/initialContext"

const ORDER = ["light", "dark", "system"]
const ICONS = { light: Sun, dark: Moon, system: Monitor }

export default function ThemeToggle() {
  const { theme, setTheme } = useContext(themeContext)
  const Icon = ICONS[theme]
  const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length]

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      className="focus-ring relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
      aria-label={`Theme: ${theme}. Switch to ${next}`}
      title={`Theme: ${theme}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ y: 14, rotate: -90, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          exit={{ y: -14, rotate: 90, opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <Icon className="h-[18px] w-[18px]" />
        </motion.span>
      </AnimatePresence>
    </button>
  )
}
