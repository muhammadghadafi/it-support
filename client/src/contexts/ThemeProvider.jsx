import { useEffect, useState } from "react"
import { themeContext } from "./initialContext"

const media = () => window.matchMedia("(prefers-color-scheme: dark)")

export default function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "system")
  const [systemDark, setSystemDark] = useState(() => media().matches)

  // ikuti perubahan tema OS saat mode "system"
  useEffect(() => {
    const query = media()
    function handleChange(e) {
      setSystemDark(e.matches)
    }
    query.addEventListener("change", handleChange)
    return () => query.removeEventListener("change", handleChange)
  }, [])

  const resolved = theme === "system" ? (systemDark ? "dark" : "light") : theme

  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark")
    localStorage.setItem("theme", theme)
  }, [theme, resolved])

  return <themeContext.Provider value={{ theme, resolved, setTheme }}>{children}</themeContext.Provider>
}
