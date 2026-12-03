import { NavLink, Outlet } from 'react-router-dom'

import { useAuth } from '../auth/AuthContext'
import { Icon, type IconName } from '../components/Icon'

interface AdminNavItem {
  to: string
  label: string
  icon: IconName
  end?: boolean
  superuserOnly?: boolean
}

const ADMIN_NAV: AdminNavItem[] = [
  { to: '/admin', label: 'Umumiy ko‘rinish', icon: 'chart', end: true },
  { to: '/admin/users', label: 'Foydalanuvchilar', icon: 'user' },
  { to: '/admin/subscriptions', label: 'Obunalar', icon: 'sparkles' },
  { to: '/admin/subjects', label: 'Fanlar', icon: 'book' },
  { to: '/admin/tests', label: 'Testlar', icon: 'check' },
  { to: '/admin/questions', label: 'Savollar', icon: 'target' },
  { to: '/admin/admins', label: 'Administratorlar', icon: 'shield', superuserOnly: true },
]

export function AdminLayout() {
  const { user } = useAuth()
  const isSuperuser = Boolean(user?.is_superuser)

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar" aria-label="Boshqaruv paneli">
        <div className="admin-sidebar-head">
          <p className="eyebrow" style={{ margin: 0 }}>
            Boshqaruv
          </p>
          <h2 className="section-title">VANTAGE</h2>
          <p className="muted small" style={{ marginTop: '0.2rem' }}>
            {isSuperuser ? 'Bosh administrator' : 'Administrator'}
          </p>
        </div>

        <nav className="admin-nav" aria-label="Boshqaruv navigatsiyasi">
          {ADMIN_NAV.filter((item) => !item.superuserOnly || isSuperuser).map(
            (item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `admin-nav-link${isActive ? ' active' : ''}`
                }
              >
                <Icon name={item.icon} size={16} />
                {item.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="admin-sidebar-foot muted small">
          Ruxsatlar serverda tekshiriladi. Ruxsatsiz amallar rad etiladi.
        </div>
      </aside>

      <div className="admin-content">
        <Outlet />
      </div>
    </div>
  )
}
