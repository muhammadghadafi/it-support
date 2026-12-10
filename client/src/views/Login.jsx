import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router"
import { AnimatePresence, motion } from "motion/react"
import { ArrowRight, Headset, Lock, Mail, ShieldCheck, Wrench } from "lucide-react"
import { toast } from "sonner"
import api, { errorMessage } from "../helpers/api"
import useAuth from "../stores/useAuth"
import AuthShell from "../components/auth/AuthShell"
import GoogleButton from "../components/auth/GoogleButton"
import Button from "../components/ui/Button"
import { Input } from "../components/ui/Field"

const DEMO_ACCOUNTS = [
  { label: "Employee", email: "user1@helpdesk.test", icon: Headset, hint: "Reports issues" },
  { label: "Technician", email: "tech1@helpdesk.test", icon: Wrench, hint: "Fixes tickets" },
  { label: "Admin", email: "admin@helpdesk.test", icon: ShieldCheck, hint: "Sees everything" },
]

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const login = useAuth((state) => state.login)
  const [form, setForm] = useState({ email: "", password: "" })
  const [loading, setLoading] = useState("")
  const [error, setError] = useState("")

  function finishLogin(data) {
    login(data)
    toast.success(`Welcome back, ${data.user.username.split(" ")[0]}!`)
    navigate(location.state?.from || "/", { replace: true })
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function submitLogin(credentials, source) {
    try {
      setLoading(source)
      setError("")
      const { data } = await api.post("/auth/login", credentials)
      finishLogin(data)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setLoading("")
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    submitLogin(form, "form")
  }

  function handleDemo(email) {
    setForm({ email, password: "password123" })
    submitLogin({ email, password: "password123" }, email)
  }

  async function handleGoogle(googleToken) {
    try {
      setError("")
      const { data } = await api.post("/auth/google", { googleToken })
      finishLogin(data)
    } catch (error) {
      setError(errorMessage(error))
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to report or resolve IT issues.">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto", x: [0, -6, 6, -4, 0] }}
              exit={{ opacity: 0, height: 0 }}
              className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
              role="alert"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
        <Input
          label="Email"
          id="email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@company.com"
          value={form.email}
          onChange={handleChange}
        />
        <Input
          label="Password"
          id="password"
          name="password"
          type="password"
          icon={Lock}
          autoComplete="current-password"
          placeholder="••••••••"
          value={form.password}
          onChange={handleChange}
        />
        <Button type="submit" size="lg" className="w-full" loading={loading === "form"}>
          Sign in <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
        <>
          <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" /> or{" "}
            <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
          </div>
          <GoogleButton onCredential={handleGoogle} />
        </>
      )}

      <div className="mt-8">
        <p className="mb-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">One-click demo</p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map(({ label, email, icon: Icon, hint }) => (
            <motion.button
              key={email}
              type="button"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => handleDemo(email)}
              disabled={Boolean(loading)}
              className="focus-ring group surface flex flex-col items-center gap-1.5 px-2 py-3.5 text-center transition hover:border-brand-300 disabled:opacity-60 dark:hover:border-brand-400/40"
            >
              <span className="rounded-xl bg-slate-100 p-2 text-slate-500 transition group-hover:bg-brand-500 group-hover:text-white dark:bg-white/[0.06]">
                <Icon className={`h-4 w-4 ${loading === email ? "animate-pulse" : ""}`} />
              </span>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{label}</span>
              <span className="text-[11px] text-slate-400">{hint}</span>
            </motion.button>
          ))}
        </div>
      </div>

      <p className="mt-8 text-center text-sm text-slate-500">
        New here?{" "}
        <Link to="/register" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}
