import { Link, useParams } from 'react-router-dom'

import { api } from '../api/client'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { EmptyState, ErrorState, PageLoader } from '../components/States'
import { useAsyncData } from '../hooks/useAsyncData'
import { usePageTitle } from '../hooks/usePageTitle'
import { isForbidden, isNotFound, toUserMessage } from '../lib/errors'
import { audienceLabel } from '../lib/format'
import {
  catalogPath,
  filtersForMode,
  modeFromPath,
  modeTitle,
  pathForMode,
} from '../lib/modes'
import { useSubscription } from '../subscription/SubscriptionContext'
import { NotFoundPage } from './NotFoundPage'

export function TestsPage() {
  const { mode: modeParam, subjectId } = useParams()
  const mode = modeFromPath(modeParam)
  const parsedSubjectId = Number(subjectId)
  const subjectIdNumber =
    Number.isInteger(parsedSubjectId) && parsedSubjectId > 0 ? parsedSubjectId : null

  usePageTitle(mode ? modeTitle(mode) : 'Testlar')

  const { accessLevel } = useSubscription()

  const result = useAsyncData(
    `tests-${mode ?? 'invalid'}-${subjectIdNumber ?? 'invalid'}`,
    async () => {
      if (!mode || !subjectIdNumber) {
        return null
      }
      const [subject, tests] = await Promise.all([
        api.getSubject(subjectIdNumber),
        api.getTests({ subject: subjectIdNumber, ...filtersForMode(mode) }),
      ])
      return { subject, tests }
    },
    mode !== null && subjectIdNumber !== null,
  )

  if (!mode || !subjectIdNumber) {
    return <NotFoundPage />
  }

  const subject = result.data?.subject ?? null
  const tests = result.data?.tests ?? []

  return (
    <div className="container">
      <Link className="back-link" to={catalogPath(mode)}>
        <Icon name="arrowLeft" size={16} />
        Fanlar
      </Link>

      <PageHeader
        eyebrow={modeTitle(mode)}
        title={subject?.name ?? 'Testlar'}
        subtitle="Testlardan birini tanlang va tafsilotlar bilan tanishing."
      />

      {result.status === 'loading' ? <PageLoader label="Testlar yuklanmoqda…" /> : null}

      {result.status === 'error' ? (
        <ErrorState
          title={isNotFound(result.error) ? 'Fan topilmadi' : 'Testlarni yuklab bo‘lmadi'}
          message={
            isForbidden(result.error)
              ? 'Bu bo‘limdan foydalanish uchun ruxsat yo‘q.'
              : toUserMessage(result.error)
          }
          onRetry={result.reload}
        />
      ) : null}

      {result.status === 'success' ? (
        tests.length === 0 ? (
          <EmptyState
            icon="book"
            title="Bu fanda testlar yo‘q"
            message={
              mode === 'demo'
                ? 'Bu fanda hozircha demo testlar mavjud emas. Boshqa fanni tanlab ko‘ring.'
                : accessLevel === 'FREE'
                  ? 'Bu fanda demo testlar mavjud emas. VIP tarifida barcha testlar ochiladi.'
                  : 'Bu fanda hozircha testlar qo‘shilmagan. Keyinroq qayta tekshirib ko‘ring.'
            }
            action={
              <Link className="btn btn-secondary" to={catalogPath(mode)}>
                Boshqa fanni tanlash
              </Link>
            }
          />
        ) : (
          <div className="test-list">
            {tests.map((test, index) => (
              <Link
                key={test.id}
                to={`/catalog/${pathForMode(mode)}/tests/${test.id}`}
                className="card card-hover test-card"
                aria-label={`${test.title} — batafsil`}
              >
                <span className="test-index" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="test-body">
                  <span className="test-title" style={{ display: 'block' }}>
                    {test.title}
                  </span>
                  <span className="test-desc">
                    {test.description || 'Test tavsifi kiritilmagan.'}
                  </span>
                  <span className="test-meta">
                    {test.is_demo ? (
                      <span className="badge badge-demo">Demo</span>
                    ) : null}
                    <span className="badge badge-muted">
                      {audienceLabel(test.target_audience)}
                    </span>
                  </span>
                </span>
                <span className="test-arrow">
                  <Icon name="chevronRight" size={20} />
                </span>
              </Link>
            ))}
          </div>
        )
      ) : null}
    </div>
  )
}
