import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'

import { useAuth } from '../auth/AuthContext'
import { useSubscription } from '../subscription/SubscriptionContext'
import { initials } from '../lib/format'
import { Icon, type IconName } from './Icon'
import { Logo } from './Logo'
import { ThemeToggle } from '../theme/ThemeToggle'

interface NavItem {
  to: string
  label: string
  icon: IconName
  end?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Bosh sahifa', icon: 'home', end: true },
  { to: '/history', label: 'Tarix', icon: 'history' },
  { to: '/subscription', label: 'Tarif', icon: 'sparkles' },
]

export function AppLayout() {
  const { user, logout } = useAuth()
  const { subscription } = useSubscription()
  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  async function handleLogout() {
    if (loggingOut) {
      return
    }
    setLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  const displayName = user?.username?.trim() || user?.login || 'Foydalanuvchi'
  const planLabel = subscription?.plan.name ?? 'Free'
  const navItems: NavItem[] = user?.is_staff ? [...NAV_ITEMS, { to: '/admin', label: 'Boshqaruv', icon: 'shield' }] : NAV_ITEMS

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Asosiy mazmunga o‘tish
      </a>

      <header className="site-header">
        <div className="container site-header-inner">
          <Logo />

          <nav className="main-nav" aria-label="Asosiy navigatsiya">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `nav-link${isActive ? ' active' : ''}`
                }
              >
                <Icon name={item.icon} size={16} />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <ThemeToggle />
            <div className="user-chip">
              <span className="avatar" aria-hidden="true">
                {initials(displayName)}
              </span>
              <span className="user-meta">
                <span className="user-name">{displayName}</span>
                <span className="user-plan">{planLabel}</span>
              </span>
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Hisobdan chiqish"
              title="Hisobdan chiqish"
            >
              {loggingOut ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <Icon name="logout" size={18} />
              )}
            </button>

            <button
              type="button"
              className="icon-btn menu-toggle"
              onClick={() => setMenuOpen((value) => !value)}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label={menuOpen ? 'Menyuni yopish' : 'Menyuni ochish'}
            >
              <Icon name={menuOpen ? 'x' : 'menu'} size={19} />
            </button>
          </div>
        </div>

        {menuOpen ? (
          <nav
            id="mobile-navigation"
            className="container mobile-nav"
            aria-label="Mobil navigatsiya"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `nav-link${isActive ? ' active' : ''}`
                }
              >
                <Icon name={item.icon} size={17} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        ) : null}
      </header>

      <main id="main-content" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container site-footer-inner">
          <span>© {new Date().getFullYear()} VANTAGE. Onlayn test platformasi.</span>
          <span>Bilim — eng katta boylik.</span>
        </div>
      </footer>
    </div>
  )
}
