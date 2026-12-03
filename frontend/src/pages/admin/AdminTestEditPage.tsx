import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { adminApi } from '../../api/adminApi'
import type { AdminTestUpdatePayload } from '../../api/adminTypes'
import type { TargetAudience, TestSummary } from '../../api/types'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState, ErrorState, PageLoader } from '../../components/States'
import { useAsyncData } from '../../hooks/useAsyncData'
import { usePageTitle } from '../../hooks/usePageTitle'
import { toUserMessage } from '../../lib/errors'
import { fieldError } from '../../lib/adminForm'

export function AdminTestEditPage() {
  const { id } = useParams()
  const testId = Number(id)
  const valid = Number.isInteger(testId) && testId > 0

  usePageTitle('Boshqaruv · Testni tahrirlash')

  const test = useAsyncData(`admin-test-${testId}`, () => adminApi.getTests(), valid)
  const subjects = useAsyncData('admin-test-edit-subjects', () => adminApi.getSubjects(), valid)
  const questions = useAsyncData(
    `admin-test-questions-${testId}`,
    () => adminApi.getQuestions({ test: testId, page_size: 100 }),
    valid,
  )

  const current = valid ? test.data?.find((item: TestSummary) => item.id === testId) ?? null : null

  const [form, setForm] = useState<AdminTestUpdatePayload>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!current) return
    setForm({
      subject: current.subject.id,
      title: current.title,
      description: current.description,
      target_audience: current.target_audience,
      is_demo: current.is_demo,
      is_active: current.is_active,
    })
  }, [current])

  async function submit() {
    if (saving || !current) return
    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      await adminApi.updateTest(testId, form)
      setMessage('Test yangilandi.')
      test.reload()
      questions.reload()
    } catch (caught) {
      setError(caught)
    } finally {
      setSaving(false)
    }
  }

  if (!valid) return <ErrorState title="Test topilmadi" message="Manzildagi test raqami noto‘g‘ri." />

  return (
    <div>
      <Link className="back-link" to="/admin/tests"><Icon name="arrowLeft" size={16} />Testlar</Link>

      {test.status === 'loading' ? <PageLoader label="Test yuklanmoqda…" /> : null}
      {test.status === 'error' ? <ErrorState message={toUserMessage(test.error)} onRetry={test.reload} /> : null}

      {test.status === 'success' && !current ? <EmptyState icon="check" title="Test topilmadi" message="Bunday test mavjud emas yoki ko‘rinmaydi." /> : null}

      {current ? (
        <>
          <PageHeader eyebrow={`Test #${current.id}`} title={form.title ?? current.title} subtitle={`Fan: ${current.subject.name}`} actions={<Link className="btn btn-secondary btn-sm" to={`/admin/questions/new?test=${current.id}`}>Savol qo‘shish</Link>} />

          <div className="card card-pad" style={{ marginBottom: '1.25rem' }}>
            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="edit-subject">Fan</label>
                <select id="edit-subject" className="input" value={form.subject ?? current.subject.id} onChange={(event) => setForm((prev) => ({ ...prev, subject: Number(event.target.value) }))}>
                  {(subjects.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="edit-title">Nomi</label>
                <input id="edit-title" className="input" value={form.title ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))} aria-invalid={fieldError(error, 'title') ? true : undefined} />
                {fieldError(error, 'title') ? <p className="field-error">{fieldError(error, 'title')}</p> : null}
              </div>
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label className="field-label" htmlFor="edit-desc">Tavsif</label>
                <textarea id="edit-desc" className="input" rows={3} value={form.description ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="edit-audience">Auditoriya</label>
                <select id="edit-audience" className="input" value={form.target_audience ?? current.target_audience} onChange={(event) => setForm((prev) => ({ ...prev, target_audience: event.target.value as TargetAudience }))}>
                  <option value="STUDENT">O‘quvchilar</option><option value="TEACHER">O‘qituvchilar</option><option value="ALL">Barcha uchun</option>
                </select>
              </div>
              <div className="field" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <label className="checkbox"><input type="checkbox" checked={form.is_demo ?? current.is_demo} onChange={(event) => setForm((prev) => ({ ...prev, is_demo: event.target.checked }))} />Demo</label>
                <label className="checkbox"><input type="checkbox" checked={form.is_active ?? current.is_active} onChange={(event) => setForm((prev) => ({ ...prev, is_active: event.target.checked }))} />Faol</label>
              </div>
            </div>
            {error ? <div className="alert alert-error" role="alert" style={{ marginTop: '0.85rem' }}>{toUserMessage(error)}</div> : null}
            {message ? <div className="alert alert-success" role="status" style={{ marginTop: '0.85rem' }}>{message}</div> : null}
            <div className="btn-row" style={{ marginTop: '0.85rem' }}>
              <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={saving}>{saving ? <span className="spinner on-btn" aria-hidden="true" /> : null}Ma’lumotlarni saqlash</button>
            </div>
            <p className="muted small" style={{ marginTop: '0.6rem' }}>Savollar testni tahrirlash orqali o‘zgartirilmaydi. Ular “Savollar” bo‘limida boshqariladi. Urinishlari mavjud testni o‘chirib bo‘lmaydi.</p>
          </div>

          <section>
            <div className="section-head"><h2 className="section-title">Savollar</h2><Link className="btn btn-secondary btn-sm" to={`/admin/questions?test=${current.id}`}>Savollarni ochish</Link></div>
            {questions.status === 'loading' ? <PageLoader /> : null}
            {questions.status === 'success' && questions.data ? (
              questions.data.results.length === 0 ? (
                <EmptyState icon="target" title="Savollar yo‘q" message="Savol qo‘shing." action={<Link className="btn btn-secondary" to={`/admin/questions/new?test=${current.id}`}>Savol qo‘shish</Link>} />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Tartib</th><th>Savol</th><th>Variantlar</th><th>To‘g‘ri</th><th>Amallar</th></tr></thead>
                    <tbody>
                      {questions.data.results.map((question) => (
                        <tr key={question.id}>
                          <td>{question.order}</td>
                          <td>{question.text}</td>
                          <td>{question.options.length}</td>
                          <td>{question.options.filter((o) => o.is_correct).length}</td>
                          <td><Link className="btn btn-ghost btn-sm" to={`/admin/questions/${question.id}`}>Tahrirlash</Link></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  )
}
