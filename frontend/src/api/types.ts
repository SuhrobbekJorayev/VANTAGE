export type AccessLevel = 'FREE' | 'VIP'

export type AttemptStatus = 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED'

export type SubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED'

export type TargetAudience = 'STUDENT' | 'TEACHER' | 'ALL'

export type AudienceMode = 'student' | 'teacher' | 'demo'

export interface User {
  id: number
  login: string
  username: string
  telegram_id: number | null
  is_active: boolean
  is_staff: boolean
  is_superuser: boolean
  date_joined: string
}

export interface AuthTokens {
  access: string
  refresh: string
}

export interface RefreshResponse {
  access: string
  refresh?: string
}

export interface Plan {
  id: number
  name: string
  duration: number | null
  is_active: boolean
}

export interface Subscription {
  id: number
  plan: Plan
  status: SubscriptionStatus
  started_at: string
  expires_at: string | null
  access_level: AccessLevel
}

export interface Subject {
  id: number
  name: string
  description: string
  is_active: boolean
}

export interface TestSummary {
  id: number
  subject: {
    id: number
    name: string
  }
  title: string
  description: string
  target_audience: TargetAudience
  is_demo: boolean
  is_active: boolean
}

export interface AnswerOption {
  id: number
  text: string
  order: number
}

export interface Question {
  id: number
  text: string
  order: number
  options: AnswerOption[]
}

export interface AttemptTest {
  id: number
  title: string
}

export interface Attempt {
  id: number
  test: AttemptTest
  status: AttemptStatus
  started_at: string
  completed_at: string | null
  correct_answers: number
  total_questions: number
}

export interface AttemptResultAnswer {
  question: {
    id: number
    text: string
    order: number
  }
  selected_option: {
    id: number
    text: string
  } | null
  correct_option: {
    text: string
  } | null
  is_correct: boolean
  explanation: string
}

export interface AttemptResult extends Attempt {
  answers: AttemptResultAnswer[]
}

export interface SubmittedAnswer {
  question: number
  selected_option: number | null
}

export interface TestFilters {
  subject?: number
  target_audience?: 'STUDENT' | 'TEACHER' | 'ALL'
  is_demo?: boolean
}
