import { useState } from 'react'

import { adminApi } from '../../api/adminApi'
import type { Admin } from '../../api/adminTypes'
import { useAuth } from '../../auth/AuthContext'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { Pagination } from '../../components/Pagination'
import { EmptyState, ErrorState, PageLoader } from '../../components/States'
import { useAsyncData } from '../../hooks/useAsyncData'
import { usePageTitle } from '../../hooks/usePageTitle'
import { toUserMessage } from '../../lib/errors'
import { fieldError } from '../../lib/adminForm'
import { formatDateTime } from '../../lib/format'

interface AdminForm {
  login: string
  username: string
  password: string
  is_active: boolean
}

const emptyForm: AdminForm = { login: '', username: '', password: '', is_active: true }

export function AdminAdminsPage() {
  usePageTitle('Boshqaruv · Administratorlar')
  const { user: currentUser } = useAuth()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(undefined)

  const admins = useAsyncData(
    `admin-admins-${page}-${search}-${isActiveFilter}`,
    () => adminApi.getAdmins({ page, page_size: 20, search, is_active: isActiveFilter }),
  )

  const [form, setForm] = useState<AdminForm>(emptyForm)
  const [editing, setEditing] = useState<Admin | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [message, setMessage] = useState<string | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<Admin | null>(null)
  const [revokeTarget, setRevokeTarget] = useState<Admin | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<Admin | null>(null)
  const [actionBusy, setActionBusy] = useState(false)

  async function save() {
    if (saving) return
    if (!form.login.trim() || !form.username.trim()) { setError(new Error('Login va foydalanuvchi nomini kiriting.')); return }
    if (!editing && form.password.length < 4) { setError(new Error('Parol kamida 4 ta belgidan iborat bo‘lishi kerak.')); return }
    if (form.password && form.password.length < 4) { setError(new Error('Parol kamida 4 ta belgidan iborat bo‘lishi kerak.')); return }

    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      if (editing) {
        await adminApi.updateAdmin(editing.id, {
          login: form.login.trim(),
          username: form.username.trim(),
          ...(form.password ? { password: form.password } : {}),
          ...(editing.id !== currentUser?.id ? { is_active: form.is_active } : {}),
        })
        setMessage('Administrator yangilandi.')
      } else {
        await adminApi.createAdmin({
          login: form.login.trim(),
          username: form.username.trim(),
          password: form.password,
          is_active: form.is_active,
        })
        setMessage('Administrator yaratildi.')
      }
      setForm(emptyForm)
      setEditing(null)
      admins.reload()
    } catch (caught) {
      setError(caught)
    } finally {
      setSaving(false)
    }
  }

  async function action(fn: () => Promise<unknown>) {
    if (actionBusy) return
    setActionBusy(true)
    setError(null)
    try {
      await fn()
      setDeleteTarget(null)
      setRevokeTarget(null)
      setDeactivateTarget(null)
      admins.reload()
    } catch (caught) {
      setError(caught)
    } finally {
      setActionBusy(false)
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Faqat bosh administrator" title="Administratorlar" subtitle="Administratorlarni yaratish, tahrirlash, faollashtirish yoki o‘chirish. Bu bo‘lim faqat bosh administratorlar uchun." />

      <div className="notice" style={{ marginBottom: '1rem' }}>
        <Icon name="shield" size={18} />
        <span>Faqat bosh administratorlar administratorlarni yaratishi, tahrirlashi, faollashtirishi yoki o‘chirishi mumkin. Bosh administrator huquqini o‘zgartirish mumkin emas. Oxirgi faol bosh administrator va o‘zingizni o‘chirish serverda himoyalangan.</span>
      </div>

      <div className="card card-pad" style={{ marginBottom: '1.25rem' }}>
        <h2 className="section-title">{editing ? `“${editing.login}” ni tahrirlash` : 'Administrator yaratish'}</h2>
        <div className="form-grid" style={{ marginTop: '0.85rem' }}>
          <div className="field">
            <label className="field-label" htmlFor="admin-login">Login</label>
            <input id="admin-login" className="input" value={form.login} onChange={(event) => setForm((prev) => ({ ...prev, login: event.target.value }))} aria-invalid={fieldError(error, 'login') ? true : undefined} />
            {fieldError(error, 'login') ? <p className="field-error">{fieldError(error, 'login')}</p> : null}
          </div>
          <div className="field">
            <label className="field-label" htmlFor="admin-username">Foydalanuvchi nomi</label>
            <input id="admin-username" className="input" value={form.username} onChange={(event) => setForm((prev) => ({ ...prev, username: event.target.value }))} aria-invalid={fieldError(error, 'username') ? true : undefined} />
            {fieldError(error, 'username') ? <p className="field-error">{fieldError(error, 'username')}</p> : null}
          </div>
          <div className="field">
            <label className="field-label" htmlFor="admin-password">{editing ? 'Yangi parol (ixtiyoriy)' : 'Parol'}</label>
            <input id="admin-password" className="input" type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))} aria-invalid={fieldError(error, 'password') ? true : undefined} />
            {fieldError(error, 'password') ? <p className="field-error">{fieldError(error, 'password')}</p> : null}
          </div>
          <label className="checkbox">
            <input type="checkbox" checked={form.is_active} onChange={(event) => setForm((prev) => ({ ...prev, is_active: event.target.checked }))} disabled={Boolean(editing && editing.id === currentUser?.id)} />
            Faol
          </label>
          <div className="btn-row">
            <button type="button" className="btn btn-primary" onClick={() => void save()} disabled={saving}>{saving ? <span className="spinner on-btn" aria-hidden="true" /> : null}{editing ? 'Saqlash' : 'Administrator yaratish'}</button>
            {editing ? <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(emptyForm); setError(null); }}>Bekor qilish</button> : null}
          </div>
        </div>
        {error ? <div className="alert alert-error" role="alert" style={{ marginTop: '0.85rem' }}>{toUserMessage(error)}</div> : null}
        {message ? <div className="alert alert-success" role="status" style={{ marginTop: '0.85rem' }}>{message}</div> : null}
      </div>

      <div className="toolbar">
        <form className="toolbar-grow" onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchInput); }}>
          <input className="input" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Login yoki foydalanuvchi nomi bo‘yicha qidirish" aria-label="Administratorlarni qidirish" />
          <button type="submit" className="btn btn-secondary">Qidirish</button>
        </form>
        <select className="input" style={{ maxWidth: 160 }} value={isActiveFilter === undefined ? '' : String(isActiveFilter)} onChange={(event) => { setPage(1); setIsActiveFilter(event.target.value === '' ? undefined : event.target.value === 'true'); }} aria-label="Holat bo‘yicha filtrlash">
          <option value="">Holat: barchasi</option><option value="true">Faol</option><option value="false">Faol emas</option>
        </select>
      </div>

      {admins.status === 'loading' ? <PageLoader label="Administratorlar yuklanmoqda…" /> : null}
      {admins.status === 'error' ? <ErrorState title="Administratorlarni yuklab bo‘lmadi" message={toUserMessage(admins.error)} onRetry={admins.reload} /> : null}

      {admins.status === 'success' && admins.data ? (
        admins.data.results.length === 0 ? (
          <EmptyState icon="shield" title="Administratorlar yo‘q" message="Tanlangan filtrlarga mos administrator topilmadi." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>ID</th><th>Administrator</th><th>Faol</th><th>Bosh administrator</th><th>Qo‘shilgan</th><th>Amallar</th></tr></thead>
                <tbody>
                  {admins.data.results.map((admin) => {
                    const self = admin.id === currentUser?.id
                    return (
                      <tr key={admin.id}>
                        <td>{admin.id}</td>
                        <td>{admin.username}<div className="list-sub">{admin.login}</div></td>
                        <td>{admin.is_active ? <span className="badge badge-success">Faol</span> : <span className="badge badge-muted">Faol emas</span>}</td>
                        <td>{admin.is_superuser ? <span className="badge badge-vip">Bosh administrator</span> : <span className="badge badge-blue">Xodim</span>}</td>
                        <td>{formatDateTime(admin.date_joined)}</td>
                        <td>
                          <div className="btn-row">
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setEditing(admin); setForm({ login: admin.login, username: admin.username, password: '', is_active: admin.is_active }); }}>Tahrirlash</button>
                            {!self ? (
                              <>
                                {admin.is_active ? (
                                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeactivateTarget(admin)}>Faolsizlantirish</button>
                                ) : (
                                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => void action(() => adminApi.activateAdmin(admin.id))} disabled={actionBusy}>Faollashtirish</button>
                                )}
                                {!admin.is_superuser ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRevokeTarget(admin)}>Xodimlikni bekor qilish</button> : null}
                                {!admin.is_superuser ? <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(admin)}>O‘chirish</button> : null}
                              </>
                            ) : <span className="muted small">O‘zingiz himoyalangansiz</span>}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={page} total={admins.data.count} pageSize={20} onPage={setPage} />
          </>
        )
      ) : null}

      <ConfirmDialog open={deactivateTarget !== null} title="Administratorni faolsizlantirish" confirmLabel="Faolsizlantirish" busy={actionBusy} onCancel={() => setDeactivateTarget(null)} onConfirm={() => deactivateTarget && void action(() => adminApi.deactivateAdmin(deactivateTarget.id))}>
        <p><strong>{deactivateTarget?.login}</strong> faolsizlantirilsinmi? Oxirgi faol bosh administrator va o‘zingizga tegishli amallar serverda bloklanadi.</p>
      </ConfirmDialog>

      <ConfirmDialog open={revokeTarget !== null} title="Xodimlikni bekor qilish" confirmLabel="Xodimlikni bekor qilish" busy={actionBusy} onCancel={() => setRevokeTarget(null)} onConfirm={() => revokeTarget && void action(() => adminApi.revokeAdmin(revokeTarget.id))}>
        <p><strong>{revokeTarget?.login}</strong> uchun administrator huquqi bekor qilinsinmi? Foydalanuvchiga Free obuna ta’minlanadi. Bosh administratorlar bu huquqdan mahrum qilinmaydi.</p>
      </ConfirmDialog>

      <ConfirmDialog open={deleteTarget !== null} title="Administratorni o‘chirish" confirmLabel="O‘chirish" busy={actionBusy} onCancel={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && void action(() => adminApi.deleteAdmin(deleteTarget.id))}>
        <p><strong>{deleteTarget?.login}</strong> o‘chirilsinmi? Hisob butunlay o‘chirilmaydi, faqat administrator huquqlari olib tashlanadi va tarix saqlanadi. Bosh administratorlarni o‘chirish va o‘zingizni o‘chirish mumkin emas.</p>
      </ConfirmDialog>
    </div>
  )
}
