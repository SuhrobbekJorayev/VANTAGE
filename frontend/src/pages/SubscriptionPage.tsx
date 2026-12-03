import { Link } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { EmptyState, ErrorState, PageLoader } from '../components/States'
import { usePageTitle } from '../hooks/usePageTitle'
import { toUserMessage } from '../lib/errors'
import {
  daysLeft,
  formatDate,
  subscriptionStatusLabel,
} from '../lib/format'
import { useSubscription } from '../subscription/SubscriptionContext'

const FREE_FEATURES = [
  { text: 'Demo testlar', included: true },
  { text: 'Cheksiz urinishlar', included: true },
  { text: 'Natijalar tarixi', included: true },
  { text: 'Barcha o‘quvchi testlari', included: false },
  { text: 'Barcha o‘qituvchi testlari', included: false },
]

const VIP_FEATURES = [
  { text: 'Barcha o‘quvchi testlari', included: true },
  { text: 'Barcha o‘qituvchi testlari', included: true },
  { text: 'Demo testlar', included: true },
  { text: 'To‘liq izohlar va tahlil', included: true },
  { text: 'Natijalar tarixi', included: true },
]

export function SubscriptionPage() {
  usePageTitle('Tarif')

  const { subscription, accessLevel, loading, error, reload } = useSubscription()
  const isVip = accessLevel === 'VIP'
  const remainingDays = daysLeft(subscription?.expires_at ?? null)

  return (
    <div className="container">
      <PageHeader
        eyebrow="Tarif"
        title="Sizning tarifingiz"
        subtitle="Joriy tarif, uning amal qilish muddati va Free hamda VIP imkoniyatlari bilan tanishing."
        actions={
          <Link className="btn btn-ghost btn-sm" to="/">
            <Icon name="home" size={15} />
            Bosh sahifa
          </Link>
        }
      />

      {loading ? <PageLoader label="Tarif yuklanmoqda…" /> : null}

      {!loading && error ? (
        <ErrorState
          title="Tarifni yuklab bo‘lmadi"
          message={toUserMessage(error)}
          onRetry={reload}
        />
      ) : null}

      {!loading && !error ? (
        <>
          {subscription ? (
            <section className="hero fade-up" aria-labelledby="plan-heading">
              <div className="hero-grid">
                <div>
                  <p className="eyebrow">
                    <Icon name="sparkles" size={15} />
                    Joriy tarif
                  </p>
                  <h1 id="plan-heading" className="hero-greeting">
                    {subscription.plan.name}
                  </h1>
                  <p className="hero-lead">
                    {isVip
                      ? 'Sizda VIP tarif faol. Barcha o‘quvchi va o‘qituvchi testlari, izohlar va natijalar to‘liq ochiq.'
                      : 'Sizda Free tarif faol. Demo testlar bepul taqdim etiladi. VIP tarifida barcha testlar va to‘liq izohlar ochiladi.'}
                  </p>

                  <div className="badge-stack" style={{ marginTop: '1.2rem' }}>
                    <span className={isVip ? 'badge badge-vip' : 'badge badge-free'}>
                      {isVip ? 'VIP' : 'Free'}
                    </span>
                    <span className="badge badge-success">
                      {subscriptionStatusLabel(subscription.status)}
                    </span>
                    {isVip && remainingDays !== null ? (
                      <span className="badge badge-warning">
                        {remainingDays} kun qoldi
                      </span>
                    ) : (
                      <span className="badge badge-muted">Muddatsiz</span>
                    )}
                  </div>
                </div>

                <div className="plan-panel">
                  <div className="plan-head">
                    <p className="list-title">Tarif ma’lumotlari</p>
                    <span className="badge badge-outline">#{subscription.id}</span>
                  </div>

                  <dl className="plan-meta">
                    <div>
                      <dt>Tarif</dt>
                      <dd>{subscription.plan.name}</dd>
                    </div>
                    <div>
                      <dt>Holat</dt>
                      <dd>{subscriptionStatusLabel(subscription.status)}</dd>
                    </div>
                    <div>
                      <dt>Boshlangan</dt>
                      <dd>{formatDate(subscription.started_at)}</dd>
                    </div>
                    <div>
                      <dt>Tugaydi</dt>
                      <dd>
                        {subscription.expires_at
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

                  <Link className="btn btn-secondary btn-sm" to="/">
                    Testlarni ko‘rish
                    <Icon name="arrowRight" size={15} />
                  </Link>
                </div>
              </div>
            </section>
          ) : (
            <EmptyState
              icon="alert"
              title="Faol tarif topilmadi"
              message="Hisobingizga tarif biriktirilmagan. Iltimos, administrator bilan bog‘laning."
            />
          )}

          <section aria-labelledby="compare-heading" style={{ marginTop: '2rem' }}>
            <div className="section-head" style={{ marginTop: 0 }}>
              <div>
                <h2 id="compare-heading" className="section-title">
                  Tariflarni taqqoslash
                </h2>
                <p className="muted small">
                  Free — boshlash uchun, VIP — to‘liq imkoniyatlar uchun.
                </p>
              </div>
            </div>

            <div className="plan-compare">
              <article
                className={`card plan-option${!isVip ? ' current' : ''}`}
                aria-labelledby="free-plan-heading"
              >
                <div className="plan-option-head">
                  <h3 id="free-plan-heading" className="plan-option-name">
                    Free
                  </h3>
                  <span className="badge badge-free">Bepul</span>
                </div>

                <ul className="plan-features">
                  {FREE_FEATURES.map((feature) => (
                    <li className="plan-feature" key={feature.text}>
                      <Icon
                        name={feature.included ? 'check' : 'x'}
                        size={16}
                        className={feature.included ? 'tick' : 'dash'}
                      />
                      <span style={feature.included ? undefined : { color: 'var(--muted)' }}>
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>

                {!isVip ? (
                  <span className="badge badge-blue" style={{ alignSelf: 'flex-start' }}>
                    Joriy tarif
                  </span>
                ) : null}
              </article>

              <article
                className={`card plan-option${isVip ? ' current' : ''}`}
                aria-labelledby="vip-plan-heading"
              >
                <div className="plan-option-head">
                  <h3 id="vip-plan-heading" className="plan-option-name">
                    VIP
                  </h3>
                  <span className="badge badge-vip">To‘liq</span>
                </div>

                <ul className="plan-features">
                  {VIP_FEATURES.map((feature) => (
                    <li className="plan-feature" key={feature.text}>
                      <Icon name="check" size={16} className="tick" />
                      <span>{feature.text}</span>
                    </li>
                  ))}
                </ul>

                {isVip ? (
                  <span className="badge badge-blue" style={{ alignSelf: 'flex-start' }}>
                    Joriy tarif
                  </span>
                ) : null}
              </article>
            </div>
          </section>

          <div className="alert alert-info" style={{ marginTop: '1.5rem' }}>
            <Icon name="info" size={18} className="alert-icon" />
            <span>
              Tarifni o‘zgartirish uchun administrator bilan bog‘laning. Ushbu
              versiyada onlayn to‘lov tizimi mavjud emas. VIP muddati tugasa,
              hisob avtomatik ravishda Free tarifiga o‘tadi.
            </span>
          </div>
        </>
      ) : null}
    </div>
  )
}
