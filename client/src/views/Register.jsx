import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { ArrowRight, Building2, Lock, Mail, User } from "lucide-react"
import { toast } from "sonner"
import api, { errorMessage, fieldErrors } from "../helpers/api"
import AuthShell from "../components/auth/AuthShell"
import Button from "../components/ui/Button"
import { Input } from "../components/ui/Field"

// Kekuatan password sederhana untuk indikator
function strength(password) {
  let score = 0
  if (password.length >= 6) score++
  if (password.length >= 10) score++
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score++
  return score
}
const STRENGTH = ["Too short", "Weak", "Okay", "Good", "Strong"]
const STRENGTH_COLOR = ["bg-rose-500", "bg-rose-500", "bg-amber-500", "bg-brand-500", "bg-emerald-500"]

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: "", email: "", department: "", password: "" })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: undefined })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      setLoading(true)
      await api.post("/auth/register", form)
      toast.success("Account created", { description: "Sign in with your new account." })
      navigate("/login")
    } catch (error) {
      const next = fieldErrors(error)
      setErrors(Object.keys(next).length ? next : { form: errorMessage(error) })
    } finally {
      setLoading(false)
    }
  }

  const score = strength(form.password)

  return (
    <AuthShell title="Create your account" subtitle="Register as an employee to submit and track IT tickets.">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errors.form && (
          <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            {errors.form}
          </p>
        )}
        <Input
          label="Full name"
          name="username"
          icon={User}
          autoComplete="name"
          value={form.username}
          onChange={handleChange}
          error={errors.username}
        />
        <Input
          label="Work email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
        <Input
          label="Department"
          name="department"
          icon={Building2}
          placeholder="Optional"
          value={form.department}
          onChange={handleChange}
        />
        <div>
          <Input
            label="Password"
            name="password"
            type="password"
            icon={Lock}
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
          />
          {form.password && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4].map((n) => (
                  <span
                    key={n}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${n <= score ? STRENGTH_COLOR[score] : "bg-slate-200 dark:bg-white/10"}`}
                  />
                ))}
              </div>
              <span className="w-16 text-right text-xs text-slate-500">{STRENGTH[score]}</span>
            </div>
          )}
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Create account <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-slate-500">
        Already registered?{" "}
        <Link to="/login" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
