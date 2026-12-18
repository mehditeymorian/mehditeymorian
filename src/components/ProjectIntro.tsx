import type { ReactNode } from 'react'
import type { Project } from '../content/content'
export function ProjectIntro({ project, children }: { project: Project; children?: ReactNode }) {
  return (
    <div className="mt-words">
      <div className="mt-meta">{project.name}</div>
      <h2>{project.title}</h2>
      <p>{project.blurb}</p>
      {children}
      <a className="mt-source" href={project.url} target="_blank" rel="noopener">
        {project.action}
      </a>
    </div>
  )
}
