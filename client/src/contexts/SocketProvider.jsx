import { useEffect, useState } from "react"
import { toast } from "sonner"
import { socket } from "../socket/socket"
import { socketContext } from "./initialContext"
import useAuth from "../stores/useAuth"
import useNotifications from "../stores/useNotifications"

export default function SocketProvider({ children }) {
  const token = useAuth((state) => state.token)
  const addNotification = useNotifications((state) => state.add)
  const clearNotifications = useNotifications((state) => state.clear)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (!token) {
      clearNotifications()
      return
    }

    function handleConnect() {
      setIsConnected(true)
    }
    function handleDisconnect() {
      setIsConnected(false)
    }
    function handleNotification(notification) {
      addNotification(notification)
      toast(notification.message, { description: `#${notification.ticketId} · ${notification.title}` })
    }

    socket.auth = { token } // dibaca server di socket.handshake.auth
    socket.on("connect", handleConnect)
    socket.on("disconnect", handleDisconnect)
    socket.on("notification:new", handleNotification)
    socket.connect()

    return () => {
      socket.off("connect", handleConnect)
      socket.off("disconnect", handleDisconnect)
      socket.off("notification:new", handleNotification)
      socket.disconnect()
      setIsConnected(false)
    }
  }, [token, addNotification, clearNotifications])

  return <socketContext.Provider value={{ isConnected }}>{children}</socketContext.Provider>
}
