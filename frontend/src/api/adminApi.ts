import { api } from './client'
import type { Subject, TestSummary } from './types'
import type {
  Admin,
  AdminListParams,
  AdminOverview,
  AdminQuestion,
  AdminQuestionListParams,
  AdminSubjectPayload,
  AdminSubscription,
  AdminSubscriptionListParams,
  AdminTestPayload,
  AdminTestUpdatePayload,
  AdminAttempt,
  AdminUser,
  AdminUserListParams,
  CreateAdminPayload,
  CreateSubscriptionPayload,
  ExtendSubscriptionPayload,
  Paginated,
  QuestionPayload,
  QuestionUpdatePayload,
  UpdateAdminPayload,
} from './adminTypes'

function query(params: object): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue
    }
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      search.set(key, String(value))
    }
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

class AdminApi {
  getOverview(): Promise<AdminOverview> {
    return api.request<AdminOverview>('/admin/overview/')
  }

  getUsers(params: AdminUserListParams = {}): Promise<Paginated<AdminUser>> {
    return api.request<Paginated<AdminUser>>(`/admin/users/${query(params)}`)
  }

  getUser(id: number): Promise<AdminUser> {
    return api.request<AdminUser>(`/admin/users/${id}/`)
  }

  activateUser(id: number): Promise<AdminUser> {
    return api.request<AdminUser>(`/admin/users/${id}/activate/`, { method: 'POST' })
  }

  deactivateUser(id: number): Promise<AdminUser> {
    return api.request<AdminUser>(`/admin/users/${id}/deactivate/`, { method: 'POST' })
  }

  getUserSubscriptions(
    id: number,
    params: { page?: number; page_size?: number } = {},
  ): Promise<Paginated<AdminSubscription>> {
    return api.request<Paginated<AdminSubscription>>(
      `/admin/users/${id}/subscriptions/${query(params)}`,
    )
  }

  getUserAttempts(
    id: number,
    params: { page?: number; page_size?: number; status?: string; test?: number } = {},
  ): Promise<Paginated<AdminAttempt>> {
    return api.request<Paginated<AdminAttempt>>(
      `/admin/users/${id}/attempts/${query(params)}`,
    )
  }

  getSubscriptions(
    params: AdminSubscriptionListParams = {},
  ): Promise<Paginated<AdminSubscription>> {
    return api.request<Paginated<AdminSubscription>>(
      `/admin/subscriptions/${query(params)}`,
    )
  }

  getSubscription(id: number): Promise<AdminSubscription> {
    return api.request<AdminSubscription>(`/admin/subscriptions/${id}/`)
  }

  createSubscription(payload: CreateSubscriptionPayload): Promise<AdminSubscription> {
    return api.request<AdminSubscription>('/admin/subscriptions/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  extendSubscription(
    id: number,
    payload: ExtendSubscriptionPayload = {},
  ): Promise<AdminSubscription> {
    return api.request<AdminSubscription>(`/admin/subscriptions/${id}/extend/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  revokeSubscription(id: number): Promise<AdminSubscription> {
    return api.request<AdminSubscription>(`/admin/subscriptions/${id}/revoke/`, {
      method: 'POST',
    })
  }

  getQuestions(params: AdminQuestionListParams = {}): Promise<Paginated<AdminQuestion>> {
    return api.request<Paginated<AdminQuestion>>(`/admin/questions/${query(params)}`)
  }

  getQuestion(id: number): Promise<AdminQuestion> {
    return api.request<AdminQuestion>(`/admin/questions/${id}/`)
  }

  createQuestion(payload: QuestionPayload): Promise<AdminQuestion> {
    return api.request<AdminQuestion>('/admin/questions/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  updateQuestion(id: number, payload: QuestionUpdatePayload): Promise<AdminQuestion> {
    return api.request<AdminQuestion>(`/admin/questions/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  }

  deleteQuestion(id: number): Promise<void> {
    return api.request<void>(`/admin/questions/${id}/`, { method: 'DELETE' })
  }

  getAdmins(params: AdminListParams = {}): Promise<Paginated<Admin>> {
    return api.request<Paginated<Admin>>(`/admin/admins/${query(params)}`)
  }

  getAdmin(id: number): Promise<Admin> {
    return api.request<Admin>(`/admin/admins/${id}/`)
  }

  createAdmin(payload: CreateAdminPayload): Promise<Admin> {
    return api.request<Admin>('/admin/admins/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  updateAdmin(id: number, payload: UpdateAdminPayload): Promise<Admin> {
    return api.request<Admin>(`/admin/admins/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  }

  deleteAdmin(id: number): Promise<void> {
    return api.request<void>(`/admin/admins/${id}/`, { method: 'DELETE' })
  }

  activateAdmin(id: number): Promise<Admin> {
    return api.request<Admin>(`/admin/admins/${id}/activate/`, { method: 'POST' })
  }

  deactivateAdmin(id: number): Promise<Admin> {
    return api.request<Admin>(`/admin/admins/${id}/deactivate/`, { method: 'POST' })
  }

  grantAdmin(id: number): Promise<Admin> {
    return api.request<Admin>(`/admin/admins/${id}/grant/`, { method: 'POST' })
  }

  revokeAdmin(id: number): Promise<Admin> {
    return api.request<Admin>(`/admin/admins/${id}/revoke/`, { method: 'POST' })
  }

  getSubjects(): Promise<Subject[]> {
    return api.request<Subject[]>('/subjects/')
  }

  createSubject(payload: AdminSubjectPayload): Promise<Subject> {
    return api.request<Subject>('/subjects/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  updateSubject(id: number, payload: Partial<AdminSubjectPayload>): Promise<Subject> {
    return api.request<Subject>(`/subjects/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  }

  deleteSubject(id: number): Promise<void> {
    return api.request<void>(`/subjects/${id}/`, { method: 'DELETE' })
  }

  getTests(params: { subject?: number; is_active?: boolean; is_demo?: boolean } = {}): Promise<TestSummary[]> {
    return api.request<TestSummary[]>(`/tests/${query(params)}`)
  }

  createTest(payload: AdminTestPayload): Promise<TestSummary> {
    return api.request<TestSummary>('/tests/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  updateTest(id: number, payload: AdminTestUpdatePayload): Promise<TestSummary> {
    return api.request<TestSummary>(`/tests/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  }

  deleteTest(id: number): Promise<void> {
    return api.request<void>(`/tests/${id}/`, { method: 'DELETE' })
  }
}


export const adminApi = new AdminApi()
