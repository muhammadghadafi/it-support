import { Navigate, Outlet } from "react-router"
import useAuth from "../../stores/useAuth"

// Navguard per role hanya untuk UX, server tetap mengecek role
export default function RoleRoute({ roles }) {
  const user = useAuth((state) => state.user)
  if (!roles.includes(user?.role)) return <Navigate to="/" replace />
  return <Outlet />
}
