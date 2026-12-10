import { Navigate, Outlet, useLocation } from "react-router"
import useAuth from "../../stores/useAuth"

export default function ProtectedRoute() {
  const token = useAuth((state) => state.token)
  const location = useLocation()
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}
