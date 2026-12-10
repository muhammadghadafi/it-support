import { Navigate, Outlet } from "react-router"
import useAuth from "../../stores/useAuth"

// Halaman login/register tidak perlu dibuka lagi kalau sudah login
export default function GuestRoute() {
  const token = useAuth((state) => state.token)
  if (token) return <Navigate to="/" replace />
  return <Outlet />
}
