import { useCallback, useEffect, useRef, useState } from 'react'

type AsyncStatus = 'idle' | 'loading' | 'success' | 'error'

interface AsyncState<T> {
  status: AsyncStatus
  data: T | null
  error: unknown
}

export interface AsyncResult<T> extends AsyncState<T> {
  reload: () => void
}

/**
 * Runs an async loader whenever `key` or `enabled` changes.
 *
 * The loader itself is intentionally not part of the dependency list: callers
 * include every request input in `key`, which keeps the hook predictable and
 * avoids duplicate requests caused by inline function identity.
 */
export function useAsyncData<T>(
  key: string,
  loader: () => Promise<T>,
  enabled = true,
): AsyncResult<T> {
  const [state, setState] = useState<AsyncState<T>>({
    status: enabled ? 'loading' : 'idle',
    data: null,
    error: null,
  })
  const [reloadToken, setReloadToken] = useState(0)
  const loaderRef = useRef(loader)
  loaderRef.current = loader

  useEffect(() => {
    if (!enabled) {
      setState({ status: 'idle', data: null, error: null })
      return
    }

    let active = true
    setState((previous) => ({
      status: 'loading',
      data: previous.data,
      error: null,
    }))

    loaderRef
      .current()
      .then((data) => {
        if (active) {
          setState({ status: 'success', data, error: null })
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({ status: 'error', data: null, error })
        }
      })

    return () => {
      active = false
    }
  }, [key, enabled, reloadToken])

  const reload = useCallback(() => {
    setReloadToken((value) => value + 1)
  }, [])

  return { ...state, reload }
}
