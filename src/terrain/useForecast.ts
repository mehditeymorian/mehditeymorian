import { useEffect, useState } from 'react'
import { forecastUrl, hour, parseForecast, type Forecast } from './forecast'

const cacheKey = 'damavand:open-meteo:v1'
const retryDelay = 5 * 60 * 1000
type Snapshot = { received: number; raw: unknown }
type Weather = { forecast: Forecast | null; status: 'loading' | 'ready' | 'cached' | 'unavailable' }

function readCache(): Snapshot | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey) ?? 'null')
    if (Number.isFinite(saved?.received)) return saved
  } catch {
    // Private browsing may disable storage.
  }
}

export function useForecast() {
  const [weather, setWeather] = useState<Weather>({ forecast: null, status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let snapshot = readCache()
    let timer: number
    let disposed = false
    let request: AbortController | undefined
    let next = 0

    function schedule(at: number) {
      next = at
      window.clearTimeout(timer)
      timer = window.setTimeout(update, Math.max(0, at - Date.now()))
    }
    async function update() {
      if (disposed || request) return
      const now = Date.now()
      const cached = snapshot && parseForecast(snapshot.raw, now)
      if (cached && snapshot && snapshot.received <= now && now - snapshot.received < hour) {
        setWeather({ forecast: cached, status: 'ready' })
        schedule(snapshot.received + hour)
        return
      }
      if (cached) setWeather({ forecast: cached, status: 'cached' })
      else setWeather({ forecast: null, status: 'loading' })
      request = new AbortController()
      const timeout = window.setTimeout(() => request?.abort(), 10000)
      try {
        const response = await fetch(forecastUrl, { signal: request.signal, cache: 'no-store' })
        if (!response.ok) throw new Error('Forecast request failed')
        const raw: unknown = await response.json()
        const received = Date.now()
        const forecast = parseForecast(raw, received)
        if (!forecast) throw new Error('Incomplete forecast')
        if (disposed) return
        snapshot = { raw, received }
        setWeather({ forecast, status: 'ready' })
        try {
          localStorage.setItem(cacheKey, JSON.stringify(snapshot))
        } catch {
          // Keep the in-memory copy if persistence is unavailable.
        }
        schedule(received + hour)
      } catch {
        if (disposed) return
        setWeather(
          cached
            ? { forecast: cached, status: 'cached' }
            : { forecast: null, status: 'unavailable' },
        )
        schedule(Date.now() + retryDelay)
      } finally {
        request = undefined
        window.clearTimeout(timeout)
      }
    }
    function resume() {
      if (!document.hidden && Date.now() >= next) void update()
    }
    // Defer startup so remounting in React strict mode does not double-fetch.
    schedule(Date.now())
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('online', update)
    return () => {
      disposed = true
      request?.abort()
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('online', update)
    }
  }, [attempt])
  return { ...weather, retry: () => setAttempt((v) => v + 1) }
}
