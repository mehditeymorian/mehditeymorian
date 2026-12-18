import { useEffect, useRef, useState, type RefObject } from 'react'
import { FiPause, FiPlay, FiRefreshCw } from 'react-icons/fi'
import { usePrefersReducedMotion } from '../lib/motion'
import { duration } from '../terrain/forecast'
import { useForecast } from '../terrain/useForecast'
import type { Camera } from '../terrain/camera'
import type { Overlay } from '../terrain/map'
import { renderWeather, type Scene } from '../terrain/mountain'
import type { Point } from '../terrain/geo'

const localTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Tehran',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

type Props = {
  scene: Scene | undefined
  view: Camera | undefined
  overlay: Overlay
  point: Point
  pin: RefObject<HTMLButtonElement>
  visible: boolean
}

export function ForecastControls({ scene, view, overlay, point, pin, visible }: Props) {
  const { forecast, status, retry } = useForecast()
  const reduced = usePrefersReducedMotion()
  const [playing, setPlaying] = useState(!reduced)
  const [minute, setMinute] = useState(0)
  const progress = useRef(-60)
  useEffect(() => setPlaying(!reduced), [reduced])
  useEffect(() => {
    if (!forecast || !playing || !visible || !scene) return
    let last = performance.now(),
      raf = 0
    function tick(now: number) {
      if (now - last >= 67) {
        // One forecast hour per 1.5 seconds, with a brief hold at either end.
        progress.current += Math.min(150, now - last) / 25
        last = now
        if (progress.current > duration + 40) progress.current = -60
        setMinute(Math.max(0, Math.min(duration, Math.round(progress.current))))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [forecast, playing, visible, scene])

  useEffect(() => {
    if (scene && view && visible && pin.current)
      renderWeather(scene, view, overlay, point, forecast, minute, pin.current)
  }, [scene, view, overlay, point, forecast, minute, pin, visible])

  if (!forecast)
    return (
      <div className="mt-weather" role="status">
        {status === 'unavailable' ? (
          <>
            <span>Forecast unavailable</span>
            <button type="button" onClick={retry} aria-label="Retry forecast">
              <FiRefreshCw />
            </button>
          </>
        ) : (
          'Loading forecast…'
        )}
      </div>
    )
  const at = new Date(forecast.start + minute * 60000)
  const label = localTime.format(at) + ' IRST'
  const [low, high] = forecast.scale
  return (
    <div
      className="mt-weather mt-forecast"
      role="group"
      aria-label="Damavand 24-hour temperature forecast"
    >
      <button
        id="mt-play"
        type="button"
        aria-label={playing ? 'Pause forecast' : 'Play forecast'}
        onClick={() => {
          if (!playing && minute === duration) {
            progress.current = 0
            setMinute(0)
          }
          setPlaying((v) => !v)
        }}
      >
        {playing ? <FiPause aria-hidden /> : <FiPlay aria-hidden />}
      </button>
      <div>
        <strong>Damavand · 24h forecast</strong>
        <time dateTime={at.toISOString()}>{label}</time>
      </div>
      <div className="mt-key">
        <div className="mt-ramp">
          <span>{low}</span>
          <span>{(low + high) / 2}</span>
          <span>{high}°C</span>
        </div>
        <a href="https://open-meteo.com/" target="_blank" rel="noopener">
          Open-Meteo ↗
        </a>
      </div>
      <input
        aria-label="Forecast time in Iran"
        aria-valuetext={label}
        type="range"
        min="0"
        max={duration}
        value={minute}
        onPointerDown={() => setPlaying(false)}
        onChange={(e) => {
          setPlaying(false)
          progress.current = e.currentTarget.valueAsNumber
          setMinute(progress.current)
        }}
      />
      {status === 'cached' && <small role="status">Saved forecast</small>}
    </div>
  )
}
