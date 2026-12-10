import { useEffect, useState } from "react"
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react"
import { Bot, CheckCircle2, MessageSquare, Sparkles, Zap } from "lucide-react"
import Logo from "../layout/Logo"

const FEED = [
  { icon: Zap, text: "Rudi started working on #042 · Laptop won't boot", tone: "text-amber-300" },
  { icon: MessageSquare, text: "Sari replied on #039 · VPN error 809", tone: "text-sky-300" },
  { icon: CheckCircle2, text: "Maya resolved #037 · Outlook not syncing", tone: "text-emerald-300" },
  { icon: Bot, text: "AI suggested Network · High for #043", tone: "text-violet-300" },
]

function FloatingCard({ className, depth, x, y, children }) {
  const tx = useTransform(x, (v) => v * depth)
  const ty = useTransform(y, (v) => v * depth)
  return (
    <motion.div style={{ x: tx, y: ty }} className={`absolute ${className}`}>
      <div className="animate-float rounded-2xl border border-white/10 bg-white/[0.07] p-4 shadow-2xl backdrop-blur-md">
        {children}
      </div>
    </motion.div>
  )
}

// Panel kiri halaman login/register: gradient bergerak, kartu melayang (parallax), feed live
export default function AuthShowcase() {
  const [feedIndex, setFeedIndex] = useState(0)
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const x = useSpring(mouseX, { stiffness: 60, damping: 20 })
  const y = useSpring(mouseY, { stiffness: 60, damping: 20 })

  useEffect(() => {
    const timer = setInterval(() => setFeedIndex((i) => (i + 1) % FEED.length), 2600)
    return () => clearInterval(timer)
  }, [])

  function handleMouseMove(e) {
    const rect = e.currentTarget.getBoundingClientRect()
    mouseX.set((e.clientX - rect.left - rect.width / 2) / 25)
    mouseY.set((e.clientY - rect.top - rect.height / 2) / 25)
  }

  const item = FEED[feedIndex]

  return (
    <section
      onMouseMove={handleMouseMove}
      className="relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:flex lg:flex-col lg:justify-between"
    >
      {/* gradient mesh bergerak pelan */}
      <motion.div
        className="pointer-events-none absolute -top-40 -left-40 h-[36rem] w-[36rem] rounded-full bg-brand-500/30 blur-3xl"
        animate={{ x: [0, 60, 0], y: [0, 40, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="pointer-events-none absolute -right-32 bottom-0 h-[30rem] w-[30rem] rounded-full bg-violet-600/25 blur-3xl"
        animate={{ x: [0, -50, 0], y: [0, -30, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />

      <Logo className="relative" />

      <div className="relative h-72">
        <FloatingCard className="top-0 left-0 w-72" depth={1.2} x={x} y={y}>
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-xs text-slate-400">#043</span>
            <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
              In Progress
            </span>
          </div>
          <p className="text-sm font-semibold">Wi-Fi drops in meeting room 5</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-brand-400 to-lime-300"
              animate={{ width: ["20%", "75%", "20%"] }}
              transition={{ duration: 6, repeat: Infinity }}
            />
          </div>
        </FloatingCard>

        <FloatingCard className="top-24 right-4 w-64 [animation-delay:-2s]" depth={-1.6} x={x} y={y}>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-violet-300">
            <Sparkles className="h-3.5 w-3.5" /> AI suggestion
          </p>
          <p className="text-xs leading-relaxed text-slate-300">
            1. Forget KANTOR-5G and reconnect
            <br />
            2. Update the Wi-Fi driver
            <br />
            3. Restart the laptop
          </p>
        </FloatingCard>

        <FloatingCard className="bottom-0 left-16 w-60 [animation-delay:-4s]" depth={0.8} x={x} y={y}>
          <p className="text-xs text-slate-400">Avg. resolution</p>
          <p className="mt-1 text-2xl font-bold">
            3.2<span className="text-base text-slate-400"> h</span>
          </p>
          <div className="mt-2 flex h-8 items-end gap-1">
            {[40, 65, 30, 80, 55, 90, 70].map((h, i) => (
              <motion.span
                key={i}
                className="flex-1 rounded-sm bg-brand-400/70"
                initial={{ height: 0 }}
                animate={{ height: `${h}%` }}
                transition={{ delay: 0.4 + i * 0.07, type: "spring", stiffness: 120 }}
              />
            ))}
          </div>
        </FloatingCard>
      </div>

      <div className="relative">
        <h2 className="max-w-md text-4xl leading-tight font-bold text-white">
          IT problems,{" "}
          <span className="bg-gradient-to-r from-brand-300 to-lime-300 bg-clip-text text-transparent">
            solved in real time.
          </span>
        </h2>
        <p className="mt-3 max-w-md text-slate-400">
          Report an issue, get AI first-aid tips instantly, and watch technicians fix it live.
        </p>

        <div className="mt-8 flex h-11 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 backdrop-blur">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-lime-400" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-lime-400" />
          </span>
          <AnimatePresence mode="wait">
            <motion.p
              key={feedIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="flex items-center gap-2 truncate text-sm text-slate-300"
            >
              <item.icon className={`h-4 w-4 shrink-0 ${item.tone}`} /> {item.text}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
