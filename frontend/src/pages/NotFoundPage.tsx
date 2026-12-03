import { Link } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../theme/ThemeToggle'
import { usePageTitle } from '../hooks/usePageTitle'

export function NotFoundPage() {
  usePageTitle('Sahifa topilmadi')

  return (
    <div className="full-page-loader">
      <div className="auth-theme-toggle"><ThemeToggle /></div>
      <div className="card card-pad" style={{ maxWidth: 460, width: '100%' }}>
        <div className="state">
          <Logo to="/" />
          <span className="state-icon" style={{ marginTop: '0.75rem' }}>
            <Icon name="alert" size={24} />
          </span>
          <p className="state-title">Sahifa topilmadi</p>
          <p className="state-text">
            Siz izlagan sahifa mavjud emas yoki ko‘chirilgan bo‘lishi mumkin.
          </p>
          <div className="state-actions">
            <Link className="btn btn-primary" to="/">
              <Icon name="home" size={17} />
              Bosh sahifaga qaytish
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
