import { Link } from 'react-router-dom'

import { adminApi } from '../../api/adminApi'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState, ErrorState, PageLoader } from '../../components/States'
import { useAsyncData } from '../../hooks/useAsyncData'
import { usePageTitle } from '../../hooks/usePageTitle'
import { toUserMessage } from '../../lib/errors'


const CARDS: Array<{ key: keyof Awaited<ReturnType<typeof adminApi.getOverview>>; label: string; icon: 'user' | 'shield' | 'book' | 'check' | 'history' | 'sparkles' }> = [
  { key: 'total_users', label: 'Foydalanuvchilar', icon: 'user' },
  { key: 'total_regular_users', label: 'Oddiy foydalanuvchilar', icon: 'user' },
  { key: 'total_administrators', label: 'Administratorlar', icon: 'shield' },
  { key: 'active_vip_subscriptions', label: 'Faol VIP', icon: 'sparkles' },
  { key: 'total_subjects', label: 'Fanlar', icon: 'book' },
  { key: 'total_tests', label: 'Testlar', icon: 'check' },
  { key: 'total_attempts', label: 'Urinishlar', icon: 'history' },
]

export function AdminOverviewPage() {
  usePageTitle('Boshqaruv · Umumiy ko‘rinish')

  const overview = useAsyncData('admin-overview', () => adminApi.getOverview())

  return (
    <div>
      <PageHeader
        eyebrow="Boshqaruv"
        title="Umumiy ko‘rinish"
        subtitle="Platforma statistikasi va boshqaruv bo‘limlari."
      />

      {overview.status === 'loading' ? <PageLoader label="Umumiy ma’lumot yuklanmoqda…" /> : null}

      {overview.status === 'error' ? (
        <ErrorState
          title="Umumiy ma’lumotni yuklab bo‘lmadi"
          message={toUserMessage(overview.error)}
          onRetry={overview.reload}
        />
      ) : null}

      {overview.status === 'success' && overview.data ? (
        <>
          <div className="stat-grid" style={{ marginBottom: '1.5rem' }}>
            {CARDS.map((card) => (
              <div className="card stat-card" key={card.key}>
                <p className="stat-value">{overview.data?.[card.key]}</p>
                <p className="stat-label">{card.label}</p>
              </div>
            ))}
          </div>

          <div className="admin-section-grid">
            <Link className="card card-hover card-pad" to="/admin/users">
              <h3 className="section-title">Foydalanuvchilar</h3>
              <p className="muted small">Qidirish, filtrlash, batafsil ko‘rish, oddiy foydalanuvchilarni faollashtirish yoki faolsizlantirish.</p>
            </Link>
            <Link className="card card-hover card-pad" to="/admin/subscriptions">
              <h3 className="section-title">Obunalar</h3>
              <p className="muted small">Free va VIP tariflar, holati va muddati. VIP berish, uzaytirish yoki bekor qilish.</p>
            </Link>
            <Link className="card card-hover card-pad" to="/admin/subjects">
              <h3 className="section-title">Fanlar</h3>
              <p className="muted small">Fanlarni yaratish, tahrirlash, faollashtirish yoki o‘chirish.</p>
            </Link>
            <Link className="card card-hover card-pad" to="/admin/tests">
              <h3 className="section-title">Testlar</h3>
              <p className="muted small">Test ma’lumotlari, auditoriya, demo va faollik holati. Savollar alohida boshqariladi.</p>
            </Link>
            <Link className="card card-hover card-pad" to="/admin/questions">
              <h3 className="section-title">Savollar</h3>
              <p className="muted small">Savollar va javob variantlarini boshqaring. Har bir savolda bitta to‘g‘ri javob.</p>
            </Link>
          </div>
        </>
      ) : null}

      {overview.status === 'success' && !overview.data ? (
        <EmptyState icon="info" title="Ma’lumot yo‘q" message="Hozircha umumiy ma’lumot mavjud emas." />
      ) : null}

    </div>
  )
}
