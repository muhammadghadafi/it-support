import { create } from "zustand"
import { devtools } from "zustand/middleware"

const MAX_ITEMS = 30

// Notifikasi hanya disimpan di memori (hilang saat refresh), sesuai PLAN
const useNotifications = create(
  devtools(
    (set) => ({
      items: [],
      unread: 0,

      add: (notification) =>
        set(
          (state) => ({
            items: [{ ...notification, id: crypto.randomUUID(), read: false }, ...state.items].slice(0, MAX_ITEMS),
            unread: state.unread + 1,
          }),
          false,
          "notifications/add",
        ),

      markAllRead: () =>
        set(
          (state) => ({ items: state.items.map((item) => ({ ...item, read: true })), unread: 0 }),
          false,
          "notifications/markAllRead",
        ),

      clear: () => set({ items: [], unread: 0 }, false, "notifications/clear"),
    }),
    { name: "notifications" },
  ),
)

export default useNotifications
