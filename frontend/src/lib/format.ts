import type {
  AttemptStatus,
  SubscriptionStatus,
  TargetAudience,
} from '../api/types'

const dateFormatter = new Intl.DateTimeFormat('uz-UZ', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const dateTimeFormatter = new Intl.DateTimeFormat('uz-UZ', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return '—'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }
  return dateFormatter.format(date)
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return '—'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }
  return dateTimeFormatter.format(date)
}

export function formatPercent(correct: number, total: number): string {
  if (!total) {
    return '0%'
  }
  return `${Math.round((correct / total) * 100)}%`
}

export function scoreRatio(correct: number, total: number): number {
  if (!total) {
    return 0
  }
  return Math.max(0, Math.min(1, correct / total))
}

export function pluralUz(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

export function subscriptionStatusLabel(status: SubscriptionStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'Faol'
    case 'EXPIRED':
      return 'Muddati tugagan'
    case 'CANCELLED':
      return 'Bekor qilingan'
    default:
      return status
  }
}

export function attemptStatusLabel(status: AttemptStatus): string {
  switch (status) {
    case 'IN_PROGRESS':
      return 'Davom etmoqda'
    case 'COMPLETED':
      return 'Yakunlangan'
    case 'ABANDONED':
      return 'Tashlab ketilgan'
    default:
      return status
  }
}

export function audienceLabel(audience: TargetAudience): string {
  switch (audience) {
    case 'STUDENT':
      return 'O‘quvchilar'
    case 'TEACHER':
      return 'O‘qituvchilar'
    case 'ALL':
      return 'Barcha uchun'
    default:
      return audience
  }
}

export function initials(name: string, fallback = 'V'): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return fallback
  }
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function daysLeft(value: string | null): number | null {
  if (!value) {
    return null
  }
  const end = new Date(value).getTime()
  if (Number.isNaN(end)) {
    return null
  }
  return Math.max(0, Math.ceil((end - Date.now()) / 86_400_000))
}
