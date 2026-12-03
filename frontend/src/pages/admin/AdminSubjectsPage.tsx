import { useState } from 'react'

import type { Subject } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState, ErrorState, PageLoader } from '../../components/States'
import { useAsyncData } from '../../hooks/useAsyncData'
import { usePageTitle } from '../../hooks/usePageTitle'
import { toUserMessage } from '../../lib/errors'
import { adminApi } from '../../api/adminApi'
import { fieldError } from '../../lib/adminForm'

const emptyForm = { name: '', description: '', is_active: true }

export function AdminSubjectsPage() {
  usePageTitle('Boshqaruv · Fanlar')

  const subjects = useAsyncData('admin-subjects', () => adminApi.getSubjects())
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState<Subject | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function submit() {
    if (saving) return
    if (!form.name.trim()) {
      setError(new Error('Fan nomini kiriting.'))
      return
    }
    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      if (editing) {
        await adminApi.updateSubject(editing.id, {
          name: form.name.trim(),
          description: form.description,
          is_active: form.is_active,
        })
        setMessage('Fan yangilandi.')
      } else {
        await adminApi.createSubject({
          name: form.name.trim(),
          description: form.description,
          is_active: form.is_active,
        })
        setMessage('Fan yaratildi.')
      }
      setForm(emptyForm)
      setEditing(null)
      subjects.reload()
    } catch (caught) {
      setError(caught)
    } finally {
      setSaving(false)
    }
  }

  async function setActive(subject: Subject, is_active: boolean) {
    setError(null)
    try {
      await adminApi.updateSubject(subject.id, { is_active })
      subjects.reload()
    } catch (caught) {
      setError(caught)
    }
  }

  async function remove() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    setError(null)
    try {
      await adminApi.deleteSubject(deleteTarget.id)
      setDeleteTarget(null)
      subjects.reload()
    } catch (caught) {
      setError(caught)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Boshqaruv" title="Fanlar" subtitle="Fanlarni yaratish, tahrirlash, faollashtirish yoki o‘chirish. Testlar mavjud bo‘lsa, o‘chirish bloklanadi." />

      <div className="card card-pad" style={{ marginBottom: '1.25rem' }}>
        <h2 className="section-title">{editing ? `“${editing.name}” fanini tahrirlash` : 'Yangi fan'}</h2>
        <div className="form-grid" style={{ marginTop: '0.85rem' }}>
          <div className="field">
            <label className="field-label" htmlFor="subject-name">Nomi</label>
            <input
              id="subject-name"
              className="input"
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              aria-invalid={fieldError(error, 'name') ? true : undefined}
            />
            {fieldError(error, 'name') ? <p className="field-error">{fieldError(error, 'name')}</p> : null}
          </div>
          <div className="field">
            <label className="field-label" htmlFor="subject-desc">Tavsif</label>
            <input id="subject-desc" className="input" value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} />
          </div>
          <label className="checkbox">
            <input type="checkbox" checked={form.is_active} onChange={(event) => setForm((prev) => ({ ...prev, is_active: event.target.checked }))} />
            Faol
          </label>
          <div className="btn-row">
            <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={saving}>
              {saving ? <span className="spinner on-btn" aria-hidden="true" /> : <Icon name="check" size={16} />}
              {editing ? 'Saqlash' : 'Yaratish'}
            </button>
            {editing ? <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(emptyForm); setError(null); }}>Bekor qilish</button> : null}
          </div>
        </div>
        {error ? <div className="alert alert-error" role="alert" style={{ marginTop: '0.85rem' }}>{toUserMessage(error)}</div> : null}
        {message ? <div className="alert alert-success" role="status" style={{ marginTop: '0.85rem' }}>{message}</div> : null}
      </div>

      {subjects.status === 'loading' ? <PageLoader label="Fanlar yuklanmoqda…" /> : null}
      {subjects.status === 'error' ? <ErrorState title="Fanlarni yuklab bo‘lmadi" message={toUserMessage(subjects.error)} onRetry={subjects.reload} /> : null}
      {subjects.status === 'success' && subjects.data ? (
        subjects.data.length === 0 ? (
          <EmptyState icon="book" title="Fanlar yo‘q" message="Yangi fan yarating." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>ID</th><th>Nomi</th><th>Tavsif</th><th>Holat</th><th>Amallar</th></tr></thead>
              <tbody>
                {subjects.data.map((subject) => (
                  <tr key={subject.id}>
                    <td>{subject.id}</td>
                    <td>{subject.name}</td>
                    <td>{subject.description || '—'}</td>
                    <td>{subject.is_active ? <span className="badge badge-success">Faol</span> : <span className="badge badge-muted">Faol emas</span>}</td>
                    <td>
                      <div className="btn-row">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setEditing(subject); setForm({ name: subject.name, description: subject.description, is_active: subject.is_active }); }}>Tahrirlash</button>
                        {subject.is_active ? (
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void setActive(subject, false)}>Faolsizlantirish</button>
                        ) : (
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void setActive(subject, true)}>Faollashtirish</button>
                        )}
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(subject)}>O‘chirish</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}

      <ConfirmDialog open={deleteTarget !== null} title="Fanni o‘chirish" confirmLabel="O‘chirish" busy={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={() => void remove()}>
        <p><strong>{deleteTarget?.name}</strong> o‘chirilsinmi? Agar bu fanga testlar bog‘langan bo‘lsa, o‘chirish amalga oshmaydi va fan saqlanib qoladi.</p>
      </ConfirmDialog>
    </div>
  )
}
