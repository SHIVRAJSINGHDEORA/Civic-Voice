import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import { NotificationProvider } from '@/contexts/NotificationContext'
import { Toaster } from 'sonner'
import Navbar from '@/components/Navbar'
import ApiKeyNotification from '@/components/ApiKeyNotification'
import Home from '@/pages/Home'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import ReportIssue from '@/pages/ReportIssue'
import IssueDetail from '@/pages/IssueDetail'
import MapPage from '@/pages/MapPage'
import Dashboard from '@/pages/Dashboard'
import MyReports from '@/pages/MyReports'
import AdminPanel from '@/pages/AdminPanel'

function AppShell() {
  const location = useLocation()
  const isHomeMap = location.pathname === '/'

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className={isHomeMap ? '' : 'pt-20 pb-8'}>
        {!isHomeMap && <ApiKeyNotification />}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/report" element={<ReportIssue />} />
          <Route path="/issues/:id" element={<IssueDetail />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/my-reports" element={<MyReports />} />
          <Route path="/admin" element={<AdminPanel />} />
        </Routes>
      </main>
      {isHomeMap && <ApiKeyNotification floating />}
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <AppShell />
          <Toaster position="top-right" richColors />
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
