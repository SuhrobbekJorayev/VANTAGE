import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { api } from '../api/client'
import { REFRESH_TOKEN_KEY, tokenStore } from '../api/tokenStore'
import type { User } from '../api/types'

type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

interface AuthContextValue {
  user: User | null
  status: AuthStatus
  sessionExpired: boolean
  login: (login: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [sessionExpired, setSessionExpired] = useState(false)

  useEffect(() => {
    let active = true

    api.setAuthExpiredHandler(() => {
      if (!active) {
        return
      }
      setUser(null)
      setStatus('anonymous')
      setSessionExpired(true)
    })

    async function bootstrap() {
      if (!tokenStore.hasRefresh()) {
        if (active) {
          setStatus('anonymous')
        }
        return
      }

      try {
        const me = await api.getMe()
        if (active) {
          setUser(me)
          setStatus('authenticated')
        }
      } catch {
        if (active) {
          setUser(null)
          setStatus('anonymous')
        }
      }
    }

    void bootstrap()

    return () => {
      active = false
      api.setAuthExpiredHandler(null)
    }
  }, [])

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === REFRESH_TOKEN_KEY && !event.newValue) {
        setUser(null)
        setStatus('anonymous')
        setSessionExpired(true)
      }
    }

    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const login = useCallback(async (loginValue: string, password: string) => {
    tokenStore.clear()
    const tokens = await api.login(loginValue.trim(), password)
    tokenStore.setSession(tokens)

    try {
      const me = await api.getMe()
      setUser(me)
      setStatus('authenticated')
      setSessionExpired(false)
    } catch (error) {
      tokenStore.clear()
      setUser(null)
      setStatus('anonymous')
      throw error
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.logout()
    } catch {
      // Local logout must still succeed if the backend cannot be reached.
    } finally {
      tokenStore.clear()
      setUser(null)
      setStatus('anonymous')
      setSessionExpired(false)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, sessionExpired, login, logout }),
    [user, status, sessionExpired, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}
