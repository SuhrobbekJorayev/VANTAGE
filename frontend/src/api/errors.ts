export class ApiError extends Error {
  readonly status: number
  readonly detail: string | null
  readonly fields: Record<string, string[]>

  constructor(
    status: number,
    detail: string | null = null,
    fields: Record<string, string[]> = {},
  ) {
    super(detail ?? `Request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.fields = fields
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}
