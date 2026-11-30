import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '@/lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('civic-voice-token'))
  const [loading, setLoading] = useState(true)

  // Restore session on mount
  useEffect(() => {
    const restoreSession = async () => {
      const storedToken = localStorage.getItem('civic-voice-token')
      if (!storedToken) {
        setLoading(false)
        return
      }
      try {
        const { data } = await api.get('/auth/me')
        setUser(data.user)
        setToken(storedToken)
      } catch {
        localStorage.removeItem('civic-voice-token')
        setToken(null)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }
    restoreSession()
  }, [])

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    localStorage.setItem('civic-voice-token', data.token)
    setToken(data.token)
    setUser(data.user)
    return data
  }, [])

  const register = useCallback(async (name, email, password, preferredLanguage = 'en') => {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password,
      preferredLanguage,
    })
    localStorage.setItem('civic-voice-token', data.token)
    setToken(data.token)
    setUser(data.user)
    return data
  }, [])

  const updatePreferredLanguage = useCallback(async (preferredLanguage) => {
    const { data } = await api.patch('/auth/language', { preferredLanguage })
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('civic-voice-token')
    setToken(null)
    setUser(null)
  }, [])

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    updatePreferredLanguage,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
