import { Link, NavLink } from 'react-router-dom'
import { profile, socials } from '../content/content'
export function SiteHeader() {
  return (
    <header>
      <Link className="mt-brand" to="/" aria-label={profile.name + ' home'}>
        <svg
          width="32"
          height="24"
          viewBox="0 0 32 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="M1 21 13 3l12 18H1Zm9 0L21 6l10 15H10Z" />
        </svg>{' '}
        {profile.initials}
      </Link>
      <nav aria-label="Main">
        <Link to="/#work">Work</Link>
        <Link to="/#about">About</Link>
        <NavLink to="/cv/">CV</NavLink>
        <a href={socials.find((s) => s.label === 'GitHub')?.href} target="_blank" rel="noopener">
          GitHub ↗
        </a>
      </nav>
    </header>
  )
}
