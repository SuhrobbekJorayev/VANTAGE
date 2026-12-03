import type { Attempt, SubscriptionStatus, TargetAudience } from './types'

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface AdminOverview {
  total_users: number
  total_regular_users: number
  total_administrators: number
  total_subjects: number
  total_tests: number
  total_attempts: number
  active_vip_subscriptions: number
}

export interface AdminUser {
  id: number
  login: string
  username: string
  telegram_id: number | null
  is_active: boolean
  is_staff: boolean
  is_superuser: boolean
  date_joined: string
  last_login: string | null
}

export interface AdminUserSummary {
  id: number
  login: string
  username: string
}

export interface AdminUserListParams {
  page?: number
  page_size?: number
  search?: string
  is_active?: boolean
  is_staff?: boolean
  is_superuser?: boolean
}

export interface AdminSubscription {
  id: number
  user: AdminUserSummary
  plan: {
    id: number
    name: string
    duration: number | null
    is_active: boolean
  }
  status: SubscriptionStatus
  started_at: string
  expires_at: string | null
  is_current: boolean
}

export interface AdminSubscriptionListParams {
  page?: number
  page_size?: number
  user?: number
  status?: SubscriptionStatus
  plan?: string
  vip?: boolean
  active?: boolean
}

export interface CreateSubscriptionPayload {
  user: number
  duration_days?: number
}

export interface ExtendSubscriptionPayload {
  duration_days?: number
}

export interface AdminAnswerOption {
  id?: number
  text: string
  is_correct: boolean
  order: number
}

export interface AdminQuestion {
  id: number
  test: number
  test_title: string
  text: string
  explanation: string
  order: number
  options: AdminAnswerOption[]
}

export interface AdminQuestionListParams {
  page?: number
  page_size?: number
  test?: number
  subject?: number
  search?: string
}

export interface QuestionPayload {
  test?: number
  text: string
  explanation?: string
  order: number
  options: AdminAnswerOption[]
}

export interface QuestionUpdatePayload {
  text?: string
  explanation?: string
  order?: number
  options?: AdminAnswerOption[]
}

export interface Admin {
  id: number
  login: string
  username: string
  is_active: boolean
  is_staff: boolean
  is_superuser: boolean
  date_joined: string
  last_login: string | null
}

export interface AdminListParams {
  page?: number
  page_size?: number
  search?: string
  is_active?: boolean
  is_superuser?: boolean
}

export interface CreateAdminPayload {
  login: string
  username: string
  password: string
  is_active?: boolean
}

export interface UpdateAdminPayload {
  login?: string
  username?: string
  password?: string
  is_active?: boolean
  is_staff?: boolean
}

export interface AdminTestPayload {
  subject: number
  title: string
  description?: string
  target_audience?: TargetAudience
  is_demo?: boolean
  is_active?: boolean
  questions?: QuestionPayload[]
}

export interface AdminTestUpdatePayload {
  subject?: number
  title?: string
  description?: string
  target_audience?: TargetAudience
  is_demo?: boolean
  is_active?: boolean
}

export interface AdminSubjectPayload {
  name: string
  description?: string
  is_active?: boolean
}

export type AdminAttempt = Attempt
