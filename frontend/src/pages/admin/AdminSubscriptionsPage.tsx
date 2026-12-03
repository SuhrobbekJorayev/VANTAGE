import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { adminApi } from '../../api/adminApi'
import type { AdminSubscription } from '../../api/adminTypes'
import type { SubscriptionStatus } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { PageHeader } from '../../components/PageHeader'
import { Pagination } from '../../components/Pagination'
import { EmptyState, ErrorState, PageLoader } from '../../components/States'
import { useAsyncData } from '../../hooks/useAsyncData'
import { usePageTitle } from '../../hooks/usePageTitle'
import { toUserMessage } from '../../lib/errors'
import { formatDateTime, subscriptionStatusLabel } from '../../lib/format'

const STATUSES: SubscriptionStatus[] = ['ACTIVE', 'EXPIRED', 'CANCELLED']

function boolParam(value: string | null): boolean | undefined {
  if (value === 'true') return true
  if (value === 'false') return false
  return undefined
}

function parseDuration(value: string): number | undefined {
  if (value.trim() === '') return undefined
  const days = Number(value)
  if (!Number.isInteger(days) || days < 1 || days > 3650) {
    throw new Error('Muddat 1–3650 kun oralig‘ida butun son bo‘lishi kerak.')
  }
  return days
}

export function AdminSubscriptionsPage() {
  usePageTitle('Boshqaruv · Obunalar')

  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const pageSize = 20
  const userParam = searchParams.get('user')
  const userId = userParam ? Number(userParam) : undefined
  const statusParam = searchParams.get('status') as SubscriptionStatus | null
  const plan = searchParams.get('plan') ?? undefined
  const vip = boolParam(searchParams.get('vip'))
  const active = boolParam(searchParams.get('active'))

  const [grantUser, setGrantUser] = useState('')
  const [grantDays, setGrantDays] = useState('')
  const [grantBusy, setGrantBusy] = useState(false)
  const [grantMessage, setGrantMessage] = useState<string | null>(null)
  const [grantError, setGrantError] = useState<string | null>(null)

  const [extendTarget, setExtendTarget] = useState<AdminSubscription | null>(null)
  const [extendDays, setExtendDays] = useState('')
  const [revokeTarget, setRevokeTarget] = useState<AdminSubscription | null>(null)
  const [actionBusy, setActionBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const subscriptions = useAsyncData(
    `admin-subs-${page}-${userId}-${statusParam}-${plan}-${vip}-${active}`,
    () =>
      adminApi.getSubscriptions({
        page,
        page_size: pageSize,
        user: Number.isFinite(userId) ? userId : undefined,
        status: statusParam ?? undefined,
        plan,
        vip,
        active,
      }),
  )

  const regularUsers = useAsyncData('admin-grant-users', () =>
    adminApi.getUsers({ page_size: 100, is_staff: false, is_superuser: false, is_active: true }),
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

  async function grantVip() {
    if (grantBusy) return
    const user = Number(grantUser)
    if (!Number.isInteger(user) || user <= 0) {
      setGrantError('Foydalanuvchini tanlang.')
      return
    }
    setGrantBusy(true)
    setGrantError(null)
    setGrantMessage(null)
    try {
      const days = parseDuration(grantDays)
      await adminApi.createSubscription({ user, duration_days: days })
      setGrantMessage('VIP berildi.')
      setGrantUser('')
      setGrantDays('')
      subscriptions.reload()
    } catch (caught) {
      setGrantError(toUserMessage(caught))
    } finally {
      setGrantBusy(false)
    }
  }

  async function doExtend() {
    if (!extendTarget || actionBusy) return
    setActionBusy(true)
    setActionError(null)
    try {
      const days = parseDuration(extendDays)
      await adminApi.extendSubscription(extendTarget.id, { duration_days: days })
      setExtendTarget(null)
      setExtendDays('')
      subscriptions.reload()
    } catch (caught) {
      setActionError(toUserMessage(caught))
    } finally {
      setActionBusy(false)
    }
  }

  async function doRevoke() {
    if (!revokeTarget || actionBusy) return
    setActionBusy(true)
    setActionError(null)
    try {
      await adminApi.revokeSubscription(revokeTarget.id)
      setRevokeTarget(null)
      subscriptions.reload()
    } catch (caught) {
      setActionError(toUserMessage(caught))
    } finally {
      setActionBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Boshqaruv"
        title="Obunalar"
        subtitle="Free va VIP tariflar, holati va amal qilish muddati. VIP berish, uzaytirish yoki bekor qilish mumkin."
      />

      <div className="card card-pad" style={{ marginBottom: '1.25rem' }}>
        <h2 className="section-title">VIP berish</h2>
        <p className="muted small">Foydalanuvchiga VIP obuna yaratadi. Agar faol VIP mavjud bo‘lsa, amal bajarilmaydi. Free obunalarni uzaytirish yoki bekor qilish mumkin emas.</p>
        <div className="toolbar" style={{ marginTop: '0.85rem' }}>
          <div className="field" style={{ flex: 1, minWidth: 220 }}>
            <label className="field-label" htmlFor="grant-user">Foydalanuvchi</label>
            <select id="grant-user" className="input" value={grantUser} onChange={(event) => setGrantUser(event.target.value)}>
              <option value="">Foydalanuvchini tanlang</option>
              {(regularUsers.data?.results ?? []).map((user) => (
                <option key={user.id} value={user.id}>{user.username || user.login} ({user.login})</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="grant-days">Muddat (kun, ixtiyoriy)</label>
            <input id="grant-days" className="input" type="number" min={1} max={3650} value={grantDays} onChange={(event) => setGrantDays(event.target.value)} placeholder="Standart muddat" />
          </div>
          <button type="button" className="btn btn-primary" onClick={() => void grantVip()} disabled={grantBusy || !grantUser}>
            {grantBusy ? <span className="spinner on-btn" aria-hidden="true" /> : null}
            VIP berish
          </button>
        </div>
        {grantError ? <div className="alert alert-error" role="alert" style={{ marginTop: '0.75rem' }}>{grantError}</div> : null}
        {grantMessage ? <div className="alert alert-success" role="status" style={{ marginTop: '0.75rem' }}>{grantMessage}</div> : null}
      </div>

      <div className="toolbar">
        <select className="input" style={{ maxWidth: 220 }} value={statusParam ?? ''} onChange={(event) => updateParams({ status: event.target.value || undefined })} aria-label="Holat bo‘yicha filtrlash">
          <option value="">Holat: barchasi</option>
          {STATUSES.map((s) => <option key={s} value={s}>{subscriptionStatusLabel(s)}</option>)}
        </select>
        <select className="input" style={{ maxWidth: 220 }} value={plan ?? ''} onChange={(event) => updateParams({ plan: event.target.value || undefined })} aria-label="Tarif bo‘yicha filtrlash">
          <option value="">Tarif: barchasi</option>
          <option value="Free">Free</option>
          <option value="VIP">VIP</option>
        </select>
        <select className="input" style={{ maxWidth: 220 }} value={vip === undefined ? '' : String(vip)} onChange={(event) => updateParams({ vip: event.target.value || undefined })} aria-label="VIP bo‘yicha filtrlash">
          <option value="">VIP: barchasi</option>
          <option value="true">VIP</option>
          <option value="false">VIP emas</option>
        </select>
        <select className="input" style={{ maxWidth: 220 }} value={active === undefined ? '' : String(active)} onChange={(event) => updateParams({ active: event.target.value || undefined })} aria-label="Joriylik bo‘yicha filtrlash">
          <option value="">Joriy: barchasi</option>
          <option value="true">Joriy</option>
          <option value="false">Joriy emas</option>
        </select>
      </div>

      {actionError ? <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>{actionError}</div> : null}

      {subscriptions.status === 'loading' ? <PageLoader label="Obunalar yuklanmoqda…" /> : null}
      {subscriptions.status === 'error' ? <ErrorState title="Obunalarni yuklab bo‘lmadi" message={toUserMessage(subscriptions.error)} onRetry={subscriptions.reload} /> : null}

      {subscriptions.status === 'success' && subscriptions.data ? (
        subscriptions.data.results.length === 0 ? (
          <EmptyState icon="sparkles" title="Obunalar yo‘q" message="Tanlangan filtrlarga mos obuna topilmadi." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>ID</th><th>Foydalanuvchi</th><th>Tarif</th><th>Holat</th><th>Joriy</th><th>Boshlangan</th><th>Tugaydi</th><th>Amallar</th></tr></thead>
                <tbody>
                  {subscriptions.data.results.map((sub) => {
                    const isVip = sub.plan.name === 'VIP'
                    const canExtend = isVip && sub.status === 'ACTIVE' && sub.is_current
                    const canRevoke = isVip && sub.status === 'ACTIVE'
                    return (
                      <tr key={sub.id}>
                        <td>{sub.id}</td>
                        <td>{sub.user.username || sub.user.login}<div className="list-sub">{sub.user.login}</div></td>
                        <td>{sub.plan.name}</td>
                        <td><span className={sub.status === 'ACTIVE' ? 'badge badge-success' : 'badge badge-muted'}>{subscriptionStatusLabel(sub.status)}</span></td>
                        <td>{sub.is_current ? <span className="badge badge-success">Joriy</span> : <span className="badge badge-muted">Yo‘q</span>}</td>
                        <td>{formatDateTime(sub.started_at)}</td>
                        <td>{sub.expires_at ? formatDateTime(sub.expires_at) : 'Muddatsiz'}</td>
                        <td>
                          {isVip ? (
                            <div className="btn-row">
                              <button type="button" className="btn btn-secondary btn-sm" disabled={!canExtend || actionBusy} onClick={() => { setExtendTarget(sub); setExtendDays(''); }}>Uzaytirish</button>
                              <button type="button" className="btn btn-danger btn-sm" disabled={!canRevoke || actionBusy} onClick={() => setRevokeTarget(sub)}>Bekor qilish</button>
                            </div>
                          ) : <span className="muted small">Free</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={page} total={subscriptions.data.count} pageSize={pageSize} onPage={onPage} />
          </>
        )
      ) : null}

      <ConfirmDialog
        open={extendTarget !== null}
        title="VIP muddatini uzaytirish"
        confirmLabel="Uzaytirish"
        busy={actionBusy}
        onCancel={() => setExtendTarget(null)}
        onConfirm={() => void doExtend()}
      >
        <p><strong>{extendTarget?.user.login}</strong> uchun VIP muddati uzaytirilsinmi? Kun kiritilmasa, tarifning standart muddati qo‘llanadi.</p>
        <div className="field" style={{ marginTop: '0.65rem' }}>
          <label className="field-label" htmlFor="extend-days">Muddat (kun)</label>
          <input id="extend-days" className="input" type="number" min={1} max={3650} value={extendDays} onChange={(event) => setExtendDays(event.target.value)} placeholder="Standart" />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={revokeTarget !== null}
        title="VIPni bekor qilish"
        confirmLabel="Bekor qilish"
        busy={actionBusy}
        onCancel={() => setRevokeTarget(null)}
        onConfirm={() => void doRevoke()}
      >
        <p><strong>{revokeTarget?.user.login}</strong> uchun faol VIP bekor qilinsinmi? Tarix saqlanadi, holat “Bekor qilingan” bo‘ladi va keyin uzaytirib bo‘lmaydi.</p>
      </ConfirmDialog>
    </div>
  )
}
