import { ApiError } from './errors'
import { tokenStore } from './tokenStore'
import type {
  Attempt,
  AttemptResult,
  AuthTokens,
  Question,
  RefreshResponse,
  Subject,
  Subscription,
  SubmittedAnswer,
  TestFilters,
  TestSummary,
  User,
} from './types'

// Relative by default so the same build works behind any reverse proxy.
// VITE_API_BASE_URL can point at an absolute API root when needed.
const API_PREFIX = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '')

interface RequestOptions {
  auth?: boolean
}

interface ErrorBody {
  detail?: unknown
  [field: string]: unknown
}

function toFieldMap(body: ErrorBody): Record<string, string[]> {
  const fields: Record<string, string[]> = {}
  for (const [field, value] of Object.entries(body)) {
    if (field === 'detail') {
      continue
    }
    if (Array.isArray(value)) {
      fields[field] = value.map(String)
    } else if (value !== null && value !== undefined) {
      fields[field] = [String(value)]
    }
  }
  return fields
}

function toDetail(body: ErrorBody): string | null {
  if (typeof body.detail === 'string') {
    return body.detail
  }
  if (Array.isArray(body.detail)) {
    return body.detail.map(String).join(' ')
  }
  return null
}

class ApiClient {
  private refreshPromise: Promise<string | null> | null = null

  private authExpiredHandler: (() => void) | null = null

  setAuthExpiredHandler(handler: (() => void) | null): void {
    this.authExpiredHandler = handler
  }

  private notifyAuthExpired(): void {
    tokenStore.clear()
    this.authExpiredHandler?.()
  }

  private async perform(
    path: string,
    init: RequestInit,
    accessToken: string | null,
  ): Promise<Response> {
    const headers = new Headers(init.headers)
    headers.set('Accept', 'application/json')
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`)
    }

    try {
      return await fetch(`${API_PREFIX}${path}`, {
        ...init,
        headers,
        credentials: 'same-origin',
      })
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR')
    }
  }

  private async parse<T>(response: Response): Promise<T> {
    const text = await response.text()
    let body: unknown = null

    if (text) {
      try {
        body = JSON.parse(text)
      } catch {
        if (!response.ok) {
          throw new ApiError(response.status)
        }
        throw new ApiError(response.status, 'INVALID_RESPONSE')
      }
    }

    if (!response.ok) {
      if (body && typeof body === 'object' && !Array.isArray(body)) {
        const errorBody = body as ErrorBody
        throw new ApiError(
          response.status,
          toDetail(errorBody),
          toFieldMap(errorBody),
        )
      }
      throw new ApiError(response.status)
    }

    return body as T
  }

  private async refreshAccessToken(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise
    }

    const refresh = tokenStore.getRefresh()
    if (!refresh) {
      return null
    }

    this.refreshPromise = (async () => {
      try {
        const response = await this.perform(
          '/auth/token/refresh/',
          {
            method: 'POST',
            body: JSON.stringify({ refresh }),
          },
          null,
        )
        if (!response.ok) {
          this.notifyAuthExpired()
          return null
        }

        const data = await this.parse<RefreshResponse>(response)
        tokenStore.setAccess(data.access)
        if (data.refresh) {
          tokenStore.setRefresh(data.refresh)
        }
        return data.access
      } catch {
        this.notifyAuthExpired()
        return null
      }
    })()

    try {
      return await this.refreshPromise
    } finally {
      this.refreshPromise = null
    }
  }

  async request<T>(
    path: string,
    init: RequestInit = {},
    options: RequestOptions = {},
  ): Promise<T> {
    if (options.auth === false) {
      const response = await this.perform(path, init, null)
      return this.parse<T>(response)
    }

    let access = tokenStore.getAccess()
    if (!access && tokenStore.hasRefresh()) {
      access = await this.refreshAccessToken()
    }

    if (!access) {
      this.notifyAuthExpired()
      throw new ApiError(401, 'NO_SESSION')
    }

    let response = await this.perform(path, init, access)

    if (response.status === 401) {
      const refreshed = await this.refreshAccessToken()
      if (!refreshed) {
        return this.parse<T>(response)
      }

      response = await this.perform(path, init, refreshed)
      if (response.status === 401) {
        this.notifyAuthExpired()
      }
    }

    return this.parse<T>(response)
  }

  async login(login: string, password: string): Promise<AuthTokens> {
    return this.request<AuthTokens>(
      '/auth/login/',
      {
        method: 'POST',
        body: JSON.stringify({ login, password }),
      },
      { auth: false },
    )
  }

  async logout(): Promise<void> {
    const refresh = tokenStore.getRefresh()
    if (!refresh) {
      return
    }

    try {
      await this.request<undefined>('/auth/logout/', {
        method: 'POST',
        body: JSON.stringify({ refresh }),
      })
    } finally {
      tokenStore.clear()
    }
  }

  async getMe(): Promise<User> {
    return this.request<User>('/auth/me/')
  }

  async getMySubscription(): Promise<Subscription> {
    return this.request<Subscription>('/subscriptions/me/')
  }

  async getSubjects(): Promise<Subject[]> {
    return this.request<Subject[]>('/subjects/')
  }

  async getSubject(subjectId: number): Promise<Subject> {
    return this.request<Subject>(`/subjects/${subjectId}/`)
  }

  async getTests(filters: TestFilters = {}): Promise<TestSummary[]> {
    const params = new URLSearchParams()
    if (filters.subject !== undefined) {
      params.set('subject', String(filters.subject))
    }
    if (filters.target_audience) {
      params.set('target_audience', filters.target_audience)
    }
    if (filters.is_demo !== undefined) {
      params.set('is_demo', String(filters.is_demo))
    }

    const query = params.toString()
    return this.request<TestSummary[]>(`/tests/${query ? `?${query}` : ''}`)
  }

  async getTest(testId: number): Promise<TestSummary> {
    return this.request<TestSummary>(`/tests/${testId}/`)
  }

  async getMyAttempts(): Promise<Attempt[]> {
    return this.request<Attempt[]>('/attempts/my/')
  }

  async startAttempt(testId: number): Promise<Attempt> {
    return this.request<Attempt>('/attempts/', {
      method: 'POST',
      body: JSON.stringify({ test: testId }),
    })
  }

  async getAttemptQuestions(attemptId: number): Promise<Question[]> {
    return this.request<Question[]>(`/attempts/${attemptId}/questions/`)
  }

  async submitAttempt(
    attemptId: number,
    answers: SubmittedAnswer[],
  ): Promise<AttemptResult> {
    return this.request<AttemptResult>(`/attempts/${attemptId}/submit/`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    })
  }

  async getAttemptResult(attemptId: number): Promise<AttemptResult> {
    return this.request<AttemptResult>(`/attempts/${attemptId}/result/`)
  }
}

export const api = new ApiClient()
