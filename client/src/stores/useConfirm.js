import { create } from "zustand"
import { devtools } from "zustand/middleware"

// Dialog konfirmasi global: const ok = await useConfirm.getState().ask({...})
const useConfirm = create(
  devtools(
    (set, get) => ({
      open: false,
      options: {},
      resolver: null,

      ask: (options) =>
        new Promise((resolve) => {
          set({ open: true, options, resolver: resolve }, false, "confirm/ask")
        }),

      answer: (value) => {
        get().resolver?.(value)
        set({ open: false, resolver: null }, false, "confirm/answer")
      },
    }),
    { name: "confirm" },
  ),
)

export const confirm = (options) => useConfirm.getState().ask(options)

export default useConfirm
