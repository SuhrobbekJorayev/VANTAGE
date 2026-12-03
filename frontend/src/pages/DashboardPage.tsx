import { Link } from 'react-router-dom'

import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Icon, type IconName } from '../components/Icon'
import { SkeletonList } from '../components/States'
import { useAsyncData } from '../hooks/useAsyncData'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  attemptStatusLabel,
  daysLeft,
  formatDate,
  formatDateTime,
  formatPercent,
  subscriptionStatusLabel,
} from '../lib/format'
import { toUserMessage } from '../lib/errors'
import {
  catalogPath,
  modeDescription,
  modeTitle,
  pathForMode,
  type CatalogMode,
} from '../lib/modes'
import { useSubscription } from '../subscription/SubscriptionContext'

interface AudienceCardProps {
  mode: CatalogMode
  icon: IconName
}

function AudienceCard({ mode, icon }: AudienceCardProps) {
  return (
    <Link
      className="card card-hover audience-card"
      to={catalogPath(mode)}
      aria-label={modeTitle(mode)}
    >
      <span className="audience-icon">
        <Icon name={icon} size={22} />
      </span>
      <div className="audience-body">
        <h3 className="audience-title">{modeTitle(mode)}</h3>
        <p className="audience-desc">{modeDescription(mode)}</p>
      </div>
      <span className="audience-cta">
        Fanlarni ko‘rish
        <Icon name="arrowRight" size={16} />
      </span>
    </Link>
  )
}

export function DashboardPage() {
  usePageTitle('Bosh sahifa')

  const { user } = useAuth()
  const { subscription, accessLevel, loading: planLoading, error: planError, reload } =
    useSubscription()
  const attempts = useAsyncData('my-attempts', () => api.getMyAttempts())

  const displayName = user?.username?.trim() || user?.login || 'foydalanuvchi'
  const isVip: boolean = accessLevel === 'VIP'
  const remainingDays = daysLeft(subscription?.expires_at ?? null)

  const allAttempts = attempts.data ?? []
  const inProgress = allAttempts.filter((attempt) => attempt.status === 'IN_PROGRESS')
  const completed = allAttempts.filter((attempt) => attempt.status === 'COMPLETED')
  const averageScore = completed.length
    ? Math.round(
        (completed.reduce((sum, attempt) => {
          return sum + (attempt.total_questions ? attempt.correct_answers / attempt.total_questions : 0)
        }, 0) /
          completed.length) *
          100,
      )
    : null

  return (
    <div className="container">
      <section className="hero fade-up" aria-labelledby="dashboard-greeting">
        <div className="hero-grid">
          <div>
            <p className="eyebrow">
              <Icon name="sparkles" size={15} />
              Bosh sahifa
            </p>
            <h1 id="dashboard-greeting" className="hero-greeting">
              Salom, {displayName} <span aria-hidden="true">👋</span>!
            </h1>
            <p className="hero-lead">
              Xush kelibsiz! Bugun bilimingizni sinab ko‘ring — fan tanlang va
              testni boshlang. Natija va izohlar test yakunlangandan so‘ng
              ko‘rinadi.
            </p>

            <div className="badge-stack" style={{ marginTop: '1.2rem' }}>
              <span className={isVip ? 'badge badge-vip' : 'badge badge-free'}>
                {isVip ? 'VIP tarif' : 'Free tarif'}
              </span>
              {isVip ? (
                <span className="badge badge-success">
                  Barcha testlar ochiq
                </span>
              ) : (
                <span className="badge badge-demo">Demo testlar mavjud</span>
              )}
            </div>
          </div>

          <div className="plan-panel" aria-label="Tarif ma’lumotlari">
            <div className="plan-head">
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>
                  Sizning tarifingiz
                </p>
                <p className="plan-name">
                  {planLoading ? 'Yuklanmoqda…' : subscription?.plan.name ?? 'Free'}
                </p>
              </div>
              <span className={isVip ? 'badge badge-vip' : 'badge badge-free'}>
                {accessLevel}
              </span>
            </div>

            {planError ? (
              <div className="alert alert-error" role="alert">
                <Icon name="alert" size={17} className="alert-icon" />
                <span style={{ flex: 1 }}>{toUserMessage(planError)}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={reload}
                >
                  Qayta urinish
                </button>
              </div>
            ) : (
              <dl className="plan-meta">
                <div>
                  <dt>Holat</dt>
                  <dd>
                    {subscription
                      ? subscriptionStatusLabel(subscription.status)
                      : 'Faol'}
                  </dd>
                </div>
                <div>
                  <dt>Tugash sanasi</dt>
                  <dd>
                    {subscription?.expires_at
                      ? formatDate(subscription.expires_at)
                      : 'Muddatsiz'}
                  </dd>
                </div>
                <div>
                  <dt>Qolgan vaqt</dt>
                  <dd>
                    {isVip && remainingDays !== null
                      ? `${remainingDays} kun`
                      : 'Cheklanmagan'}
                  </dd>
                </div>
              </dl>
            )}

            <Link className="btn btn-secondary btn-sm" to="/subscription">
              Tarif haqida batafsil
              <Icon name="arrowRight" size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="catalog-heading">
        <div className="section-head">
          <div>
            <h2 id="catalog-heading" className="section-title">
              Testlarni tanlang
            </h2>
            <p className="muted small">
              {isVip
                ? 'VIP tarifida o‘quvchi va o‘qituvchi testlari to‘liq ochiq.'
                : 'Free tarifida demo testlar bepul taqdim etiladi.'}
            </p>
          </div>
        </div>

        <div className={`audience-grid${isVip ? '' : ' single'}`}>
          {isVip ? (
            <>
              <AudienceCard mode="student" icon="book" />
              <AudienceCard mode="teacher" icon="user" />
            </>
          ) : (
            <AudienceCard mode="demo" icon="sparkles" />
          )}
        </div>

        {!isVip ? (
          <div className="notice" style={{ marginTop: '1rem' }}>
            <Icon name="info" size={18} />
            <span>
              VIP tarifida barcha o‘quvchi va o‘qituvchi testlari, shuningdek
              to‘liq izohlar ochiladi.{' '}
              <Link to="/subscription">Batafsil</Link>
            </span>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="stats-heading">
        <div className="section-head">
          <h2 id="stats-heading" className="section-title">
            Sizning natijalaringiz
          </h2>
        </div>

        <div className="stat-grid">
          <div className="card stat-card">
            <p className="stat-value">{allAttempts.length}</p>
            <p className="stat-label">Jami urinishlar</p>
          </div>
          <div className="card stat-card">
            <p className="stat-value">{completed.length}</p>
            <p className="stat-label">Yakunlangan</p>
          </div>
          <div className="card stat-card">
            <p className="stat-value">
              {averageScore === null ? '—' : `${averageScore}%`}
            </p>
            <p className="stat-label">O‘rtacha natija</p>
          </div>
          <div className="card stat-card">
            <p className="stat-value">{inProgress.length}</p>
            <p className="stat-label">Davom etmoqda</p>
          </div>
        </div>

        {attempts.status === 'loading' ? (
          <div style={{ marginTop: '1rem' }}>
            <SkeletonList rows={2} />
          </div>
        ) : null}

        {attempts.status === 'error' ? (
          <div className="alert alert-error" role="alert" style={{ marginTop: '1rem' }}>
            <Icon name="alert" size={18} className="alert-icon" />
            <span style={{ flex: 1 }}>{toUserMessage(attempts.error)}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={attempts.reload}>
              Qayta urinish
            </button>
          </div>
        ) : null}
      </section>

      {inProgress.length > 0 ? (
        <section aria-labelledby="continue-heading">
          <div className="section-head">
            <h2 id="continue-heading" className="section-title">
              Davom ettirish
            </h2>
            <Link className="btn btn-ghost btn-sm" to="/history">
              Barcha urinishlar
              <Icon name="arrowRight" size={15} />
            </Link>
          </div>

          <div className="list">
            {inProgress.slice(0, 3).map((attempt) => (
              <div className="card list-row" key={attempt.id}>
                <div className="list-main">
                  <p className="list-title">
                    {attempt.test.title}
                    <span className="badge badge-warning">
                      {attemptStatusLabel(attempt.status)}
                    </span>
                  </p>
                  <p className="list-sub">
                    Boshlandi: {formatDateTime(attempt.started_at)}
                  </p>
                </div>
                <div className="list-side">
                  <Link className="btn btn-primary btn-sm" to={`/attempts/${attempt.id}`}>
                    Davom etish
                    <Icon name="arrowRight" size={15} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {completed.length > 0 ? (
        <section aria-labelledby="recent-heading">
          <div className="section-head">
            <h2 id="recent-heading" className="section-title">
              So‘nggi natijalar
            </h2>
            <Link className="btn btn-ghost btn-sm" to="/history">
              Tarixni ko‘rish
              <Icon name="arrowRight" size={15} />
            </Link>
          </div>

          <div className="list">
            {completed.slice(0, 3).map((attempt) => (
              <div className="card list-row" key={attempt.id}>
                <div className="list-main">
                  <p className="list-title">{attempt.test.title}</p>
                  <p className="list-sub">
                    Yakunlandi: {formatDateTime(attempt.completed_at)}
                  </p>
                </div>
                <div className="list-side">
                  <span className="score-chip">
                    {formatPercent(attempt.correct_answers, attempt.total_questions)}
                  </span>
                  <Link className="btn btn-ghost btn-sm" to={`/results/${attempt.id}`}>
                    Natija
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {attempts.status === 'success' && allAttempts.length === 0 ? (
        <section aria-labelledby="start-heading">
          <div className="section-head">
            <h2 id="start-heading" className="section-title">
              Birinchi qadam
            </h2>
          </div>
          <div className="card card-pad">
            <div className="btn-row" style={{ justifyContent: 'space-between' }}>
              <div>
                <p className="list-title">Hali urinishlaringiz yo‘q</p>
                <p className="muted small">
                  Fan tanlang va birinchi testingizni boshlang.
                </p>
              </div>
              <Link
                className="btn btn-primary"
                to={`/catalog/${pathForMode(isVip ? 'student' : 'demo')}`}
              >
                <Icon name="play" size={16} />
                Testni tanlash
              </Link>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  )
}
