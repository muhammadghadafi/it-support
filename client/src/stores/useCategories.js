import { create } from "zustand"
import { devtools } from "zustand/middleware"
import api, { errorMessage } from "../helpers/api"

// Kategori dipakai di banyak halaman (filter, form tiket, KB, admin)
const useCategories = create(
  devtools(
    (set, get) => ({
      categories: [],
      loaded: false,
      error: "",

      fetchCategories: async (force = false) => {
        if (get().loaded && !force) return
        try {
          const { data } = await api.get("/categories")
          set({ categories: data.data, loaded: true, error: "" }, false, "categories/fetchSuccess")
        } catch (error) {
          set({ error: errorMessage(error) }, false, "categories/fetchFailed")
        }
      },
    }),
    { name: "categories" },
  ),
)

export default useCategories
