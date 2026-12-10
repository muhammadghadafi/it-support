import { create } from "zustand"
import { devtools } from "zustand/middleware"

function readUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null")
  } catch {
    return null
  }
}

const useAuth = create(
  devtools(
    (set) => ({
      token: localStorage.getItem("access_token"),
      user: readUser(),

      login: ({ access_token, user }) => {
        localStorage.setItem("access_token", access_token)
        localStorage.setItem("user", JSON.stringify(user))
        set({ token: access_token, user }, false, "auth/login")
      },

      setUser: (user) => {
        localStorage.setItem("user", JSON.stringify(user))
        set({ user }, false, "auth/setUser")
      },

      logout: () => {
        localStorage.removeItem("access_token")
        localStorage.removeItem("user")
        set({ token: null, user: null }, false, "auth/logout")
      },
    }),
    { name: "auth" },
  ),
)

export default useAuth
