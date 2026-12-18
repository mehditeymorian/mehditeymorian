import { Link } from 'react-router-dom'
export default function NotFound() {
  return (
    <section className="missing">
      <h1>Page not found</h1>
      <Link to="/">← Back home</Link>
    </section>
  )
}
