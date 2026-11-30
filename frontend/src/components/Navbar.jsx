import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X, Mic, Map, LayoutDashboard, FileText, ShieldCheck, LogOut, Globe } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { getLanguageMeta } from '@/lib/i18n'

export default function Navbar({ hidden = false }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  if (hidden) return null

  const handleLogout = () => {
    logout()
    setMobileOpen(false)
    navigate('/')
  }

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
      isActive
        ? 'bg-tangerine text-white shadow-sm'
        : 'text-sand/80 hover:text-white hover:bg-white/10'
    }`

  const langMeta = user ? getLanguageMeta(user.preferredLanguage) : null

  return (
    <header className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[94vw] max-w-5xl pointer-events-none">
      {/* Floating Oval Pill Bar */}
      <div className="pointer-events-auto mx-auto rounded-full bg-navy/95 text-sand backdrop-blur-md border border-sand/15 shadow-2xl px-3 sm:px-4 h-12 sm:h-13 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2 font-bold text-sm sm:text-base text-sand pl-1 shrink-0">
          <span className="h-7 w-7 rounded-full bg-tangerine flex items-center justify-center text-white text-xs font-extrabold shadow-sm">
            CV
          </span>
          <span className="tracking-tight">Civic Voice</span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/" className={navLinkClass} end>
            <Map className="h-3.5 w-3.5" />
            Explore
          </NavLink>
          <NavLink to="/report" className={navLinkClass}>
            <Mic className="h-3.5 w-3.5" />
            Report
          </NavLink>
          <NavLink to="/dashboard" className={navLinkClass}>
            <LayoutDashboard className="h-3.5 w-3.5" />
            Analytics
          </NavLink>
          {user && (
            <NavLink to="/my-reports" className={navLinkClass}>
              <FileText className="h-3.5 w-3.5" />
              My Reports
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </NavLink>
          )}
        </nav>

        {/* Auth controls */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          {user ? (
            <div className="flex items-center gap-2">
              {langMeta && (
                <span
                  title={`Preferred Language: ${langMeta.label}`}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-sand/90"
                >
                  <Globe className="h-3 w-3 text-tangerine" />
                  {langMeta.native}
                </span>
              )}
              <span className="text-xs font-medium text-sand/90 max-w-[110px] truncate">
                {user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="h-8 w-8 rounded-full bg-white/10 hover:bg-tangerine text-sand hover:text-white flex items-center justify-center transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-full text-xs font-medium text-sand/85 hover:text-white hover:bg-white/10 transition-colors"
              >
                Log In
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-tangerine hover:bg-tangerine-hover text-white transition-colors shadow-sm"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden h-8 w-8 rounded-full text-sand hover:bg-white/10 hover:text-white"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
      </div>

      {/* Mobile floating dropdown */}
      {mobileOpen && (
        <div className="pointer-events-auto md:hidden mt-2 rounded-2xl bg-navy/95 text-sand backdrop-blur-md border border-sand/15 shadow-2xl p-3 space-y-1">
          <NavLink to="/" className={navLinkClass} onClick={() => setMobileOpen(false)} end>
            <Map className="h-4 w-4" /> Explore Map
          </NavLink>
          <NavLink to="/report" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <Mic className="h-4 w-4" /> Report Issue
          </NavLink>
          <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <LayoutDashboard className="h-4 w-4" /> Analytics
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
          <div className="pt-2 mt-2 border-t border-sand/15 flex items-center justify-between gap-2">
            {user ? (
              <>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium">{user.name}</span>
                  {langMeta && (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px]">{langMeta.native}</span>
                  )}
                </div>
                <Button
                  size="sm"
                  onClick={handleLogout}
                  className="rounded-full bg-tangerine hover:bg-tangerine-hover text-white h-8 px-3 text-xs"
                >
                  Logout
                </Button>
              </>
            ) : (
              <div className="flex gap-2 w-full">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-1.5 rounded-full border border-sand/25 text-xs font-medium hover:bg-white/10"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-1.5 rounded-full bg-tangerine text-white text-xs font-semibold"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
