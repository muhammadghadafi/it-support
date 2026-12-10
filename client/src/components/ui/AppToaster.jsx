import { useContext } from "react"
import { Toaster } from "sonner"
import { themeContext } from "../../contexts/initialContext"

export default function AppToaster() {
  const { resolved } = useContext(themeContext)
  return (
    <Toaster
      theme={resolved}
      position="top-right"
      richColors
      closeButton
      toastOptions={{ className: "!rounded-2xl !font-sans", duration: 3500 }}
    />
  )
}
