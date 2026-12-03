import { useState } from 'react'
import { Link } from 'react-router-dom'

import { api } from '../api/client'
import type { AttemptStatus } from '../api/types'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { EmptyState, ErrorState, SkeletonList } from '../components/States'
import { useAsyncData } from '../hooks/useAsyncData'
import { usePageTitle } from '../hooks/usePageTitle'
import { toUserMessage } from '../lib/errors'
import {
  attemptStatusLabel,
  formatDateTime,
  formatPercent,
} from '../lib/format'

type Filter = 'all' | AttemptStatus

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'Barchasi' },
  { value: 'COMPLETED', label: 'Yakunlangan' },
  { value: 'IN_PROGRESS', label: 'Davom etmoqda' },
]

function statusBadgeClass(status: AttemptStatus): string {
  switch (status) {
    case 'COMPLETED':
      return 'badge badge-success'
    case 'IN_PROGRESS':
      return 'badge badge-warning'
    case 'ABANDONED':
      return 'badge badge-muted'
  }
}

export function HistoryPage() {
  usePageTitle('Natijalar tarixi')

  const attempts = useAsyncData('my-attempts-history', () => api.getMyAttempts())
  const [filter, setFilter] = useState<Filter>('all')

  const all = attempts.data ?? []
  const completed = all.filter((attempt) => attempt.status === 'COMPLETED')
  const inProgress = all.filter((attempt) => attempt.status === 'IN_PROGRESS')
  const average = completed.length
    ? Math.round(
        (completed.reduce((sum, attempt) => {
          return sum + (attempt.total_questions ? attempt.correct_answers / attempt.total_questions : 0)
        }, 0) /
          completed.length) *
          100,
      )
    : null

  const visible =
    filter === 'all' ? all : all.filter((attempt) => attempt.status === filter)

  return (
    <div className="container">
      <PageHeader
        eyebrow="Natijalar"
        title="Urinishlar tarixi"
        subtitle="Barcha test urinishlaringiz, natijalaringiz va tugallanmagan ishlaringiz shu yerda saqlanadi."
        actions={
          <Link className="btn btn-primary btn-sm" to="/">
            <Icon name="play" size={15} />
            Yangi test
          </Link>
        }
      />

      <div className="stat-grid" style={{ marginBottom: '1.6rem' }}>
        <div className="card stat-card">
          <p className="stat-value">{all.length}</p>
          <p className="stat-label">Jami urinish</p>
        </div>
        <div className="card stat-card">
          <p className="stat-value">{completed.length}</p>
          <p className="stat-label">Yakunlangan</p>
        </div>
        <div className="card stat-card">
          <p className="stat-value">{inProgress.length}</p>
          <p className="stat-label">Davom etmoqda</p>
        </div>
        <div className="card stat-card">
          <p className="stat-value">
            {average === null ? '—' : `${average}%`}
          </p>
          <p className="stat-label">O‘rtacha natija</p>
        </div>
      </div>

      <div
        className="section-head"
        style={{ marginTop: 0, alignItems: 'center' }}
      >
        <div className="filter-tabs" role="group" aria-label="Urinishlarni filtrlash">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`filter-tab${filter === item.value ? ' active' : ''}`}
              onClick={() => setFilter(item.value)}
              aria-pressed={filter === item.value}
            >
              {item.label}
            </button>
          ))}
        </div>

        <span className="muted small">
          {visible.length} ta urinish ko‘rsatilmoqda
        </span>
      </div>

      {attempts.status === 'loading' ? <SkeletonList rows={3} /> : null}

      {attempts.status === 'error' ? (
        <ErrorState
          title="Tarixni yuklab bo‘lmadi"
          message={toUserMessage(attempts.error)}
          onRetry={attempts.reload}
        />
      ) : null}

      {attempts.status === 'success' ? (
        visible.length === 0 ? (
          <EmptyState
            icon="history"
            title={
              all.length === 0
                ? 'Hali urinishlaringiz yo‘q'
                : 'Bu bo‘limda urinish yo‘q'
            }
            message={
              all.length === 0
                ? 'Birinchi testingizni boshlang — natijalar avtomatik shu yerda saqlanadi.'
                : 'Boshqa filtrni tanlab ko‘ring.'
            }
            action={
              all.length === 0 ? (
                <Link className="btn btn-primary" to="/">
                  <Icon name="play" size={16} />
                  Testni tanlash
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setFilter('all')}
                >
                  Barchasini ko‘rish
                </button>
              )
            }
          />
        ) : (
          <div className="list">
            {visible.map((attempt) => (
              <div className="card list-row" key={attempt.id}>
                <div className="list-main">
                  <p className="list-title">
                    {attempt.test.title}
                    <span className={statusBadgeClass(attempt.status)}>
                      {attemptStatusLabel(attempt.status)}
                    </span>
                  </p>
                  <p className="list-sub">
                    Boshlandi: {formatDateTime(attempt.started_at)}
                    {attempt.completed_at
                      ? ` • Yakunlandi: ${formatDateTime(attempt.completed_at)}`
                      : ''}
                  </p>
                </div>

                <div className="list-side">
                  {attempt.status === 'COMPLETED' ? (
                    <span className="score-chip">
                      {formatPercent(
                        attempt.correct_answers,
                        attempt.total_questions,
                      )}{' '}
                      ({attempt.correct_answers}/{attempt.total_questions})
                    </span>
                  ) : null}

                  {attempt.status === 'IN_PROGRESS' ? (
                    <Link
                      className="btn btn-primary btn-sm"
                      to={`/attempts/${attempt.id}`}
                    >
                      Davom etish
                      <Icon name="arrowRight" size={15} />
                    </Link>
                  ) : null}

                  {attempt.status === 'COMPLETED' ? (
                    <Link
                      className="btn btn-ghost btn-sm"
                      to={`/results/${attempt.id}`}
                    >
                      Natija
                      <Icon name="chevronRight" size={15} />
                    </Link>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )
      ) : null}
    </div>
  )
}
