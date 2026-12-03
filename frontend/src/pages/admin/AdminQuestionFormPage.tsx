import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { adminApi } from '../../api/adminApi'
import type { AdminAnswerOption, QuestionPayload, QuestionUpdatePayload } from '../../api/adminTypes'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState, ErrorState, PageLoader } from '../../components/States'
import { QuestionEditor, type QuestionEditorValue } from '../../components/QuestionEditor'
import { useAsyncData } from '../../hooks/useAsyncData'
import { usePageTitle } from '../../hooks/usePageTitle'
import { toUserMessage } from '../../lib/errors'
import { fieldError } from '../../lib/adminForm'

const emptyValue: QuestionEditorValue = {
  text: '',
  explanation: '',
  order: 1,
  options: [
    { text: '', is_correct: true, order: 1 },
    { text: '', is_correct: false, order: 2 },
  ],
}

function stripOptions(options: AdminAnswerOption[]): AdminAnswerOption[] {
  return options.map((option, index) => ({ text: option.text, is_correct: option.is_correct, order: option.order ?? index + 1 }))
}

export function AdminQuestionFormPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const isNew = id === 'new' || id === undefined
  const questionId = Number(id)
  const validEdit = !isNew && Number.isInteger(questionId) && questionId > 0

  usePageTitle(isNew ? 'Boshqaruv · Savol qo‘shish' : 'Boshqaruv · Savolni tahrirlash')

  const question = useAsyncData(`admin-question-${questionId}`, () => adminApi.getQuestion(questionId), validEdit)
  const tests = useAsyncData('admin-question-tests', () => adminApi.getTests())

  const [test, setTest] = useState<number | undefined>(() => {
    const fromQuery = searchParams.get('test')
    return fromQuery ? Number(fromQuery) : undefined
  })
  const [value, setValue] = useState<QuestionEditorValue>(emptyValue)
  const [testTitle, setTestTitle] = useState<string>('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!question.data) return
    setTest(question.data.test)
    setTestTitle(question.data.test_title)
    setValue({
      text: question.data.text,
      explanation: question.data.explanation,
      order: question.data.order,
      options: question.data.options.map((option) => ({ ...option })),
    })
  }, [question.data])

  async function submit() {
    if (saving) return
    setSaving(true)
    setError(null)
    setMessage(null)

    const options = stripOptions(value.options)

    try {
      if (isNew) {
        if (!test) throw new Error('Testni tanlang.')
        const payload: QuestionPayload = { test, text: value.text, explanation: value.explanation, order: value.order, options }
        const created = await adminApi.createQuestion(payload)
        navigate(`/admin/questions/${created.id}`)
      } else {
        const payload: QuestionUpdatePayload = { text: value.text, explanation: value.explanation, order: value.order, options }
        await adminApi.updateQuestion(questionId, payload)
        setMessage('Savol yangilandi.')
        question.reload()
      }
    } catch (caught) {
      setError(caught)
    } finally {
      setSaving(false)
    }
  }

  if (!isNew && !validEdit) return <ErrorState title="Savol topilmadi" message="Manzildagi savol raqami noto‘g‘ri." />
  if (!isNew && question.status === 'error') return <ErrorState message={toUserMessage(question.error)} onRetry={question.reload} />

  return (
    <div>
      <Link className="back-link" to={`/admin/questions${test ? `?test=${test}` : ''}`}><Icon name="arrowLeft" size={16} />Savollar</Link>

      <PageHeader eyebrow="Boshqaruv" title={isNew ? 'Savol qo‘shish' : 'Savolni tahrirlash'} subtitle={isNew ? 'Savol matni va javob variantlarini kiriting.' : 'Savol matni va variantlarini yangilang. Savolni boshqa testga ko‘chirish mumkin emas.'} />

      {!isNew && question.status === 'loading' ? <PageLoader label="Savol yuklanmoqda…" /> : null}
      {!isNew && question.status === 'success' && !question.data ? <EmptyState icon="target" title="Savol topilmadi" message="Bunday savol mavjud emas." /> : null}

      <div className="card card-pad">
        {isNew ? (
          <div className="field" style={{ marginBottom: '0.85rem' }}>
            <label className="field-label" htmlFor="question-test">Test</label>
            <select id="question-test" className="input" value={test ?? ''} onChange={(event) => setTest(event.target.value ? Number(event.target.value) : undefined)} aria-invalid={fieldError(error, 'test') ? true : undefined}>
              <option value="">Testni tanlang</option>
              {(tests.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
            {fieldError(error, 'test') ? <p className="field-error">{fieldError(error, 'test')}</p> : null}
          </div>
        ) : (
          <p className="muted small" style={{ marginBottom: '0.85rem' }}>Test: <strong>{testTitle}</strong> (#{test}) — savolni boshqa testga ko‘chirish mumkin emas.</p>
        )}

        <QuestionEditor idPrefix={isNew ? 'new-question' : `question-${questionId}`} value={value} onChange={setValue} error={error} />

        {error ? <div className="alert alert-error" role="alert" style={{ marginTop: '0.85rem' }}>{toUserMessage(error)}</div> : null}
        {message ? <div className="alert alert-success" role="status" style={{ marginTop: '0.85rem' }}>{message}</div> : null}

        <div className="btn-row" style={{ marginTop: '1.25rem', justifyContent: 'space-between' }}>
          <Link className="btn btn-ghost" to={`/admin/questions${test ? `?test=${test}` : ''}`}>Bekor qilish</Link>
          <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={saving}>
            {saving ? <span className="spinner on-btn" aria-hidden="true" /> : <Icon name="check" size={16} />}
            {isNew ? 'Savol qo‘shish' : 'Saqlash'}
          </button>
        </div>
      </div>
    </div>
  )
}
