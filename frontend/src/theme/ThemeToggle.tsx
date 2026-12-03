import { Icon } from '../components/Icon'
import { useTheme } from './ThemeContext'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  const label = isDark ? 'Kunduzgi rejim' : 'Tungi rejim'

  return (
    <button
      type="button"
      className="icon-btn theme-toggle"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={!isDark}
      title={label}
    >
      <Icon name={isDark ? 'sun' : 'moon'} size={18} />
      <span className="visually-hidden">{label}</span>
    </button>
  )
}
