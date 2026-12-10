import { initials } from "../../helpers/format"

const SIZES = { xs: "h-6 w-6 text-[10px]", sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-14 w-14 text-lg" }
// warna avatar konsisten per nama
const TONES = [
  "from-brand-400 to-brand-600",
  "from-violet-400 to-violet-600",
  "from-amber-400 to-orange-500",
  "from-emerald-400 to-teal-600",
  "from-rose-400 to-pink-600",
  "from-sky-400 to-blue-600",
]
const toneFor = (name = "") => TONES[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % TONES.length]

export default function Avatar({ user, size = "sm", ring = false }) {
  const ringClass = ring ? "ring-2 ring-white dark:ring-slate-900" : ""
  if (user?.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.username}
        referrerPolicy="no-referrer"
        className={`${SIZES[size]} ${ringClass} shrink-0 rounded-full object-cover`}
      />
    )
  }
  return (
    <span
      className={`${SIZES[size]} ${ringClass} inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-bold text-white ${toneFor(user?.username)}`}
      aria-hidden={!user}
      title={user?.username}
    >
      {initials(user?.username || "?")}
    </span>
  )
}
