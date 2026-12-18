import { Link } from 'react-router-dom'
import { profile, trajectory, education, cvPdf } from '../content/content'

export default function CV() {
  const sections = [
    { title: 'Experience', items: trajectory },
    {
      title: 'Education',
      items: education.map(({ degree, period, school }) => ({
        title: degree,
        period,
        note: school,
      })),
    },
  ]
  return (
    <section id="mt-cv" aria-label="Curriculum vitae">
      <Link className="jump" to="/">
        ← Back home
      </Link>
      <h1>{profile.name}</h1>
      <p>{profile.title}</p>
      {cvPdf && (
        <a className="jump" href={cvPdf} download>
          Download PDF ↓
        </a>
      )}
      {sections.map(({ title, items }) => (
        <div className="mt-resume" key={title}>
          <h2>{title}</h2>
          <ol>
            {items.map((item) => (
              <li key={item.title + item.period}>
                <span>{item.period}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  )
}
