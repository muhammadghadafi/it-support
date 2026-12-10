import { lazy, Suspense } from "react"
import { BrowserRouter, Route, Routes } from "react-router"
import BaseLayout from "./views/BaseLayout"
import Login from "./views/Login"
import Register from "./views/Register"
import NotFound from "./views/NotFound"
import ProtectedRoute from "./components/layout/ProtectedRoute"
import RoleRoute from "./components/layout/RoleRoute"
import GuestRoute from "./components/layout/GuestRoute"

// Halaman dimuat saat dibuka (code splitting): recharts, dnd & markdown tidak ikut bundle awal
const Dashboard = lazy(() => import("./views/Dashboard"))
const TicketList = lazy(() => import("./views/TicketList"))
const TicketForm = lazy(() => import("./views/TicketForm"))
const TicketDetail = lazy(() => import("./views/TicketDetail"))
const ArticleList = lazy(() => import("./views/ArticleList"))
const ArticleDetail = lazy(() => import("./views/ArticleDetail"))
const ArticleForm = lazy(() => import("./views/ArticleForm"))
const AdminUsers = lazy(() => import("./views/AdminUsers"))
const AdminCategories = lazy(() => import("./views/AdminCategories"))

export default function App() {
  return (
    <BrowserRouter>
      <Suspense>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<BaseLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/tickets" element={<TicketList />} />
              <Route path="/tickets/new" element={<TicketForm />} />
              <Route path="/tickets/:id" element={<TicketDetail />} />
              <Route path="/tickets/:id/edit" element={<TicketForm />} />
              <Route path="/kb" element={<ArticleList />} />
              <Route path="/kb/:id" element={<ArticleDetail />} />

              <Route element={<RoleRoute roles={["technician", "admin"]} />}>
                <Route path="/kb/new" element={<ArticleForm />} />
                <Route path="/kb/:id/edit" element={<ArticleForm />} />
              </Route>

              <Route element={<RoleRoute roles={["admin"]} />}>
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="/admin/categories" element={<AdminCategories />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
