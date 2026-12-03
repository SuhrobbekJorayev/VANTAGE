import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { api } from '../api/client'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { ErrorState, PageLoader } from '../components/States'
import { useAsyncData } from '../hooks/useAsyncData'
import { usePageTitle } from '../hooks/usePageTitle'
import { isForbidden, isNotFound, toUserMessage } from '../lib/errors'
import { audienceLabel } from '../lib/format'
import { catalogPath, modeFromPath, modeTitle } from '../lib/modes'
import { rememberTestOrigin } from '../lib/session'
import { useSubscription } from '../subscription/SubscriptionContext'
import { NotFoundPage } from './NotFoundPage'

export function TestIntroPage() {
  const { mode: modeParam, testId } = useParams()
  const mode = modeFromPath(modeParam)
  const parsedTestId = Number(testId)
  const testIdNumber = Number.isInteger(parsedTestId) && parsedTestId > 0 ? parsedTestId : null

  usePageTitle('Test haqida')

  const navigate = useNavigate()
  const { accessLevel } = useSubscription()
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState<string | null>(null)
  const startingRef = useRef(false)

  const result = useAsyncData(
    `test-intro-${testIdNumber ?? 'invalid'}`,
    async () => {
      if (!testIdNumber) {
        return null
      }
      const [test, attempts] = await Promise.all([
        api.getTest(testIdNumber),
        api.getMyAttempts(),
      ])
      const inProgress =
        attempts.find(
          (attempt) =>
            attempt.test.id === test.id && attempt.status === 'IN_PROGRESS',
        ) ?? null
      return { test, inProgress }
    },
    testIdNumber !== null,
  )

  const test = result.data?.test ?? null
  const inProgress = result.data?.inProgress ?? null

  useEffect(() => {
    if (!test || !mode) {
      return
    }
    rememberTestOrigin({ mode, subjectId: test.subject.id, testId: test.id })
  }, [test, mode])

  if (!mode || !testIdNumber) {
    return <NotFoundPage />
  }

  async function handleStart() {
    if (startingRef.current || !test) {
      return
    }

    startingRef.current = true
    setStarting(true)
    setStartError(null)

    try {
      const attempt = await api.startAttempt(test.id)
      navigate(`/attempts/${attempt.id}`)
    } catch (caught) {
      setStartError(
        isForbidden(caught)
          ? 'Bu testni boshlash uchun faol VIP tarif kerak.'
          : toUserMessage(caught),
      )
    } finally {
      startingRef.current = false
      setStarting(false)
    }
  }

  return (
    <div className="container-narrow">
      <Link
        className="back-link"
        to={test ? `${catalogPath(mode)}/subjects/${test.subject.id}` : catalogPath(mode)}
      >
        <Icon name="arrowLeft" size={16} />
        Testlar
      </Link>

      {result.status === 'loading' ? <PageLoader label="Test yuklanmoqda…" /> : null}

      {result.status === 'error' ? (
        <ErrorState
          title={
            isForbidden(result.error)
              ? 'VIP tarif talab qilinadi'
              : isNotFound(result.error)
                ? 'Test topilmadi'
                : 'Testni yuklab bo‘lmadi'
          }
          message={
            isForbidden(result.error)
              ? 'Bu test faqat VIP tarifidagi foydalanuvchilar uchun ochiq. Tarif haqida ma’lumot olishingiz mumkin.'
              : toUserMessage(result.error)
          }
          onRetry={isForbidden(result.error) ? undefined : result.reload}
        />
      ) : null}

      {result.status === 'error' && isForbidden(result.error) ? (
        <div className="btn-row" style={{ marginTop: '1rem', justifyContent: 'center' }}>
          <Link className="btn btn-primary" to="/subscription">
            Tarif haqida
          </Link>
          <Link className="btn btn-ghost" to={catalogPath(mode)}>
            Fanlarga qaytish
          </Link>
        </div>
      ) : null}

      {result.status === 'success' && test ? (
        <>
          <PageHeader
            eyebrow={modeTitle(mode)}
            title={test.title}
            subtitle={test.description || 'Yechishdan oldin quyidagi ma’lumotlar bilan tanishing.'}
            actions={
              <div className="badge-stack">
                {test.is_demo ? <span className="badge badge-demo">Demo</span> : null}
                <span className="badge badge-muted">
                  {audienceLabel(test.target_audience)}
                </span>
                <span className="badge badge-blue">{test.subject.name}</span>
              </div>
            }
          />

          {inProgress ? (
            <div className="alert alert-info" role="status" style={{ marginBottom: '1rem' }}>
              <Icon name="clock" size={18} className="alert-icon" />
              <span>
                Sizda bu test bo‘yicha tugallanmagan urinish bor. Davom
                ettirsangiz, avval tanlagan javoblaringiz saqlanadi.
              </span>
            </div>
          ) : null}

          {startError ? (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              <Icon name="alert" size={18} className="alert-icon" />
              <span>{startError}</span>
            </div>
          ) : null}

          <div className="card card-pad">
            <p className="eyebrow">Yechishdan oldin o‘qib oling</p>
            <h2 className="section-title" style={{ fontSize: '1.3rem' }}>
              Test qoidalari
            </h2>

            <ul className="plan-features" style={{ marginTop: '1rem' }}>
              <li className="plan-feature">
                <Icon name="clock" size={18} className="tick" />
                <span>
                  <strong>Vaqt:</strong> Xohlagancha ishlash mumkin. Taymer yo‘q.
                </span>
              </li>
              <li className="plan-feature">
                <Icon name="check" size={18} className="tick" />
                <span>
                  Har bir savolda faqat bitta to‘g‘ri javob mavjud.
                </span>
              </li>
              <li className="plan-feature">
                <Icon name="info" size={18} className="tick" />
                <span>
                  Testlarni yakunlagandan so‘ng izohlarni va to‘g‘ri javoblarni
                  bilib olasiz.
                </span>
              </li>
              <li className="plan-feature">
                <Icon name="lock" size={18} className="tick" />
                <span>
                  Javoblar testni tugatganingizda bir marta yuboriladi va keyin
                  o‘zgartirib bo‘lmaydi.
                </span>
              </li>
            </ul>

            <div
              className="btn-row"
              style={{ marginTop: '1.6rem', justifyContent: 'space-between' }}
            >
              <span className="muted small">
                {accessLevel === 'VIP'
                  ? 'VIP tarif — barcha testlar ochiq.'
                  : 'Free tarif — demo testlar.'}
              </span>

              {inProgress ? (
                <Link className="btn btn-primary btn-lg" to={`/attempts/${inProgress.id}`}>
                  <Icon name="play" size={17} />
                  Davom etish
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={handleStart}
                  disabled={starting}
                >
                  {starting ? (
                    <>
                      <span className="spinner on-btn" aria-hidden="true" />
                      Boshlanmoqda…
                    </>
                  ) : (
                    <>
                      <Icon name="play" size={17} />
                      Testni boshlash
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <p className="muted small" style={{ marginTop: '1rem' }}>
            Testni boshlaganingizdan so‘ng savollar birma-bir ko‘rsatiladi.
            Xohlagan paytda orqaga qaytib javobni o‘zgartirishingiz mumkin.
          </p>

          <div className="notice" style={{ marginTop: '1rem' }}>
            <Icon name="shield" size={18} />
            <span>
              Javoblar va izohlar test yakunlangunga qadar yashiriladi. Bu test
              natijasining adolatli bo‘lishini ta’minlaydi.
            </span>
          </div>

          <p className="muted small" style={{ marginTop: '1rem' }}>
            Fan:{' '}
            <Link to={`${catalogPath(mode)}/subjects/${test.subject.id}`}>
              {test.subject.name}
            </Link>
          </p>
        </>
      ) : null}
    </div>
  )
}
