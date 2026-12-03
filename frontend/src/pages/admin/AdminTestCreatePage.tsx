import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { adminApi } from '../../api/adminApi'
import type { AdminAnswerOption, AdminTestPayload, QuestionPayload } from '../../api/adminTypes'
import type { TargetAudience } from '../../api/types'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { ErrorState, PageLoader } from '../../components/States'
import { QuestionEditor, type QuestionEditorValue } from '../../components/QuestionEditor'
import { useAsyncData } from '../../hooks/useAsyncData'
import { usePageTitle } from '../../hooks/usePageTitle'
import { toUserMessage } from '../../lib/errors'
import { fieldError } from '../../lib/adminForm'

const emptyQuestion = (order: number): QuestionEditorValue => ({
  text: '',
  explanation: '',
  order,
  options: [
    { text: '', is_correct: true, order: 1 },
    { text: '', is_correct: false, order: 2 },
  ],
})

function stripOptions(options: AdminAnswerOption[]): AdminAnswerOption[] {
  return options.map((option, index) => ({ text: option.text, is_correct: option.is_correct, order: option.order ?? index + 1 }))
}

export function AdminTestCreatePage() {
  usePageTitle('Boshqaruv · Test yaratish')
  const navigate = useNavigate()

  const subjects = useAsyncData('admin-create-test-subjects', () => adminApi.getSubjects())

  const [subject, setSubject] = useState<number | undefined>(undefined)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [targetAudience, setTargetAudience] = useState<TargetAudience>('ALL')
  const [isDemo, setIsDemo] = useState(false)
  const [isActive, setIsActive] = useState(true)
  const [questions, setQuestions] = useState<QuestionEditorValue[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function submit() {
    if (saving) return
    setError(null)

    if (!title.trim()) { setError(new Error('Test nomini kiriting.')); return }
    if (!subject) { setError(new Error('Fanni tanlang.')); return }

    const payloadQuestions: QuestionPayload[] = questions.map((question) => ({
      text: question.text,
      explanation: question.explanation,
      order: question.order,
      options: stripOptions(question.options),
    }))

    const payload: AdminTestPayload = {
      subject,
      title: title.trim(),
      description,
      target_audience: targetAudience,
      is_demo: isDemo,
      is_active: isActive,
      ...(questions.length ? { questions: payloadQuestions } : {}),
    }

    setSaving(true)
    try {
      const created = await adminApi.createTest(payload)
      navigate(`/admin/tests/${created.id}`)
    } catch (caught) {
      setError(caught)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <Link className="back-link" to="/admin/tests"><Icon name="arrowLeft" size={16} />Testlar</Link>
      <PageHeader eyebrow="Boshqaruv" title="Test yaratish" subtitle="Test ma’lumotlari va ixtiyoriy savollar. Savollarni keyinroq “Savollar” bo‘limida ham qo‘shish mumkin." />

      {subjects.status === 'loading' ? <PageLoader /> : null}
      {subjects.status === 'error' ? <ErrorState message={toUserMessage(subjects.error)} onRetry={subjects.reload} /> : null}

      <div className="card card-pad">
        <div className="form-grid">
          <div className="field">
            <label className="field-label" htmlFor="test-subject">Fan</label>
            <select id="test-subject" className="input" value={subject ?? ''} onChange={(event) => setSubject(event.target.value ? Number(event.target.value) : undefined)} aria-invalid={fieldError(error, 'subject') ? true : undefined}>
              <option value="">Fanni tanlang</option>
              {(subjects.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            {fieldError(error, 'subject') ? <p className="field-error">{fieldError(error, 'subject')}</p> : null}
          </div>
          <div className="field">
            <label className="field-label" htmlFor="test-title">Nomi</label>
            <input id="test-title" className="input" value={title} onChange={(event) => setTitle(event.target.value)} aria-invalid={fieldError(error, 'title') ? true : undefined} />
            {fieldError(error, 'title') ? <p className="field-error">{fieldError(error, 'title')}</p> : null}
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label className="field-label" htmlFor="test-desc">Tavsif</label>
            <textarea id="test-desc" className="input" rows={3} value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="test-audience">Auditoriya</label>
            <select id="test-audience" className="input" value={targetAudience} onChange={(event) => setTargetAudience(event.target.value as TargetAudience)}>
              <option value="STUDENT">O‘quvchilar</option>
              <option value="TEACHER">O‘qituvchilar</option>
              <option value="ALL">Barcha uchun</option>
            </select>
          </div>
          <div className="field" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <label className="checkbox"><input type="checkbox" checked={isDemo} onChange={(event) => setIsDemo(event.target.checked)} />Demo (bepul)</label>
            <label className="checkbox"><input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />Faol</label>
          </div>
        </div>

        <section style={{ marginTop: '1.25rem' }}>
          <div className="section-head" style={{ marginTop: 0 }}>
            <h2 className="section-title">Savollar (ixtiyoriy)</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQuestions((prev) => [...prev, emptyQuestion(prev.length + 1)])}>Savol qo‘shish</button>
          </div>
          {questions.length === 0 ? <p className="muted small">Testni hozir yaratib, savollarni keyinroq qo‘shishingiz mumkin.</p> : null}
          {questions.map((question, index) => (
            <div className="card card-pad" style={{ marginBottom: '0.85rem' }} key={index}>
              <div className="section-head" style={{ marginTop: 0 }}>
                <h3 className="section-title">{index + 1}-savol</h3>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== index))}>O‘chirish</button>
              </div>
              <QuestionEditor idPrefix={`create-q-${index}`} value={question} onChange={(value) => setQuestions((prev) => prev.map((q, i) => (i === index ? value : q)))} error={null} />
            </div>
          ))}
        </section>

        {error ? <div className="alert alert-error" role="alert" style={{ marginTop: '0.85rem' }}>{toUserMessage(error)}</div> : null}

        <div className="btn-row" style={{ marginTop: '1.25rem', justifyContent: 'space-between' }}>
          <Link className="btn btn-ghost" to="/admin/tests">Bekor qilish</Link>
          <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={saving}>
            {saving ? <span className="spinner on-btn" aria-hidden="true" /> : <Icon name="check" size={16} />}
            Test yaratish
          </button>
        </div>
      </div>
    </div>
  )
}
