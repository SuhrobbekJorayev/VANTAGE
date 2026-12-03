import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { adminApi } from '../../api/adminApi'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { Pagination } from '../../components/Pagination'
import { EmptyState, ErrorState, PageLoader } from '../../components/States'
import { useAsyncData } from '../../hooks/useAsyncData'
import { usePageTitle } from '../../hooks/usePageTitle'
import { toUserMessage } from '../../lib/errors'

export function AdminQuestionsPage() {
  usePageTitle('Boshqaruv · Savollar')

  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const test = searchParams.get('test') ? Number(searchParams.get('test')) : undefined
  const subject = searchParams.get('subject') ? Number(searchParams.get('subject')) : undefined
  const search = searchParams.get('search') ?? ''
  const [searchInput, setSearchInput] = useState(search)

  const [deleteTarget, setDeleteTarget] = useState<{ id: number; text: string } | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const questions = useAsyncData(
    `admin-questions-${page}-${test}-${subject}-${search}`,
    () => adminApi.getQuestions({ page, page_size: 20, test, subject, search }),
  )
  const subjects = useAsyncData('admin-questions-subjects', () => adminApi.getSubjects())
  const tests = useAsyncData('admin-questions-tests', () => adminApi.getTests({ subject }))

  function updateParams(next: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(next)) {
      if (value === undefined || value === '') params.delete(key)
      else params.set(key, value)
    }
    params.set('page', '1')
    setSearchParams(params)
  }

  function onPage(nextPage: number) {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage))
    setSearchParams(params)
  }

  async function remove() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    setError(null)
    try {
      await adminApi.deleteQuestion(deleteTarget.id)
      setDeleteTarget(null)
      questions.reload()
    } catch (caught) {
      setError(caught)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Boshqaruv"
        title="Savollar"
        subtitle="Savollar va javob variantlarini boshqaring. Har bir savolda aynan bitta to‘g‘ri javob bo‘lishi kerak."
        actions={
          <Link className="btn btn-primary btn-sm" to={`/admin/questions/new${test ? `?test=${test}` : ''}`}>
            <Icon name="check" size={15} />Savol qo‘shish
          </Link>
        }
      />

      <div className="toolbar">
        <form className="toolbar-grow" onSubmit={(event) => { event.preventDefault(); updateParams({ search: searchInput }); }}>
          <input className="input" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Savol yoki izoh bo‘yicha qidirish" aria-label="Savollarni qidirish" />
          <button type="submit" className="btn btn-secondary">Qidirish</button>
        </form>
        <select className="input" style={{ maxWidth: 200 }} value={subject ?? ''} onChange={(event) => updateParams({ subject: event.target.value || undefined, test: undefined })} aria-label="Fan bo‘yicha filtrlash">
          <option value="">Fan: barchasi</option>
          {(subjects.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="input" style={{ maxWidth: 200 }} value={test ?? ''} onChange={(event) => updateParams({ test: event.target.value || undefined })} aria-label="Test bo‘yicha filtrlash">
          <option value="">Test: barchasi</option>
          {(tests.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      </div>

      {error ? <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>{toUserMessage(error)}</div> : null}

      {questions.status === 'loading' ? <PageLoader label="Savollar yuklanmoqda…" /> : null}
      {questions.status === 'error' ? <ErrorState title="Savollarni yuklab bo‘lmadi" message={toUserMessage(questions.error)} onRetry={questions.reload} /> : null}

      {questions.status === 'success' && questions.data ? (
        questions.data.results.length === 0 ? (
          <EmptyState icon="target" title="Savollar yo‘q" message="Tanlangan filtrlarga mos savol topilmadi." action={<Link className="btn btn-secondary" to={`/admin/questions/new${test ? `?test=${test}` : ''}`}>Savol qo‘shish</Link>} />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Tartib</th><th>Savol</th><th>Test</th><th>Variantlar</th><th>To‘g‘ri</th><th>Amallar</th></tr></thead>
                <tbody>
                  {questions.data.results.map((question) => (
                    <tr key={question.id}>
                      <td>{question.order}</td>
                      <td>{question.text}<div className="list-sub">{question.explanation}</div></td>
                      <td>{question.test_title}</td>
                      <td>{question.options.length}</td>
                      <td>{question.options.filter((o) => o.is_correct).length}</td>
                      <td>
                        <div className="btn-row">
                          <Link className="btn btn-ghost btn-sm" to={`/admin/questions/${question.id}`}>Tahrirlash</Link>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget({ id: question.id, text: question.text })}>O‘chirish</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} total={questions.data.count} pageSize={20} onPage={onPage} />
          </>
        )
      ) : null}

      <ConfirmDialog open={deleteTarget !== null} title="Savolni o‘chirish" confirmLabel="O‘chirish" busy={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={() => void remove()}>
        <p><strong>{deleteTarget?.text}</strong> o‘chirilsinmi? Javob variantlari ham o‘chiriladi. Oldingi natijalardagi yozuvlar saqlanadi.</p>
      </ConfirmDialog>
    </div>
  )
}
