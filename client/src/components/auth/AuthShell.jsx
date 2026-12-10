import { motion } from "motion/react"
import { fadeUp, stagger } from "../../constants/motion"
import AuthShowcase from "./AuthShowcase"
import Logo from "../layout/Logo"
import ThemeToggle from "../layout/ThemeToggle"

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <AuthShowcase />
      <section className="relative flex items-center justify-center px-5 py-12">
        <div className="absolute top-5 right-5">
          <ThemeToggle />
        </div>
        <motion.div variants={stagger(0.07)} initial="hidden" animate="show" className="w-full max-w-[400px]">
          <motion.div variants={fadeUp} className="mb-8 text-slate-900 lg:hidden dark:text-white">
            <Logo />
          </motion.div>
          <motion.h1 variants={fadeUp} className="text-3xl font-bold tracking-tight">
            {title}
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-2 mb-8 text-slate-500 dark:text-slate-400">
            {subtitle}
          </motion.p>
          <motion.div variants={fadeUp}>{children}</motion.div>
        </motion.div>
      </section>
    </div>
  )
}
