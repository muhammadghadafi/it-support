import { BookOpen, FolderTree, LayoutDashboard, PlusCircle, Ticket, Users } from "lucide-react"

// Menu dipakai Sidebar & Command Palette
export const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/tickets", label: "Tickets", icon: Ticket },
  { to: "/kb", label: "Knowledge Base", icon: BookOpen },
  { to: "/admin/users", label: "Users", icon: Users, roles: ["admin"] },
  { to: "/admin/categories", label: "Categories", icon: FolderTree, roles: ["admin"] },
]

export const QUICK_ACTIONS = [{ to: "/tickets/new", label: "Report a new issue", icon: PlusCircle, shortcut: "N" }]

export const navFor = (role) => NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role))
