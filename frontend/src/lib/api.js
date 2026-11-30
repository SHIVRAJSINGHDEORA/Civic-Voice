import axios from 'axios'

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')
const baseURL = rawApiUrl
  ? (rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`)
  : '/api'

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor: attach JWT from localStorage if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('civic-voice-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor: on 401, clear token
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('civic-voice-token')
    }
    return Promise.reject(err)
  }
)

export default api
