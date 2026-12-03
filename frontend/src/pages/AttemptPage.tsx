import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { api } from '../api/client'
import type { Attempt, Question } from '../api/types'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Icon } from '../components/Icon'
import { EmptyState, ErrorState, PageLoader } from '../components/States'
import { useAsyncData } from '../hooks/useAsyncData'
import { usePageTitle } from '../hooks/usePageTitle'
import { isConflict, toUserMessage } from '../lib/errors'
import { formatDateTime } from '../lib/format'
import { pathForMode } from '../lib/modes'
import {
  clearAttemptDraft,
  getLastTestOrigin,
  readAttemptDraft,
  writeAttemptDraft,
  type AnswerDraft,
} from '../lib/session'
import { NotFoundPage } from './NotFoundPage'

interface AttemptData {
  questions: Question[]
  attempt: Attempt | null
}

export function AttemptPage() {
  const { attemptId } = useParams()
  const parsedId = Number(attemptId)
  const attemptIdNumber = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null

  usePageTitle('Test')

  const navigate = useNavigate()
  const [answers, setAnswers] = useState<AnswerDraft>(() =>
    attemptIdNumber ? readAttemptDraft(attemptIdNumber) : {},
  )
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [conflict, setConflict] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const submittingRef = useRef(false)

  const result = useAsyncData<AttemptData | null>(
    `attempt-${attemptIdNumber ?? 'invalid'}`,
    async () => {
      if (!attemptIdNumber) {
        return null
      }

      const attempts = await api.getMyAttempts()
      const attempt = attempts.find((item) => item.id === attemptIdNumber) ?? null

      if (!attempt || attempt.status !== 'IN_PROGRESS') {
        return { questions: [], attempt }
      }

      const questions = await api.getAttemptQuestions(attempt.id)
      return { questions, attempt }
    },
    attemptIdNumber !== null,
  )

  const data = result.data
  const attempt = data?.attempt ?? null
  const questions = data?.questions ?? []
  const isInProgress = attempt?.status === 'IN_PROGRESS'

  // A different attempt id in the same route slot should start from its own draft.
  useEffect(() => {
    if (!attemptIdNumber) {
      return
    }
    setAnswers(readAttemptDraft(attemptIdNumber))
    setSubmitError(null)
    setConflict(false)
    setConfirmOpen(false)
  }, [attemptIdNumber])

  // Keep a local draft so a refresh does not lose selected answers.
  useEffect(() => {
    if (!attemptIdNumber || !isInProgress) {
      return
    }
    writeAttemptDraft(attemptIdNumber, answers)
  }, [attemptIdNumber, answers, isInProgress])

  if (!attemptIdNumber) {
    return <NotFoundPage />
  }

  const answeredCount = questions.filter(
    (question) => answers[question.id] !== undefined && answers[question.id] !== null,
  ).length
  const unansweredCount = Math.max(0, questions.length - answeredCount)
  const progressPercent = questions.length
    ? Math.round((answeredCount / questions.length) * 100)
    : 0

  const origin = getLastTestOrigin()
  const testHref =
    attempt && origin && origin.testId === attempt.test.id
      ? `/catalog/${pathForMode(origin.mode)}/tests/${origin.testId}`
      : '/history'

  function selectAnswer(questionId: number, optionId: number) {
    if (submitting || conflict) {
      return
    }
    setAnswers((previous) => ({ ...previous, [questionId]: optionId }))
  }

  function handleSubmitClick() {
    if (submitting || conflict) {
      return
    }
    if (unansweredCount > 0) {
      setConfirmOpen(true)
      return
    }
    void submitAttempt()
  }

  async function submitAttempt() {
    if (submittingRef.current || conflict) {
      return
    }
    if (!attemptIdNumber || questions.length === 0) {
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setSubmitError(null)
    setConfirmOpen(false)

    try {
      await api.submitAttempt(
        attemptIdNumber,
        questions.map((question) => ({
          question: question.id,
          selected_option: answers[question.id] ?? null,
        })),
      )
      clearAttemptDraft(attemptIdNumber)
      navigate(`/results/${attemptIdNumber}`, { replace: true })
    } catch (caught) {
      if (isConflict(caught)) {
        // Another tab (or a double submit) already completed the attempt.
        clearAttemptDraft(attemptIdNumber)
        setConflict(true)
      } else {
        setSubmitError(toUserMessage(caught))
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="container">
      <Link className="back-link" to={testHref}>
        <Icon name="arrowLeft" size={16} />
        {testHref === '/history' ? 'Tarix' : 'Test haqida'}
      </Link>

      {result.status === 'loading' ? <PageLoader label="Savollar yuklanmoqda…" /> : null}

      {result.status === 'error' ? (
        <ErrorState
          title="Savollarni yuklab bo‘lmadi"
          message={toUserMessage(result.error)}
          onRetry={result.reload}
        />
      ) : null}

      {result.status === 'success' && !attempt ? (
        <EmptyState
          icon="history"
          title="Urinish topilmadi"
          message="Bu urinish sizga tegishli emas yoki o‘chirilgan bo‘lishi mumkin."
          action={
            <Link className="btn btn-secondary" to="/history">
              Tarixga qaytish
            </Link>
          }
        />
      ) : null}

      {attempt && attempt.status === 'COMPLETED' ? (
        <EmptyState
          icon="check"
          title="Bu urinish allaqachon yakunlangan"
          message="Test topshirilgan. Natija va izohlarni ko‘rish uchun quyidagi tugmani bosing."
          action={
            <Link className="btn btn-primary" to={`/results/${attempt.id}`}>
              Natijani ko‘rish
              <Icon name="arrowRight" size={16} />
            </Link>
          }
        />
      ) : null}

      {attempt && attempt.status === 'ABANDONED' ? (
        <EmptyState
          icon="clock"
          title="Bu urinish tashlab ketilgan"
          message="Yangi urinish boshlash uchun test sahifasiga qayting."
          action={
            <Link className="btn btn-secondary" to={testHref}>
              Test sahifasiga qaytish
            </Link>
          }
        />
      ) : null}

      {isInProgress && attempt ? (
        <>
          <header className="page-header fade-up" style={{ marginBottom: '1.2rem' }}>
            <p className="eyebrow">Test jarayoni</p>
            <h1 className="page-title">{attempt.test.title}</h1>
            <p className="page-subtitle">
              Har bir savol uchun bitta javob tanlang. Testni tugatganingizdan
              so‘ng javoblarni o‘zgartirish mumkin bo‘lmaydi.
            </p>
          </header>

          {conflict ? (
            <div className="alert alert-warning" role="alert" style={{ marginBottom: '1rem' }}>
              <Icon name="warning" size={18} className="alert-icon" />
              <span style={{ flex: 1 }}>
                Bu test allaqachon topshirilgan. Takroriy yuborishning oldi
                olindi.{' '}
                <Link to={`/results/${attempt.id}`}>Natijani ko‘rish</Link>
              </span>
            </div>
          ) : null}

          {submitError ? (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              <Icon name="alert" size={18} className="alert-icon" />
              <span style={{ flex: 1 }}>{submitError}</span>
            </div>
          ) : null}

          {questions.length === 0 ? (
            <EmptyState
              icon="info"
              title="Bu testda savollar yo‘q"
              message="Hozircha bu test uchun savollar qo‘shilmagan. Keyinroq qayta urinib ko‘ring."
              action={
                <Link className="btn btn-secondary" to="/history">
                  Tarixga qaytish
                </Link>
              }
            />
          ) : (
            <div className="attempt-layout">
              <div className="attempt-main">
                <div className="question-list">
                  {questions.map((question, index) => (
                    <fieldset className="card question-card" key={question.id}>
                      <legend className="visually-hidden">
                        Savol {index + 1}: {question.text}
                      </legend>

                      <div className="question-head">
                        <span className="question-number" aria-hidden="true">
                          {index + 1}
                        </span>
                        <p className="question-text">{question.text}</p>
                      </div>

                      <div className="option-list">
                        {question.options.map((option) => {
                          const checked = answers[question.id] === option.id
                          return (
                            <label
                              key={option.id}
                              className={`option${checked ? ' selected' : ''}`}
                            >
                              <input
                                type="radio"
                                name={`question-${question.id}`}
                                value={option.id}
                                checked={checked}
                                onChange={() => selectAnswer(question.id, option.id)}
                                disabled={submitting || conflict}
                              />
                              <span className="option-radio" aria-hidden="true" />
                              <span className="option-content">{option.text}</span>
                            </label>
                          )
                        })}
                      </div>
                    </fieldset>
                  ))}
                </div>

                <div className="sticky-actions" style={{ marginTop: '1.2rem' }}>
                  <div className="submit-summary">
                    <span>
                      <strong>{answeredCount}</strong> / {questions.length} savol
                      javoblangan
                    </span>
                    {unansweredCount > 0 ? (
                      <span>{unansweredCount} ta savol javobsiz qoldi</span>
                    ) : (
                      <span>Barcha savollarga javob berdingiz</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={handleSubmitClick}
                    disabled={submitting || conflict}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner on-btn" aria-hidden="true" />
                        Yuborilmoqda…
                      </>
                    ) : (
                      <>
                        <Icon name="check" size={18} />
                        Tugatish
                      </>
                    )}
                  </button>
                </div>
              </div>

              <aside className="attempt-side" aria-label="Test jarayoni">
                <div className="card card-pad attempt-progress">
                  <div className="progress-text">
                    <span>Jarayon</span>
                    <span>
                      {answeredCount} / {questions.length}
                    </span>
                  </div>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-label="Javob berilgan savollar"
                    aria-valuemin={0}
                    aria-valuemax={questions.length}
                    aria-valuenow={answeredCount}
                    aria-valuetext={`${progressPercent}% bajarildi`}
                  >
                    <div
                      className="progress-bar"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <p className="muted small">
                    {progressPercent}% bajarildi
                    {unansweredCount > 0 ? ` • ${unansweredCount} ta javobsiz` : ''}
                  </p>
                </div>

                <div className="card card-pad">
                  <p className="list-title">Test ma’lumoti</p>
                  <dl className="plan-meta" style={{ marginTop: '0.75rem' }}>
                    <div>
                      <dt>Urinish</dt>
                      <dd>#{attempt.id}</dd>
                    </div>
                    <div>
                      <dt>Boshlandi</dt>
                      <dd style={{ fontSize: '0.82rem' }}>
                        {formatDateTime(attempt.started_at)}
                      </dd>
                    </div>
                    <div>
                      <dt>Savollar</dt>
                      <dd>{questions.length} ta</dd>
                    </div>
                  </dl>
                </div>

                <div className="notice">
                  <Icon name="info" size={18} />
                  <span>
                    Javoblaringiz brauzerda ham saqlanadi. Sahifani yangilasangiz
                    ham tanlovlaringiz yo‘qolmaydi.
                  </span>
                </div>
              </aside>
            </div>
          )}
        </>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title="Testni tugatishni tasdiqlang"
        confirmLabel={submitting ? 'Yuborilmoqda…' : 'Ha, tugatish'}
        busy={submitting}
        onConfirm={() => {
          void submitAttempt()
        }}
        onCancel={() => setConfirmOpen(false)}
      >
        <p>
          Sizda <strong>{unansweredCount} ta</strong> savol javobsiz qoldi. Testni
          tugatsangiz, ular noto‘g‘ri hisoblanadi va javoblarni o‘zgartirish
          mumkin bo‘lmaydi.
        </p>
      </ConfirmDialog>
    </div>
  )
}
