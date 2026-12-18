import { useState, useEffect } from 'react'
import { ProjectIntro } from '../components/ProjectIntro'
import { projects } from '../content/content'

function Database({ name, version }: { name: string; version: number }) {
  return (
    <div className="mt-db" id={name === 'Replica' ? 'mt-follower' : undefined}>
      <svg viewBox="0 0 84 80" aria-hidden="true">
        <g stroke="currentColor" strokeWidth="1.5" fill="none">
          <path d="M10 19v41c0 17 64 17 64 0V19" fill="currentColor" fillOpacity=".09" />
          <ellipse cx="42" cy="19" rx="32" ry="12" fill="currentColor" fillOpacity=".12" />
          <path d="M10 32c0 17 64 17 64 0M10 46c0 17 64 17 64 0" />
          <path d="M19 30v31M26 32v32M33 33v32" opacity=".28" />
          <circle cx="61" cy="62" r="2" fill="currentColor" />
        </g>
      </svg>
      <span>{name}</span>
      <strong>v{version}</strong>
    </div>
  )
}

export function Cutaway() {
  const [leader, setLeader] = useState(1)
  const [replica, setReplica] = useState(1)
  const [paused, setPaused] = useState(false)
  const lag = leader - replica
  const copying = !paused && lag > 0
  useEffect(() => {
    if (!copying) return
    const timer = window.setTimeout(() => setReplica(replica + 1), 930)
    return () => window.clearTimeout(timer)
  }, [copying, replica])
  return (
    <section
      className="mt-feature mt-lab"
      aria-label="Cutaway"
      data-paused={paused}
      data-late={lag > 0}
    >
      <ProjectIntro project={projects[1]} />
      <div className="mt-board">
        <div className="mt-labtop">
          <span>Asynchronous replication</span>
          <span id="mt-lag" aria-live="polite">
            {lag ? lag + (lag === 1 ? ' write behind' : ' writes behind') : 'Up to date'}
          </span>
        </div>
        <div className="mt-machines">
          <Database name="Leader" version={leader} />
          <div className="mt-stream">
            <div className="mt-pipe">{copying && <i key={replica} />}</div>
            <span id="mt-transfer">{paused ? 'Paused' : lag ? 'Copying' : 'Synced'}</span>
          </div>
          <Database name="Replica" version={replica} />
        </div>
        <div className="mt-actions">
          <button type="button" onClick={() => setPaused(!paused)}>
            {paused ? 'Resume' : 'Pause'} replication
          </button>
          <button type="button" id="mt-write" onClick={() => setLeader((v) => v + 1)}>
            Write v{leader + 1}
          </button>
        </div>
      </div>
    </section>
  )
}
