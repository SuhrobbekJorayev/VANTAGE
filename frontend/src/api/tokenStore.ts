const REFRESH_TOKEN_KEY = 'vantage.refreshToken'

let accessToken: string | null = null

export const tokenStore = {
  getAccess(): string | null {
    return accessToken
  },

  setAccess(token: string | null): void {
    accessToken = token
  },

  getRefresh(): string | null {
    try {
      return window.localStorage.getItem(REFRESH_TOKEN_KEY)
    } catch {
      return null
    }
  },

  setRefresh(token: string | null): void {
    try {
      if (token) {
        window.localStorage.setItem(REFRESH_TOKEN_KEY, token)
      } else {
        window.localStorage.removeItem(REFRESH_TOKEN_KEY)
      }
    } catch {
      // Storage can be unavailable in private browsing modes.
    }
  },

  setSession(tokens: { access: string; refresh: string }): void {
    accessToken = tokens.access
    this.setRefresh(tokens.refresh)
  },

  hasRefresh(): boolean {
    return Boolean(this.getRefresh())
  },

  clear(): void {
    accessToken = null
    this.setRefresh(null)
  },
}

export { REFRESH_TOKEN_KEY }
