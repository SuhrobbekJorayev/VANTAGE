import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { FullPageLoader } from '../components/States'
import { useAuth } from '../auth/AuthContext'

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <FullPageLoader label="Admin huquqi tekshirilmoqda…" />
  }

  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  // Backend IsStaffAdmin remains authoritative; this only hides the UI.
  if (!user?.is_staff) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}

export function RequireSuperuser({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()

  if (status === 'loading') {
    return <FullPageLoader label="Ruxsat tekshirilmoqda…" />
  }

  // Backend IsSuperuserAdmin remains authoritative; this only hides the UI.
  if (!user?.is_superuser) {
    return <Navigate to="/admin" replace />
  }

  return <>{children}</>
}
