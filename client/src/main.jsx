import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { MotionConfig } from "motion/react"
import "./index.css"
import App from "./App.jsx"
import ThemeProvider from "./contexts/ThemeProvider.jsx"
import SocketProvider from "./contexts/SocketProvider.jsx"
import AppToaster from "./components/ui/AppToaster.jsx"
import ConfirmDialog from "./components/ui/ConfirmDialog.jsx"

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <SocketProvider>
        {/* hormati pengaturan "kurangi gerak" di OS */}
        <MotionConfig reducedMotion="user">
          <App />
          <ConfirmDialog />
          <AppToaster />
        </MotionConfig>
      </SocketProvider>
    </ThemeProvider>
  </StrictMode>,
)
