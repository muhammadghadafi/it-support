import axios from "axios"
import baseUrl from "../constants/baseUrl"
import useAuth from "../stores/useAuth"

const api = axios.create({ baseURL: baseUrl })

api.interceptors.request.use((config) => {
  const { token } = useAuth.getState()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// token kadaluarsa -> logout otomatis
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && useAuth.getState().token) useAuth.getState().logout()
    return Promise.reject(error)
  },
)

export function errorMessage(error, fallback = "Something went wrong") {
  if (!error?.response) return "Cannot reach the server. Check your connection."
  return error.response.data?.message || fallback
}

// Error validasi per field dari server: { field: message }
export function fieldErrors(error) {
  const errors = error?.response?.data?.errors || []
  return Object.fromEntries(errors.map((e) => [e.field, e.message]))
}

export default api
