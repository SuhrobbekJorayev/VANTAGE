import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { adminApi } from '../../api/adminApi'
import type { AdminSubscription } from '../../api/adminTypes'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState, ErrorState, PageLoader } from '../../components/States'
import { useAsyncData } from '../../hooks/useAsyncData'
import { usePageTitle } from '../../hooks/usePageTitle'
import { toUserMessage } from '../../lib/errors'
import { attemptStatusLabel, formatDateTime, subscriptionStatusLabel } from '../../lib/format'

export function AdminUserDetailPage() {
  const { id } = useParams()
  const userId = Number(id)
  const valid = Number.isInteger(userId) && userId > 0

  usePageTitle('Boshqaruv · Foydalanuvchi')

  const [busy, setBusy] = useState(false)
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const user = useAsyncData(`admin-user-${userId}`, () => adminApi.getUser(userId), valid)
  const subscriptions = useAsyncData(
    `admin-user-subs-${userId}`,
    () => adminApi.getUserSubscriptions(userId, { page_size: 100 }),
    valid,
  )
  const attempts = useAsyncData(
    `admin-user-attempts-${userId}`,
    () => adminApi.getUserAttempts(userId, { page_size: 100 }),
    valid,
  )

  async function setActive(active: boolean) {
    if (busy) return
    setBusy(true)
    setActionError(null)
    try {
      await adminApi[active ? 'activateUser' : 'deactivateUser'](userId)
      setConfirmDeactivate(false)
      user.reload()
    } catch (caught) {
      setActionError(toUserMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  if (!valid) {
    return <ErrorState title="Foydalanuvchi topilmadi" message="Manzildagi foydalanuvchi raqami noto‘g‘ri." />
  }

  return (
    <div>
      <Link className="back-link" to="/admin/users">
        <Icon name="arrowLeft" size={16} />
        Foydalanuvchilar
      </Link>

      {user.status === 'loading' ? <PageLoader label="Foydalanuvchi yuklanmoqda…" /> : null}
      {user.status === 'error' ? <ErrorState title="Foydalanuvchini yuklab bo‘lmadi" message={toUserMessage(user.error)} onRetry={user.reload} /> : null}

      {user.status === 'success' && user.data ? (
        <>
          <PageHeader
            eyebrow={`Foydalanuvchi #${user.data.id}`}
            title={user.data.username || user.data.login}
            subtitle={user.data.login}
          />

          {actionError ? <div className="alert alert-error" role="alert">{actionError}</div> : null}

          <div className="admin-section-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="card card-pad">
              <h3 className="section-title">Hisob ma’lumotlari</h3>
              <dl className="plan-meta" style={{ marginTop: '0.65rem' }}>
                <div><dt>ID</dt><dd>{user.data.id}</dd></div>
                <div><dt>Login</dt><dd>{user.data.login}</dd></div>
                <div><dt>Foydalanuvchi nomi</dt><dd>{user.data.username}</dd></div>
                <div><dt>Telegram</dt><dd>{user.data.telegram_id ?? '—'}</dd></div>
                <div><dt>Faol</dt><dd>{user.data.is_active ? 'Ha' : 'Yo‘q'}</dd></div>
                <div><dt>Xodim</dt><dd>{user.data.is_staff ? 'Ha' : 'Yo‘q'}</dd></div>
                <div><dt>Bosh administrator</dt><dd>{user.data.is_superuser ? 'Ha' : 'Yo‘q'}</dd></div>
                <div><dt>Qo‘shilgan</dt><dd>{formatDateTime(user.data.date_joined)}</dd></div>
                <div><dt>Oxirgi kirish</dt><dd>{formatDateTime(user.data.last_login)}</dd></div>
              </dl>
            </div>

            <div className="card card-pad">
              <h3 className="section-title">Amallar</h3>
              <p className="muted small">Bu yerda faqat oddiy, administrator bo‘lmagan foydalanuvchilarni faollashtirish yoki faolsizlantirish mumkin. Administratorlar “Administratorlar” bo‘limida boshqariladi.</p>
              <div className="btn-row" style={{ marginTop: '0.85rem' }}>
                {!user.data.is_staff && !user.data.is_superuser ? (
                  user.data.is_active ? (
                    <button type="button" className="btn btn-danger" onClick={() => setConfirmDeactivate(true)} disabled={busy}>Faolsizlantirish</button>
                  ) : (
                    <button type="button" className="btn btn-secondary" onClick={() => void setActive(true)} disabled={busy}>Faollashtirish</button>
                  )
                ) : (
                  <span className="badge badge-muted">Administrator boshqa bo‘limda boshqariladi</span>
                )}
                {user.data.is_superuser ? <Link className="btn btn-ghost" to="/admin/admins">Administratorlarni ochish</Link> : null}
              </div>
            </div>
          </div>
        </>
      ) : null}

      <section className="section-head"><h2 className="section-title">Obunalar</h2></section>
      {subscriptions.status === 'loading' ? <PageLoader /> : null}
      {subscriptions.status === 'error' ? <ErrorState message={toUserMessage(subscriptions.error)} onRetry={subscriptions.reload} /> : null}
      {subscriptions.status === 'success' && subscriptions.data ? (
        subscriptions.data.results.length === 0 ? (
          <EmptyState icon="info" title="Obunalar yo‘q" message="Bu foydalanuvchida obuna yozuvlari mavjud emas." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>ID</th><th>Tarif</th><th>Holat</th><th>Joriy</th><th>Boshlangan</th><th>Tugaydi</th></tr></thead>
              <tbody>
                {subscriptions.data.results.map((sub: AdminSubscription) => (
                  <tr key={sub.id}>
                    <td>{sub.id}</td>
                    <td>{sub.plan.name}</td>
                    <td>{subscriptionStatusLabel(sub.status)}</td>
                    <td>{sub.is_current ? <span className="badge badge-success">Joriy</span> : <span className="badge badge-muted">Yo‘q</span>}</td>
                    <td>{formatDateTime(sub.started_at)}</td>
                    <td>{formatDateTime(sub.expires_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}

      <section className="section-head"><h2 className="section-title">Urinishlar</h2></section>
      {attempts.status === 'loading' ? <PageLoader /> : null}
      {attempts.status === 'error' ? <ErrorState message={toUserMessage(attempts.error)} onRetry={attempts.reload} /> : null}
      {attempts.status === 'success' && attempts.data ? (
        attempts.data.results.length === 0 ? (
          <EmptyState icon="history" title="Urinishlar yo‘q" message="Bu foydalanuvchida urinishlar mavjud emas." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>ID</th><th>Test</th><th>Holat</th><th>Natija</th><th>Boshlangan</th><th>Yakunlangan</th></tr></thead>
              <tbody>
                {attempts.data.results.map((attempt) => (
                  <tr key={attempt.id}>
                    <td>{attempt.id}</td>
                    <td>{attempt.test.title}</td>
                    <td>{attemptStatusLabel(attempt.status)}</td>
                    <td>{attempt.correct_answers}/{attempt.total_questions}</td>
                    <td>{formatDateTime(attempt.started_at)}</td>
                    <td>{formatDateTime(attempt.completed_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}

      <ConfirmDialog
        open={confirmDeactivate}
        title="Foydalanuvchini faolsizlantirish"
        confirmLabel="Faolsizlantirish"
        busy={busy}
        onCancel={() => setConfirmDeactivate(false)}
        onConfirm={() => void setActive(false)}
      >
        <p>Bu oddiy foydalanuvchi faolsizlantirilsinmi? Qayta faollashtirilgunga qadar tizimga kira olmaydi.</p>
      </ConfirmDialog>
    </div>
  )
}
