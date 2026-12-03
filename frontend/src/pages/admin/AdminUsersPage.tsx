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
import { formatDateTime } from '../../lib/format'

function boolParam(value: string | null): boolean | undefined {
  if (value === 'true') return true
  if (value === 'false') return false
  return undefined
}

export function AdminUsersPage() {
  usePageTitle('Boshqaruv · Foydalanuvchilar')

  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get('page_size') ?? '20') || 20))
  const search = searchParams.get('search') ?? ''
  const isActive = boolParam(searchParams.get('is_active'))
  const isStaff = boolParam(searchParams.get('is_staff'))
  const isSuperuser = boolParam(searchParams.get('is_superuser'))

  const [searchInput, setSearchInput] = useState(search)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [confirm, setConfirm] = useState<{ id: number; login: string; active: boolean } | null>(null)

  const users = useAsyncData(
    `admin-users-${page}-${pageSize}-${search}-${isActive}-${isStaff}-${isSuperuser}`,
    () =>
      adminApi.getUsers({
        page,
        page_size: pageSize,
        search,
        is_active: isActive,
        is_staff: isStaff,
        is_superuser: isSuperuser,
      }),
  )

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

  async function setActive(id: number, active: boolean) {
    if (busyId !== null) return
    setBusyId(id)
    setActionError(null)
    try {
      await adminApi[active ? 'activateUser' : 'deactivateUser'](id)
      setConfirm(null)
      users.reload()
    } catch (caught) {
      setActionError(toUserMessage(caught))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Boshqaruv"
        title="Foydalanuvchilar"
        subtitle="Hisoblar ro‘yxati. Oddiy foydalanuvchilarni faollashtirish yoki faolsizlantirish mumkin. Parollar ko‘rsatilmaydi."
      />

      {actionError ? (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          <Icon name="alert" size={18} className="alert-icon" />
          <span>{actionError}</span>
        </div>
      ) : null}

      <div className="toolbar">
        <form
          className="toolbar-grow"
          onSubmit={(event) => {
            event.preventDefault()
            updateParams({ search: searchInput })
          }}
        >
          <div className="field">
            <label className="field-label" htmlFor="user-search">Qidirish</label>
            <div className="input-wrap">
              <input
                id="user-search"
                className="input"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Login, foydalanuvchi nomi yoki Telegram ID"
              />
            </div>
          </div>
          <button type="submit" className="btn btn-secondary">Qidirish</button>
        </form>

        <select
          className="input"
          style={{ maxWidth: 160 }}
          value={isActive === undefined ? '' : String(isActive)}
          onChange={(event) => updateParams({ is_active: event.target.value || undefined })}
          aria-label="Holat bo‘yicha filtrlash"
        >
          <option value="">Holat: barchasi</option>
          <option value="true">Faol</option>
          <option value="false">Faol emas</option>
        </select>

        <select
          className="input"
          style={{ maxWidth: 150 }}
          value={isStaff === undefined ? '' : String(isStaff)}
          onChange={(event) => updateParams({ is_staff: event.target.value || undefined })}
          aria-label="Xodim bo‘yicha filtrlash"
        >
          <option value="">Xodim: barchasi</option>
          <option value="true">Xodim</option>
          <option value="false">Oddiy</option>
        </select>

        <select
          className="input"
          style={{ maxWidth: 190 }}
          value={isSuperuser === undefined ? '' : String(isSuperuser)}
          onChange={(event) => updateParams({ is_superuser: event.target.value || undefined })}
          aria-label="Bosh administrator bo‘yicha filtrlash"
        >
          <option value="">Bosh admin: barchasi</option>
          <option value="true">Bosh admin</option>
          <option value="false">Bosh admin emas</option>
        </select>
      </div>

      {users.status === 'loading' ? <PageLoader label="Foydalanuvchilar yuklanmoqda…" /> : null}
      {users.status === 'error' ? <ErrorState title="Foydalanuvchilarni yuklab bo‘lmadi" message={toUserMessage(users.error)} onRetry={users.reload} /> : null}

      {users.status === 'success' && users.data ? (
        users.data.results.length === 0 ? (
          <EmptyState icon="user" title="Foydalanuvchilar yo‘q" message="Tanlangan filtrlarga mos foydalanuvchi topilmadi." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Foydalanuvchi</th>
                    <th>Telegram</th>
                    <th>Qo‘shilgan</th>
                    <th>Holat</th>
                    <th>Rol</th>
                    <th>Amallar</th>
                  </tr>
                </thead>
                <tbody>
                  {users.data.results.map((user) => {
                    const admin = user.is_staff || user.is_superuser
                    return (
                      <tr key={user.id}>
                        <td>{user.id}</td>
                        <td>
                          <Link className="list-title" to={`/admin/users/${user.id}`}>{user.username || user.login}</Link>
                          <div className="list-sub">{user.login}</div>
                        </td>
                        <td>{user.telegram_id ?? '—'}</td>
                        <td>{formatDateTime(user.date_joined)}</td>
                        <td>
                          <span className={user.is_active ? 'badge badge-success' : 'badge badge-danger'}>
                            {user.is_active ? 'Faol' : 'Faol emas'}
                          </span>
                        </td>
                        <td>
                          {user.is_superuser ? <span className="badge badge-vip">Bosh administrator</span> : user.is_staff ? <span className="badge badge-blue">Xodim</span> : <span className="badge badge-muted">Foydalanuvchi</span>}
                        </td>
                        <td>
                          <div className="btn-row">
                            <Link className="btn btn-ghost btn-sm" to={`/admin/users/${user.id}`}>Ko‘rish</Link>
                            {!admin ? (
                              user.is_active ? (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => setConfirm({ id: user.id, login: user.login, active: false })}
                                  disabled={busyId === user.id}
                                >
                                  Faolsizlantirish
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => void setActive(user.id, true)}
                                  disabled={busyId === user.id}
                                >
                                  Faollashtirish
                                </button>
                              )
                            ) : (
                              <span className="muted small">Administrator sifatida boshqariladi</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={page} total={users.data.count} pageSize={pageSize} onPage={onPage} />
          </>
        )
      ) : null}

      <ConfirmDialog
        open={confirm !== null}
        title="Foydalanuvchini faolsizlantirish"
        confirmLabel="Faolsizlantirish"
        busy={busyId !== null}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && void setActive(confirm.id, confirm.active)}
      >
        <p><strong>{confirm?.login}</strong> faolsizlantirilsinmi? Hisob tarixda saqlanadi va keyin qayta faollashtirish mumkin. Administratorlar bu yerda faolsizlantirilmaydi.</p>
      </ConfirmDialog>
    </div>
  )
}
