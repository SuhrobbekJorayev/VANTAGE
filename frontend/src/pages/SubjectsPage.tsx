import { Link, useParams } from 'react-router-dom'

import { api } from '../api/client'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { EmptyState, ErrorState, PageLoader } from '../components/States'
import { useAsyncData } from '../hooks/useAsyncData'
import { usePageTitle } from '../hooks/usePageTitle'
import { toUserMessage } from '../lib/errors'
import {
  catalogPath,
  filtersForMode,
  modeDescription,
  modeFromPath,
  modeTitle,
} from '../lib/modes'
import { NotFoundPage } from './NotFoundPage'

export function SubjectsPage() {
  const { mode: modeParam } = useParams()
  const mode = modeFromPath(modeParam)

  usePageTitle(mode ? modeTitle(mode) : 'Fanlar')

  const subjects = useAsyncData(
    `subjects-${mode ?? 'invalid'}`,
    async () => {
      if (!mode) {
        return { subjects: [], tests: [] }
      }
      const [subjectList, testList] = await Promise.all([
        api.getSubjects(),
        api.getTests(filtersForMode(mode)),
      ])
      return { subjects: subjectList, tests: testList }
    },
    mode !== null,
  )

  if (!mode) {
    return <NotFoundPage />
  }

  const testCounts = new Map<number, number>()
  for (const test of subjects.data?.tests ?? []) {
    testCounts.set(test.subject.id, (testCounts.get(test.subject.id) ?? 0) + 1)
  }

  return (
    <div className="container">
      <Link className="back-link" to="/">
        <Icon name="arrowLeft" size={16} />
        Bosh sahifa
      </Link>

      <PageHeader
        eyebrow={modeTitle(mode)}
        title="Fanlardan birini tanlang"
        subtitle={modeDescription(mode)}
        actions={
          <span className={mode === 'demo' ? 'badge badge-demo' : 'badge badge-blue'}>
            {mode === 'student'
              ? 'O‘quvchilar'
              : mode === 'teacher'
                ? 'O‘qituvchilar'
                : 'Demo'}
          </span>
        }
      />

      {subjects.status === 'loading' ? <PageLoader label="Fanlar yuklanmoqda…" /> : null}

      {subjects.status === 'error' ? (
        <ErrorState
          message={toUserMessage(subjects.error)}
          onRetry={subjects.reload}
        />
      ) : null}

      {subjects.status === 'success' && subjects.data ? (
        subjects.data.subjects.length === 0 ? (
          <EmptyState
            icon="book"
            title="Hozircha fanlar qo‘shilmagan"
            message="Administrator fanlarni qo‘shgach, ular shu yerda ko‘rinadi. Keyinroq qayta tekshirib ko‘ring."
            action={
              <Link className="btn btn-secondary" to="/">
                Bosh sahifaga qaytish
              </Link>
            }
          />
        ) : (
          <div className="subject-grid">
            {subjects.data.subjects.map((subject) => {
              const count = testCounts.get(subject.id) ?? 0
              return (
                <Link
                  key={subject.id}
                  to={`${catalogPath(mode)}/subjects/${subject.id}`}
                  className="card card-hover subject-card"
                  aria-label={`${subject.name} — ${count} ta test`}
                >
                  <span className="subject-mark">
                    <Icon name="book" size={20} />
                  </span>
                  <h2 className="subject-name">{subject.name}</h2>
                  <p className="subject-desc">
                    {subject.description || 'Bu fan bo‘yicha testlar to‘plami.'}
                  </p>
                  <span className="subject-foot">
                    <span>
                      {count > 0 ? `${count} ta test` : 'Testlar yo‘q'}
                    </span>
                    <Icon name="chevronRight" size={17} />
                  </span>
                </Link>
              )
            })}
          </div>
        )
      ) : null}

      {subjects.status === 'success' ? (
        <p className="muted small" style={{ marginTop: '1.2rem' }}>
          Fanlar barcha bo‘limlarda bir xil ko‘rinadi. Ichida test bo‘lmasa ham,
          fanni tanlab, mavjud testlarni tekshirish mumkin.
        </p>
      ) : null}
    </div>
  )
}
