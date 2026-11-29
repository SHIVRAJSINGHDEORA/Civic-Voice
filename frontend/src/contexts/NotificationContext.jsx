import React, { createContext, useContext, useState, useEffect } from 'react'
import api from '@/lib/api'

const ConfigContext = createContext(null)

export function ConfigProvider({ children }) {
  const [config, setConfig] = useState({
    mapboxAvailable: !!import.meta.env.VITE_MAPBOX_TOKEN,
    mapboxToken: import.meta.env.VITE_MAPBOX_TOKEN || '',
    cloudinaryAvailable: false,
    whisperAvailable: false,
    aiAvailable: false,
    loaded: false,
  })

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const { data } = await api.get('/config')
        setConfig({
          mapboxAvailable: !!(data.mapboxAvailable || import.meta.env.VITE_MAPBOX_TOKEN),
          mapboxToken: import.meta.env.VITE_MAPBOX_TOKEN || data.mapboxToken || '',
          cloudinaryAvailable: data.cloudinaryAvailable ?? false,
          whisperAvailable: data.whisperAvailable ?? false,
          aiAvailable: data.aiAvailable ?? false,
          loaded: true,
        })
      } catch {
        // Backend not reachable — fallback to client env / demo mode
        setConfig({
          mapboxAvailable: !!import.meta.env.VITE_MAPBOX_TOKEN,
          mapboxToken: import.meta.env.VITE_MAPBOX_TOKEN || '',
          cloudinaryAvailable: false,
          whisperAvailable: false,
          aiAvailable: false,
          loaded: true,
        })
      }
    }
    fetchConfig()
  }, [])

  return <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>
}

export const NotificationProvider = ConfigProvider

export function useConfig() {
  const context = useContext(ConfigContext)
  if (!context) throw new Error('useConfig must be used within a NotificationProvider')
  return context
}
