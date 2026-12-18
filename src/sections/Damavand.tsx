import { useEffect, useRef, useState } from 'react'
import { FiEdit2, FiRotateCcw } from 'react-icons/fi'
import { ProjectIntro } from '../components/ProjectIntro'
import { profile, projects } from '../content/content'
import { usePrefersReducedMotion } from '../lib/motion'
import { areaAt, summit, type Point } from '../terrain/geo'
import { backdrop, paint, position } from '../terrain/map'
import { makeScene, pick, renderWeather } from '../terrain/mountain'

const directions: Record<string, Point> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
}
const initialArea = areaAt(summit)

export function Damavand() {
  const terrain = useRef<HTMLCanvasElement>(null)
  const pin = useRef<HTMLButtonElement>(null)
  const map = useRef<HTMLCanvasElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const [playing, setPlaying] = useState(!reduced)
  const [point, setPoint] = useState<Point>(summit)
  const [area, setArea] = useState<Point[]>(initialArea)
  const [level, setLevel] = useState(9)
  const [drawing, setDrawing] = useState(false)
  const [info, setInfo] = useState<ReturnType<typeof paint>>()
  const [scale, setScale] = useState(0)
  const [frame, setFrame] = useState<ReturnType<typeof backdrop>>()
  const [scene, setScene] = useState<ReturnType<typeof makeScene>>()
  const clock = useRef(0)
  const [visible, setVisible] = useState(true)
  useEffect(() => setPlaying(!reduced), [reduced])

  useEffect(() => {
    const ridge = terrain.current!,
      geo = map.current!
    const scheme = window.matchMedia('(prefers-color-scheme: dark)')
    function resize() {
      setScene(makeScene(ridge))
      const next = backdrop(geo)
      setFrame(next)
      if (next) setScale((2 * next.scale * 128) / 15.85)
    }
    const observer = new ResizeObserver(resize)
    for (const node of [ridge, geo, copy.current!]) observer.observe(node)
    scheme.addEventListener('change', resize)
    const intersection = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    intersection.observe(ridge)
    return () => {
      observer.disconnect()
      intersection.disconnect()
      scheme.removeEventListener('change', resize)
    }
  }, [])

  useEffect(() => {
    if (!scene) return
    const marker = pin.current!
    renderWeather(scene, point, clock.current, marker)
    if (!playing || !visible) return
    let last = performance.now(),
      raf = 0
    function tick(now: number) {
      if (now - last >= 50) {
        clock.current += Math.min(0.1, (now - last) / 1000) * 0.72
        last = now
        renderWeather(scene!, point, clock.current, marker)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [scene, point, visible, playing])

  useEffect(() => {
    if (frame) setInfo(paint(frame, point, area, level))
  }, [frame, point, area, level])

  function move(next: Point | undefined) {
    if (!next) return
    setPoint(next)
    setArea(areaAt(next))
    setDrawing(false)
  }

  const pointEvents = {
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      if (!e.isPrimary || e.button !== 0 || !scene) return
      e.currentTarget.setPointerCapture(e.pointerId)
      if (e.currentTarget === terrain.current) move(pick(scene, e))
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      if (scene && e.currentTarget.hasPointerCapture(e.pointerId)) move(pick(scene, e))
    },
  }
  function keyDown(e: React.KeyboardEvent) {
    const dir = directions[e.key]
    if (!dir || !scene) return
    e.preventDefault()
    const [x, y] = scene.project(...point),
      rect = terrain.current!.getBoundingClientRect()
    move(pick(scene, { clientX: rect.left + x + dir[0] * 14, clientY: rect.top + y + dir[1] * 14 }))
  }

  const trace = useRef<Point[]>([])
  function begin(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!frame || !e.isPrimary || e.button !== 0 || (!drawing && e.pointerType === 'touch')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    trace.current = [position(frame, e.nativeEvent)]
  }
  function extend(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!frame || !e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const p = position(frame, e.nativeEvent),
      q = trace.current[trace.current.length - 1]
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.6) return
    trace.current.push(p)
    if (trace.current.length > 2) setArea([...trace.current])
  }
  function finish(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || !trace.current.length) return
    if (trace.current.length <= 2) setArea(areaAt(trace.current[0], 0.62))
    trace.current = []
    setDrawing(false)
  }

  return (
    <>
      <div className="mt-hero">
        <canvas
          id="mt-ridge"
          ref={terrain}
          role="img"
          aria-label="Mount Damavand terrain with a simulated temperature field"
          {...pointEvents}
        />
        <button
          id="mt-pin"
          type="button"
          ref={pin}
          aria-label="Move the point on Damavand by dragging or using the arrow keys"
          {...pointEvents}
          onKeyDown={keyDown}
        >
          <span />
        </button>
        <div className="mt-copy" ref={copy}>
          <div className="mt-meta">{profile.role}</div>
          <h1>
            {profile.name.split(' ')[0]}
            <br /> {profile.name.split(' ').slice(1).join(' ')}
          </h1>
          <p>{profile.tagline}</p>
        </div>
        <div className="mt-weather">
          <button
            id="mt-play"
            type="button"
            aria-label={playing ? 'Pause temperature animation' : 'Play temperature animation'}
            onClick={() => setPlaying((v) => !v)}
          >
            <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
          </button>
          <div>
            <strong>Damavand</strong>
            <small>Simulated °C</small>
          </div>
          <div className="mt-ramp">
            <span>−16</span>
            <span>0</span>
            <span>16</span>
          </div>
        </div>
      </div>
      <section className="mt-feature" id="work" aria-label="H3 Viewer">
        <ProjectIntro project={projects[0]}>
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
        </ProjectIntro>
        <div className="mt-map-wrap">
          <canvas
            id="mt-geo"
            ref={map}
            role="img"
            aria-label="Topographic map of Mount Damavand with H3 cells selected by their centers. Drag to draw an area."
            style={{ touchAction: drawing ? 'none' : 'pan-y' }}
            onPointerDown={begin}
            onPointerMove={extend}
            onPointerUp={finish}
            onPointerCancel={() => {
              trace.current = []
            }}
          />
          <div className="mt-map-row">
            <output aria-live="polite">
              {info && info.count.toLocaleString() + (info.count === 1 ? ' cell' : ' cells')}
            </output>
            <button type="button" aria-pressed={drawing} onClick={() => setDrawing((v) => !v)}>
              <FiEdit2 aria-hidden /> Draw
            </button>
            <button
              type="button"
              aria-label="Restore the original area"
              onClick={() => move(summit)}
            >
              <FiRotateCcw aria-hidden />
            </button>
          </div>
          <div className="mt-scale">
            <span style={{ width: scale }}>2 km</span>
            <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">
              Mapzen Terrain Tiles
            </a>
          </div>
        </div>
        <div className="mt-probe" aria-live="polite">
          {info && (
            <>
              <span>
                {info.location[0].toFixed(4)}° N {info.location[1].toFixed(4)}° E
              </span>
              <span>H3 {info.cell}</span>
            </>
          )}
        </div>
      </section>
    </>
  )
}
