import { Link } from 'react-router-dom'

interface LogoProps {
  to?: string
  large?: boolean
  className?: string
}

export function Logo({ to = '/', large = false, className }: LogoProps) {
  const classes = ['brand', large ? 'brand-lg' : '', className]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      <span className="brand-v">V</span>
      <span className="brand-rest">ANTAGE</span>
    </>
  )

  if (!to) {
    return (
      <span className={classes} aria-label="VANTAGE">
        {content}
      </span>
    )
  }

  return (
    <Link to={to} className={classes} aria-label="VANTAGE — bosh sahifa">
      {content}
    </Link>
  )
}
