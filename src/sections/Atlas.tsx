import { useState, type CSSProperties } from 'react'
import { ProjectIntro } from '../components/ProjectIntro'
import layers from '../content/atlas.json'
import { projects } from '../content/content'

export function Atlas() {
  const [active, setActive] = useState('Assurance')
  const layer = layers.find((l) => l.name === active)!
  const project = projects[2]
  return (
    <section className="mt-feature mt-atlas" aria-label={project.name}>
      <ProjectIntro project={project} />
      <div className="mt-index" role="group" aria-label="System design layers">
        {layers.map(({ name }, i) => (
          <button
            type="button"
            key={name}
            aria-controls="mt-areas"
            aria-pressed={name === active}
            onClick={() => setActive(name)}
            style={{ '--shade': 5 + i * 2 + '%' } as CSSProperties}
          >
            <span>{name}</span>
            <svg viewBox="0 0 120 62" preserveAspectRatio="none" aria-hidden="true">
              <path className="mt-side" d="M4 26L60 49L116 26V35L60 58L4 35Z" />
              <path className="mt-face" d="M4 26L60 3L116 26L60 49Z" />
            </svg>
          </button>
        ))}
      </div>
      <div className="mt-detail" aria-live="polite">
        <h3>{layer.name}</h3>
        <p>{layer.question}</p>
        <div id="mt-areas">
          {layer.areas.map((area) => (
            <a
              key={area}
              href={project.url + '#' + area.toLowerCase().replace(/[^a-z]+/g, '-')}
              target="_blank"
              rel="noopener"
            >
              {area}
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
