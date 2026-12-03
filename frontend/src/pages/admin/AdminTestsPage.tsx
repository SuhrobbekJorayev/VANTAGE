import { useState } from 'react'
import { Link } from 'react-router-dom'

import { adminApi } from '../../api/adminApi'
import type { Subject, TestSummary } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState, ErrorState, PageLoader } from '../../components/States'
import { useAsyncData } from '../../hooks/useAsyncData'
import { usePageTitle } from '../../hooks/usePageTitle'
import { toUserMessage } from '../../lib/errors'
import { audienceLabel } from '../../lib/format'

export function AdminTestsPage() {
  usePageTitle('Boshqaruv · Testlar')

  const [subject, setSubject] = useState<number | undefined>(undefined)
  const [isActive, setIsActive] = useState<boolean | undefined>(undefined)
  const [isDemo, setIsDemo] = useState<boolean | undefined>(undefined)
  const [deleteTarget, setDeleteTarget] = useState<TestSummary | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const subjects = useAsyncData('admin-test-subjects', () => adminApi.getSubjects())
  const tests = useAsyncData(
    `admin-tests-${subject}-${isActive}-${isDemo}`,
    () => adminApi.getTests({ subject, is_active: isActive, is_demo: isDemo }),
  )

  async function remove() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    setError(null)
    try {
      await adminApi.deleteTest(deleteTarget.id)
      setDeleteTarget(null)
      tests.reload()
    } catch (caught) {
      setError(caught)
    } finally {
      setDeleting(false)
    }
  }

  async function setActive(test: TestSummary, is_active: boolean) {
    setError(null)
    try {
      await adminApi.updateTest(test.id, { is_active })
      tests.reload()
    } catch (caught) {
      setError(caught)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Boshqaruv"
        title="Testlar"
        subtitle="Test ma’lumotlari, auditoriya, demo va faollik holati. Savollar “Savollar” bo‘limida boshqariladi."
        actions={<Link className="btn btn-primary btn-sm" to="/admin/tests/new"><Icon name="check" size={15} />Test yaratish</Link>}
      />

      <div className="toolbar">
        <select className="input" style={{ maxWidth: 200 }} value={subject ?? ''} onChange={(event) => setSubject(event.target.value ? Number(event.target.value) : undefined)} aria-label="Fan bo‘yicha filtrlash">
          <option value="">Fan: barchasi</option>
          {(subjects.data ?? []).map((s: Subject) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="input" style={{ maxWidth: 160 }} value={isActive === undefined ? '' : String(isActive)} onChange={(event) => setIsActive(event.target.value === '' ? undefined : event.target.value === 'true')} aria-label="Holat bo‘yicha filtrlash">
          <option value="">Holat: barchasi</option><option value="true">Faol</option><option value="false">Faol emas</option>
        </select>
        <select className="input" style={{ maxWidth: 150 }} value={isDemo === undefined ? '' : String(isDemo)} onChange={(event) => setIsDemo(event.target.value === '' ? undefined : event.target.value === 'true')} aria-label="Demo bo‘yicha filtrlash">
          <option value="">Demo: barchasi</option><option value="true">Demo</option><option value="false">Demo emas</option>
        </select>
      </div>

      {error ? <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>{toUserMessage(error)}</div> : null}

      {tests.status === 'loading' ? <PageLoader label="Testlar yuklanmoqda…" /> : null}
      {tests.status === 'error' ? <ErrorState title="Testlarni yuklab bo‘lmadi" message={toUserMessage(tests.error)} onRetry={tests.reload} /> : null}

      {tests.status === 'success' && tests.data ? (
        tests.data.length === 0 ? (
          <EmptyState icon="check" title="Testlar yo‘q" message="Tanlangan filtrlarga mos test topilmadi." action={<Link className="btn btn-secondary" to="/admin/tests/new">Test yaratish</Link>} />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>ID</th><th>Nomi</th><th>Fan</th><th>Auditoriya</th><th>Turi</th><th>Holat</th><th>Amallar</th></tr></thead>
              <tbody>
                {tests.data.map((test) => (
                  <tr key={test.id}>
                    <td>{test.id}</td>
                    <td>{test.title}<div className="list-sub">{test.description || ''}</div></td>
                    <td>{test.subject.name}</td>
                    <td>{audienceLabel(test.target_audience)}</td>
                    <td>{test.is_demo ? <span className="badge badge-demo">Demo</span> : <span className="badge badge-vip">VIP</span>}</td>
                    <td>{test.is_active ? <span className="badge badge-success">Faol</span> : <span className="badge badge-muted">Faol emas</span>}</td>
                    <td>
                      <div className="btn-row">
                        <Link className="btn btn-ghost btn-sm" to={`/admin/tests/${test.id}`}>Tahrirlash</Link>
                        <Link className="btn btn-ghost btn-sm" to={`/admin/questions?test=${test.id}`}>Savollar</Link>
                        {test.is_active ? (
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void setActive(test, false)}>Faolsizlantirish</button>
                        ) : (
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void setActive(test, true)}>Faollashtirish</button>
                        )}
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(test)}>O‘chirish</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}

      <ConfirmDialog open={deleteTarget !== null} title="Testni o‘chirish" confirmLabel="O‘chirish" busy={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={() => void remove()}>
        <p><strong>{deleteTarget?.title}</strong> o‘chirilsinmi? Agar bu testga urinishlar bog‘langan bo‘lsa, o‘chirish amalga oshmaydi va test saqlanib qoladi.</p>
      </ConfirmDialog>
    </div>
  )
}
