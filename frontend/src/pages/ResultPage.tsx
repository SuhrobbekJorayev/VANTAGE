import { Link, useParams } from 'react-router-dom'
import type { CSSProperties } from 'react'

import { api } from '../api/client'
import { Icon } from '../components/Icon'
import { EmptyState, ErrorState, PageLoader } from '../components/States'
import { useAsyncData } from '../hooks/useAsyncData'
import { usePageTitle } from '../hooks/usePageTitle'
import { isConflict, toUserMessage } from '../lib/errors'
import { formatDateTime, formatPercent, scoreRatio } from '../lib/format'
import { pathForMode } from '../lib/modes'
import { getLastTestOrigin } from '../lib/session'
import { NotFoundPage } from './NotFoundPage'

export function ResultPage() {
  const { attemptId } = useParams()
  const parsedId = Number(attemptId)
  const attemptIdNumber = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null

  usePageTitle('Natija')

  const result = useAsyncData(
    `result-${attemptIdNumber ?? 'invalid'}`,
    async () => {
      if (!attemptIdNumber) {
        return null
      }
      return api.getAttemptResult(attemptIdNumber)
    },
    attemptIdNumber !== null,
  )

  if (!attemptIdNumber) {
    return <NotFoundPage />
  }

  const data = result.data
  const total = data?.total_questions ?? 0
  const correct = data?.correct_answers ?? 0
  const ratio = scoreRatio(correct, total)
  const percent = Math.round(ratio * 100)
  const unanswered =
    data?.answers.filter((answer) => answer.selected_option === null).length ?? 0
  const incorrect = Math.max(0, total - correct - unanswered)

  const ringColor =
    percent >= 80 ? 'var(--green)' : percent >= 50 ? 'var(--amber)' : 'var(--red)'

  const origin = getLastTestOrigin()
  const originMatches = Boolean(data && origin && origin.testId === data.test.id)
  const backTo = originMatches && origin
    ? `/catalog/${pathForMode(origin.mode)}/subjects/${origin.subjectId}`
    : '/history'
  const backLabel = originMatches ? 'Testlarga qaytish' : 'Tarixga qaytish'

  return (
    <div className="container">
      <Link className="back-link" to={backTo}>
        <Icon name="arrowLeft" size={16} />
        {backLabel}
      </Link>

      {result.status === 'loading' ? <PageLoader label="Natija yuklanmoqda…" /> : null}

      {result.status === 'error' ? (
        isConflict(result.error) ? (
          <EmptyState
            icon="clock"
            title="Bu test hali yakunlanmagan"
            message="Natijani ko‘rish uchun avval testni tugatishingiz kerak."
            action={
              <Link className="btn btn-primary" to={`/attempts/${attemptIdNumber}`}>
                Testga qaytish
              </Link>
            }
          />
        ) : (
          <ErrorState
            title="Natijani yuklab bo‘lmadi"
            message={toUserMessage(result.error)}
            onRetry={result.reload}
          />
        )
      ) : null}

      {result.status === 'success' && !data ? (
        <EmptyState
          icon="alert"
          title="Natija topilmadi"
          message="Bu urinish bo‘yicha natija mavjud emas."
          action={
            <Link className="btn btn-secondary" to="/history">
              Tarixga qaytish
            </Link>
          }
        />
      ) : null}

      {result.status === 'success' && data ? (
        <>
          <section className="card result-hero fade-up" aria-labelledby="result-heading">
            <div
              className="score-ring"
              style={
                {
                  '--score-angle': `${ratio * 360}deg`,
                  '--ring-color': ringColor,
                } as CSSProperties
              }
              role="img"
              aria-label={`Natija: ${percent} foiz, ${total} savoldan ${correct} ta to‘g‘ri`}
            >
              <div className="score-ring-inner">
                <span className="score-value">{percent}%</span>
                <span className="score-label">Natija</span>
              </div>
            </div>

            <div>
              <p className="eyebrow">Test yakunlandi</p>
              <h1 id="result-heading" className="result-title">
                {data.test.title}
              </h1>
              <p className="result-sub">
                Yakunlangan: {formatDateTime(data.completed_at)}
              </p>

              <div className="result-stats">
                <span className="badge badge-success">
                  <Icon name="check" size={13} />
                  {correct} to‘g‘ri
                </span>
                <span className="badge badge-danger">
                  <Icon name="x" size={13} />
                  {incorrect} noto‘g‘ri
                </span>
                {unanswered > 0 ? (
                  <span className="badge badge-warning">
                    {unanswered} javobsiz
                  </span>
                ) : null}
                <span className="badge badge-outline">{total} savol</span>
                <span className="badge badge-blue">
                  {formatPercent(correct, total)}
                </span>
              </div>
            </div>

            <div className="result-actions">
              <Link className="btn btn-primary" to={backTo}>
                <Icon name="arrowLeft" size={16} />
                {backLabel}
              </Link>
              <Link className="btn btn-ghost" to="/history">
                <Icon name="history" size={16} />
                Tarix
              </Link>
            </div>
          </section>

          <section aria-labelledby="answers-heading" style={{ marginTop: '2rem' }}>
            <div className="section-head" style={{ marginTop: 0 }}>
              <div>
                <h2 id="answers-heading" className="section-title">
                  Javoblar va izohlar
                </h2>
                <p className="muted small">
                  To‘g‘ri javoblar va izohlar test yakunlangandan so‘ng ko‘rsatiladi.
                </p>
              </div>
              <Link className="btn btn-ghost btn-sm" to="/history">
                Barcha natijalar
                <Icon name="arrowRight" size={15} />
              </Link>
            </div>

            {data.answers.length === 0 ? (
              <EmptyState
                icon="info"
                title="Javob tafsilotlari mavjud emas"
                message="Bu testda savollar bo‘lmagan yoki natija saqlanmagan."
              />
            ) : (
              <div className="answer-list">
                {data.answers.map((answer, index) => {
                  const selectedText = answer.selected_option?.text ?? null
                  const correctText = answer.correct_option?.text ?? null
                  const statusLabel = answer.is_correct
                    ? 'To‘g‘ri'
                    : selectedText
                      ? 'Noto‘g‘ri'
                      : 'Javobsiz'
                  const statusClass = answer.is_correct
                    ? 'badge badge-success'
                    : selectedText
                      ? 'badge badge-danger'
                      : 'badge badge-warning'

                  return (
                    <article className="card answer-card" key={`${answer.question.id}-${index}`}>
                      <div className="answer-head">
                        <div className="answer-question">
                          <span className="question-number" aria-hidden="true">
                            {index + 1}
                          </span>
                          <span>{answer.question.text}</span>
                        </div>
                        <span className={statusClass}>{statusLabel}</span>
                      </div>

                      <div className="answer-options">
                        {selectedText ? (
                          <div
                            className={`answer-option ${
                              answer.is_correct ? 'correct' : 'wrong'
                            }`}
                          >
                            <span>{selectedText}</span>
                            <span className="answer-label">
                              Sizning javobingiz {answer.is_correct ? '✓' : '✕'}
                            </span>
                          </div>
                        ) : (
                          <div className="answer-option neutral">
                            <span>Javob berilmagan</span>
                          </div>
                        )}

                        {!answer.is_correct && correctText ? (
                          <div className="answer-option correct">
                            <span>{correctText}</span>
                            <span className="answer-label">To‘g‘ri javob ✓</span>
                          </div>
                        ) : null}
                      </div>

                      {answer.explanation ? (
                        <p className="explanation">
                          <strong>Izoh:</strong> {answer.explanation}
                        </p>
                      ) : null}
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  )
}
