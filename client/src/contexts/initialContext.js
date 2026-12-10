import { createContext } from "react"

export const socketContext = createContext({ isConnected: false })
export const themeContext = createContext({ theme: "system", resolved: "light", setTheme: () => {} })
