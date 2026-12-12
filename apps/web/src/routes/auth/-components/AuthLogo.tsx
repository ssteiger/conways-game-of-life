import { Link } from '@tanstack/react-router'

export function AuthLogo() {
  return (
    <Link to="/" aria-label="Go home" className="flex items-center gap-2">
      {/* A glider, the Game of Life's best-known spaceship. */}
      <svg
        className="h-6 w-6 text-brand"
        viewBox="0 0 24 24"
        fill="currentColor"
        role="img"
        aria-labelledby="auth-logo-title"
      >
        <title id="auth-logo-title">Game of Life logo</title>
        <rect x="9" y="2" width="6" height="6" rx="1" />
        <rect x="16" y="9" width="6" height="6" rx="1" />
        <rect x="2" y="16" width="6" height="6" rx="1" />
        <rect x="9" y="16" width="6" height="6" rx="1" />
        <rect x="16" y="16" width="6" height="6" rx="1" />
      </svg>
      <span className="text-base font-semibold whitespace-nowrap">Game of Life</span>
    </Link>
  )
}
