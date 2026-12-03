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
import { isNotFound } from '../lib/errors'
import type { AccessLevel, Subscription } from '../api/types'

interface SubscriptionContextValue {
  subscription: Subscription | null
  accessLevel: AccessLevel
  loading: boolean
  error: unknown
  reload: () => void
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null)

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    api
      .getMySubscription()
      .then((data) => {
        if (active) {
          setSubscription(data)
        }
      })
      .catch((caught: unknown) => {
        if (!active) {
          return
        }
        // A missing subscription is a valid state, not a failure.
        if (isNotFound(caught)) {
          setSubscription(null)
          setError(null)
        } else {
          setError(caught)
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [reloadToken])

  const reload = useCallback(() => {
    setReloadToken((value) => value + 1)
  }, [])

  const value = useMemo<SubscriptionContextValue>(
    () => ({
      subscription,
      accessLevel: subscription?.access_level ?? 'FREE',
      loading,
      error,
      reload,
    }),
    [subscription, loading, error, reload],
  )

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  )
}

export function useSubscription(): SubscriptionContextValue {
  const context = useContext(SubscriptionContext)
  if (!context) {
    throw new Error('useSubscription must be used inside SubscriptionProvider')
  }
  return context
}
