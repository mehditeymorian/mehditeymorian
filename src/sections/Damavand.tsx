import { useMemo, useRef, useState } from 'react'
import { FiArrowDown, FiEdit2, FiRotateCcw } from 'react-icons/fi'
import { SiteHeader } from '../components/SiteHeader'
import { profile, projects } from '../content/content'
import { ForecastControls } from './ForecastControls'
import { areaAt, summit, type Point } from '../terrain/geo'
import { ease, pick } from '../terrain/camera'
import { useCamera } from '../terrain/useCamera'
import { makeOverlay } from '../terrain/map'
import './damavand.css'

const directions: Record<string, Point> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
}
export function Damavand() {
  const { track, landing, terrain, progress, scene, view, visible, travel } = useCamera()
  const pin = useRef<HTMLButtonElement>(null)
  const [point, setPoint] = useState<Point>(summit)
  const [custom, setCustom] = useState<Point[] | null>(null)
  const [level, setLevel] = useState(9)
  const [drawing, setDrawing] = useState(false)
  const trace = useRef<Point[]>([])
  const overlay = useMemo(
    () => makeOverlay(point, custom ?? areaAt(point), level, !!custom),
    [custom, point, level],
  )
  const count = overlay.polygons.length
  const [lat, lon] = overlay.location
  const canExplore = progress >= 0.7
  const toolActive = drawing && canExplore

  function move(next: Point) {
    setPoint(next)
    setCustom(null)
    setDrawing(false)
    trace.current = []
  }
  function position(e: React.PointerEvent) {
    const rect = terrain.current!.getBoundingClientRect()
    return pick(view!, e.clientX - rect.left, e.clientY - rect.top)
  }
  // Touch browsers implicitly capture swipes. Only the handle and the
  // explicit drawing mode should turn those gestures into map edits.
  function canDrag(e: React.PointerEvent<HTMLElement>) {
    return (
      e.isPrimary && (e.pointerType !== 'touch' || e.currentTarget === pin.current || toolActive)
    )
  }
  function begin(e: React.PointerEvent<HTMLElement>) {
    if (!view || !canDrag(e) || e.button !== 0) return
    const p = position(e)
    if (
      e.currentTarget !== pin.current &&
      view.project(...p)[1] > e.clientY - e.currentTarget.getBoundingClientRect().top + 3
    )
      return
    e.currentTarget.setPointerCapture(e.pointerId)
    if (e.currentTarget === pin.current) return
    if (toolActive) trace.current = [p]
    else move(p)
  }
  function drag(e: React.PointerEvent<HTMLElement>) {
    if (!view || !canDrag(e) || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const p = position(e)
    if (!trace.current.length) {
      move(p)
      return
    }
    const q = trace.current[trace.current.length - 1]
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.6) return
    trace.current.push(p)
    if (trace.current.length > 2) setCustom([...trace.current])
  }
  function finish() {
    if (!trace.current.length) return
    if (trace.current.length <= 2) setCustom(areaAt(trace.current[0], 0.62))
    trace.current = []
    setDrawing(false)
  }
  function keyDown(e: React.KeyboardEvent) {
    const dir = directions[e.key]
    if (!dir || !view) return
    e.preventDefault()
    const [x, y] = view.project(...point)
    move(pick(view, x + dir[0] * 14, y + dir[1] * 14))
  }
  const pointEvents = { onPointerDown: begin, onPointerMove: drag }

  return (
    <section ref={track} className="mt-track" aria-label="Mount Damavand">
      <div ref={landing} id="work" aria-hidden="true" />
      <div className="mt-hero">
        <SiteHeader />
        <canvas
          id="mt-ridge"
          ref={terrain}
          role="img"
          aria-label="Mount Damavand terrain with an elevation-adjusted temperature forecast and H3 cells"
          style={{ touchAction: toolActive ? 'none' : 'pan-y pinch-zoom' }}
          onPointerUp={finish}
          onPointerCancel={() => {
            trace.current = []
          }}
          {...pointEvents}
        />
        <div className="mt-light" />
        <button
          id="mt-pin"
          type="button"
          ref={pin}
          aria-describedby="mt-reading"
          aria-label="Move the point on Damavand by dragging or using the arrow keys"
          {...pointEvents}
          onKeyDown={keyDown}
        >
          <span id="mt-reading" />
        </button>

        <div
          className="mt-copy"
          style={{
            opacity: 1 - ease(progress / 0.47),
            transform: 'translateY(' + -90 * ease(progress) + 'px)',
          }}
        >
          <div className="mt-meta">{profile.role}</div>
          <h1>
            {profile.name.split(' ')[0]}
            <br /> {profile.name.split(' ').slice(1).join(' ')}
          </h1>
          <p>{profile.tagline}</p>
        </div>

        <div
          className="mt-grid-tools"
          hidden={!canExplore}
          style={{
            opacity: ease((progress - 0.65) / 0.32),
            transform: 'translateY(' + 28 * (1 - ease((progress - 0.65) / 0.35)) + 'px)',
          }}
        >
          <a className="mt-source" href={projects[0].url} target="_blank" rel="noopener">
            {projects[0].name} ↗
          </a>
          <h2 aria-live="polite">
            {count.toLocaleString()} {count === 1 ? 'cell' : 'cells'}
          </h2>
          <div className="mt-resolution" role="group" aria-label="H3 resolution">
            <span>Resolution</span>
            <div>
              {[7, 8, 9].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-pressed={level === n}
                  onClick={() => setLevel(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-draw">
            <button type="button" aria-pressed={toolActive} onClick={() => setDrawing(!drawing)}>
              <FiEdit2 aria-hidden /> {toolActive ? 'Cancel' : 'Draw'}
            </button>
            <button
              type="button"
              aria-label="Restore the original area"
              onClick={() => move(summit)}
            >
              <FiRotateCcw aria-hidden />
            </button>
          </div>
          <div className="mt-probe" aria-live="polite">
            <span>
              {lat.toFixed(4)}° N {lon.toFixed(4)}° E
            </span>
            <span>H3 {overlay.cell}</span>
          </div>
        </div>
        <div className="mt-bottom">
          <div className="mt-view-actions">
            <button type="button" className="mt-explore" onClick={travel}>
              <FiArrowDown
                size={19}
                style={{ transform: 'rotate(' + ease(progress) * 180 + 'deg)' }}
                aria-hidden
              />
              {progress >= 0.55 ? 'Back to side view' : 'Scroll to explore'}
            </button>
            {point !== summit && !canExplore && (
              <button
                type="button"
                className="mt-explore"
                aria-label="Return pin to summit"
                onClick={() => move(summit)}
              >
                <FiRotateCcw aria-hidden />
              </button>
            )}
          </div>
          <a
            className="mt-credit"
            href="https://registry.opendata.aws/terrain-tiles/"
            target="_blank"
            rel="noopener"
          >
            Mapzen Terrain Tiles
          </a>
          <ForecastControls
            scene={scene}
            view={view}
            overlay={overlay}
            point={point}
            pin={pin}
            visible={visible}
          />
        </div>
      </div>
    </section>
  )
}
