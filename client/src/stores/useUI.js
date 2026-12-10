import { create } from "zustand"
import { devtools } from "zustand/middleware"

// State UI global: command palette & drawer menu mobile
const useUI = create(
  devtools(
    (set) => ({
      commandOpen: false,
      mobileNavOpen: false,
      setCommandOpen: (commandOpen) => set({ commandOpen }, false, "ui/setCommandOpen"),
      toggleCommand: () => set((state) => ({ commandOpen: !state.commandOpen }), false, "ui/toggleCommand"),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }, false, "ui/setMobileNavOpen"),
    }),
    { name: "ui" },
  ),
)

export default useUI
