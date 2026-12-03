import { useRef, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

import { useAuth } from '../auth/AuthContext'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../theme/ThemeToggle'
import { FullPageLoader } from '../components/States'
import { usePageTitle } from '../hooks/usePageTitle'
import { toUserMessage } from '../lib/errors'

interface LocationState {
  from?: {
    pathname?: string
    search?: string
  }
}

export function LoginPage() {
  usePageTitle('Kirish')

  const { status, login, sessionExpired } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const passwordRef = useRef<HTMLInputElement>(null)

  const [loginValue, setLoginValue] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)

  if (status === 'loading') {
    return <FullPageLoader label="Hisobingiz tekshirilmoqda…" />
  }

  if (status === 'authenticated') {
    const state = location.state as LocationState | null
    const target = state?.from?.pathname
      ? `${state.from.pathname}${state.from.search ?? ''}`
      : '/'
    return <Navigate to={target} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (submitting) {
      return
    }

    setError(null)
    setFieldError(null)

    if (!loginValue.trim() || !password) {
      setFieldError('Login va parolni to‘liq kiriting.')
      if (!password) {
        passwordRef.current?.focus()
      }
      return
    }

    setSubmitting(true)
    try {
      await login(loginValue, password)
      const state = location.state as LocationState | null
      const target = state?.from?.pathname
        ? `${state.from.pathname}${state.from.search ?? ''}`
        : '/'
      navigate(target, { replace: true })
    } catch (caught) {
      setError(toUserMessage(caught))
      setPassword('')
      passwordRef.current?.focus()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-layout">
      <div className="auth-theme-toggle"><ThemeToggle /></div>
      <section className="auth-aside fade-up" aria-labelledby="auth-heading">
        <Logo to="" large />

        <div>
          <h1 id="auth-heading" className="auth-tagline">
            Bilimingizni sinang. Natijani bir zumda biling.
          </h1>
          <p className="auth-copy" style={{ marginTop: '1rem' }}>
            Ro‘yxatdan o‘tganingizni tasdiqlash uchun sizga berilgan login va
            parolingizni kiriting.
          </p>
        </div>

        <ul className="auth-features">
          <li className="auth-feature">
            <span className="auth-feature-icon">
              <Icon name="book" size={16} />
            </span>
            O‘quvchi va o‘qituvchi testlari yagona joyda
          </li>
          <li className="auth-feature">
            <span className="auth-feature-icon">
              <Icon name="chart" size={16} />
            </span>
            Har bir urinish natijasi va tarixi saqlanadi
          </li>
          <li className="auth-feature">
            <span className="auth-feature-icon">
              <Icon name="shield" size={16} />
            </span>
            Javoblar faqat test yakunlangandan so‘ng ko‘rsatiladi
          </li>
        </ul>
      </section>

      <section className="auth-panel" aria-label="Kirish formasi">
        <div className="card auth-card">
          <p className="eyebrow">Tizimga kirish</p>
          <h2 className="auth-title">Xush kelibsiz!</h2>
          <p className="auth-subtitle">
            Login va parolingizni kiriting, so‘ng “Tasdiqlash” tugmasini bosing.
          </p>

          {sessionExpired ? (
            <div className="alert alert-warning" role="status" style={{ marginTop: '1rem' }}>
              <Icon name="clock" size={18} className="alert-icon" />
              <span>
                Sessiya muddati tugadi. Davom etish uchun qaytadan kiring.
              </span>
            </div>
          ) : null}

          {error ? (
            <div className="alert alert-error" role="alert" style={{ marginTop: '1rem' }}>
              <Icon name="alert" size={18} className="alert-icon" />
              <span>{error}</span>
            </div>
          ) : null}

          <form className="form" onSubmit={handleSubmit} noValidate style={{ marginTop: '1.25rem' }}>
            <div className="field">
              <label className="field-label" htmlFor="login">
                Login
              </label>
              <input
                id="login"
                name="login"
                className="input"
                type="text"
                inputMode="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Loginingizni kiriting"
                value={loginValue}
                onChange={(event) => setLoginValue(event.target.value)}
                aria-invalid={fieldError ? true : undefined}
                aria-describedby={fieldError ? 'login-error' : undefined}
                disabled={submitting}
                autoFocus
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="password">
                Parol
              </label>
              <div className="input-wrap">
                <input
                  id="password"
                  name="password"
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Parolingizni kiriting"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  ref={passwordRef}
                  aria-invalid={fieldError ? true : undefined}
                  aria-describedby={fieldError ? 'login-error' : undefined}
                  disabled={submitting}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                  aria-pressed={showPassword}
                  tabIndex={0}
                >
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} size={19} />
                </button>
              </div>
              {fieldError ? (
                <p id="login-error" className="field-error" role="alert">
                  {fieldError}
                </p>
              ) : null}
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner on-btn" aria-hidden="true" />
                  Tekshirilmoqda…
                </>
              ) : (
                <>
                  Tasdiqlash
                  <Icon name="arrowRight" size={18} />
                </>
              )}
            </button>
          </form>

          <p className="auth-foot">
            Login yoki parolni unutgan bo‘lsangiz, administrator bilan bog‘laning.
          </p>
        </div>
      </section>
    </div>
  )
}
