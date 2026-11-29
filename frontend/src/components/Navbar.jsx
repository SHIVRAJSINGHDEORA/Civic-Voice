import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X, Mic, Map, LayoutDashboard, FileText, ShieldCheck, LogOut, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = () => {
    logout()
    setMobileOpen(false)
    navigate('/')
  }

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
    }`

  return (
    <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg text-blue-700">
          <span className="text-2xl">🏛️</span>
          <span>Civic Voice</span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/" className={navLinkClass} end>
            Home
          </NavLink>
          <NavLink to="/report" className={navLinkClass}>
            <Mic className="h-4 w-4" />
            Report Issue
          </NavLink>
          <NavLink to="/map" className={navLinkClass}>
            <Map className="h-4 w-4" />
            Issue Map
          </NavLink>
          <NavLink to="/dashboard" className={navLinkClass}>
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </NavLink>
          {user && (
            <NavLink to="/my-reports" className={navLinkClass}>
              <FileText className="h-4 w-4" />
              My Reports
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="h-4 w-4" />
              Admin
            </NavLink>
          )}
        </nav>

        {/* Auth controls */}
        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                <User className="h-4 w-4 text-blue-600" />
                <span className="font-medium text-foreground">{user.name}</span>
              </span>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-1" />
                Logout
              </Button>
            </div>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">Log In</Link>
              </Button>
              <Button size="sm" asChild>
                <Link to="/register">Sign Up</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t bg-white px-4 py-3 space-y-1">
          <NavLink to="/" className={navLinkClass} onClick={() => setMobileOpen(false)} end>
            Home
          </NavLink>
          <NavLink to="/report" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <Mic className="h-4 w-4" /> Report Issue
          </NavLink>
          <NavLink to="/map" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <Map className="h-4 w-4" /> Issue Map
          </NavLink>
          <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <LayoutDashboard className="h-4 w-4" /> Dashboard
          </NavLink>
          {user && (
            <NavLink to="/my-reports" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <FileText className="h-4 w-4" /> My Reports
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <ShieldCheck className="h-4 w-4" /> Admin Panel
            </NavLink>
          )}
          <div className="pt-2 border-t flex items-center justify-between">
            {user ? (
              <>
                <span className="text-sm font-medium">{user.name}</span>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  Logout
                </Button>
              </>
            ) : (
              <div className="flex gap-2 w-full">
                <Button variant="outline" className="flex-1" asChild onClick={() => setMobileOpen(false)}>
                  <Link to="/login">Log In</Link>
                </Button>
                <Button className="flex-1" asChild onClick={() => setMobileOpen(false)}>
                  <Link to="/register">Sign Up</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
