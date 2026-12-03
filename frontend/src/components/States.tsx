import type { ReactNode } from 'react'

import { Icon, type IconName } from './Icon'

export function FullPageLoader({ label = 'Yuklanmoqda…' }: { label?: string }) {
  return (
    <div className="full-page-loader" role="status" aria-live="polite">
      <div className="loader-stack">
        <span className="spinner" aria-hidden="true" />
        <span>{label}</span>
      </div>
    </div>
  )
}

export function PageLoader({ label = 'Yuklanmoqda…' }: { label?: string }) {
  return (
    <div className="panel card-pad" role="status" aria-live="polite">
      <div className="loader-stack">
        <span className="spinner" aria-hidden="true" />
        <span>{label}</span>
      </div>
    </div>
  )
}

export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <div className="list" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div className="panel card-pad" key={index}>
          <div className="skeleton skeleton-line" style={{ width: '42%' }} />
          <div
            className="skeleton skeleton-line"
            style={{ width: '70%', marginTop: '0.7rem' }}
          />
        </div>
      ))}
    </div>
  )
}

interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
  retryLabel?: string
  icon?: IconName
}

export function ErrorState({
  title = 'Xatolik yuz berdi',
  message,
  onRetry,
  retryLabel = 'Qayta urinish',
  icon = 'alert',
}: ErrorStateProps) {
  return (
    <div className="card">
      <div className="state" role="alert">
        <span className="state-icon">
          <Icon name={icon} size={24} />
        </span>
        <p className="state-title">{title}</p>
        <p className="state-text">{message}</p>
        {onRetry ? (
          <div className="state-actions">
            <button type="button" className="btn btn-secondary" onClick={onRetry}>
              <Icon name="refresh" size={17} />
              {retryLabel}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

interface EmptyStateProps {
  title: string
  message: string
  icon?: IconName
  action?: ReactNode
}

export function EmptyState({
  title,
  message,
  icon = 'info',
  action,
}: EmptyStateProps) {
  return (
    <div className="card">
      <div className="state">
        <span className="state-icon">
          <Icon name={icon} size={24} />
        </span>
        <p className="state-title">{title}</p>
        <p className="state-text">{message}</p>
        {action ? <div className="state-actions">{action}</div> : null}
      </div>
    </div>
  )
}
