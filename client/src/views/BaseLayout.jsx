import { Suspense, useEffect } from "react"
import { useLocation, useNavigate, useOutlet } from "react-router"
import { AnimatePresence, motion } from "motion/react"
import { X } from "lucide-react"
import useAuth from "../stores/useAuth"
import useUI from "../stores/useUI"
import { confirm } from "../stores/useConfirm"
import api from "../helpers/api"
import { pageTransition } from "../constants/motion"
import Sidebar from "../components/layout/Sidebar"
import Topbar from "../components/layout/Topbar"
import CommandPalette from "../components/layout/CommandPalette"
import PageSkeleton from "../components/layout/PageSkeleton"

export default function BaseLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const outlet = useOutlet() // dibekukan per halaman supaya animasi keluar tidak menampilkan halaman baru
  const setUser = useAuth((state) => state.setUser)
  const logout = useAuth((state) => state.logout)
  const mobileNavOpen = useUI((state) => state.mobileNavOpen)
  const setMobileNavOpen = useUI((state) => state.setMobileNavOpen)

  // Profil disegarkan sekali supaya perubahan role oleh admin ikut terbawa
  async function fetchMe() {
    try {
      const { data } = await api.get("/auth/me")
      setUser(data.user)
    } catch {
      // 401 sudah ditangani interceptor (logout otomatis)
    }
  }

  useEffect(() => {
    fetchMe()
  }, [])

  useEffect(() => {
    setMobileNavOpen(false)
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  async function handleLogout() {
    const ok = await confirm({
      title: "Log out?",
      description: "You will need to sign in again to see your tickets.",
      confirmText: "Log out",
    })
    if (!ok) return
    logout()
    navigate("/login")
  }

  return (
    <div className="min-h-screen lg:pl-[17rem]">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[17rem] lg:block">
        <Sidebar onLogout={handleLogout} />
      </aside>

      {/* Drawer mobile */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
            />
            <motion.aside
              className="absolute inset-y-0 left-0 w-[17rem] shadow-2xl"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
            >
              <Sidebar onLogout={handleLogout} onNavigate={() => setMobileNavOpen(false)} />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="absolute top-4 -right-12 rounded-xl bg-white/10 p-2 text-white backdrop-blur"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <Topbar />

      <main className="relative mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={location.pathname} {...pageTransition}>
            <Suspense fallback={<PageSkeleton />}>{outlet}</Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      <CommandPalette />
    </div>
  )
}
