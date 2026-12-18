import { afterEach, describe, it, expect, vi } from 'vitest'
import { act, renderHook, cleanup } from '@testing-library/react'
import { duration, forecastUrl, hour, parseForecast, temperatureField } from './forecast'
import { useForecast } from './useForecast'

const epoch = Date.UTC(2026, 11, 18, 8)
function batch() {
  return [3550, 3191, 2207, 3181, 5594, 2619, 2689, 2761, 1623, 3000].map((elevation, i) => ({
    elevation,
    hourly_units: { temperature_2m: '°C' },
    hourly: {
      time: Array.from({ length: 48 }, (_, h) => (epoch + h * hour) / 1000),
      temperature_2m: Array.from(
        { length: 48 },
        (_, h) => 10 + h * 0.25 - elevation * 0.0065 + (i === 0 ? 2 : 0),
      ),
    },
  }))
}
describe('weather field', () => {
  it('queries the summit and all sides of the actual terrain', () => {
    const url = new URL(forecastUrl)
    expect(url.searchParams.get('latitude')?.split(',')[4]).toEqual('35.95578')
    expect(url.searchParams.get('longitude')?.split(',')[4]).toEqual('52.10953')
    expect(url.searchParams.get('elevation')).toEqual(
      batch()
        .map((r) => r.elevation)
        .join(','),
    )
  })
  it('reproduces the samples and interpolates by time, height and position', () => {
    const rows = batch()
    const forecast = parseForecast(rows, epoch + hour / 2)!
    const start = temperatureField(forecast, 0)
    expect(start(57, 68, 5594)).toBeCloseTo(rows[4].hourly.temperature_2m[0] + 0.125)
    expect(start(57, 68, 3000)).toBeCloseTo(rows[9].hourly.temperature_2m[0] + 0.125)
    expect(start(28.5, 34, 3000)).toBeCloseTo(start(57, 68, 3000) + 0.5)
    expect(start(0, 0, 3550)).toBeCloseTo(rows[0].hourly.temperature_2m[0] + 0.125)
    expect(temperatureField(forecast, duration)(57, 68, 5594)).toBeCloseTo(start(57, 68, 5594) + 6)
    expect(forecast.scale[0]).toBeLessThanOrEqual(start(57, 68, 5594))
  })
  it('rejects gaps, mismatched times and expired forecasts', () => {
    const rows = batch()
    expect(parseForecast(rows, epoch + 24 * hour)).toBeNull()
    expect(parseForecast(rows.slice(1), epoch)).toBeNull()
    rows[0].hourly.temperature_2m[1] = NaN
    expect(parseForecast(rows, epoch)).toBeNull()
    const other = batch()
    other[4].hourly.time[10] += 60
    expect(parseForecast(other, epoch)).toBeNull()
  })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})
const advance = async (ms: number) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}
function setup() {
  vi.useFakeTimers()
  vi.setSystemTime(epoch)
  const request = vi
    .fn()
    .mockResolvedValueOnce({ ok: true, json: async () => batch() })
    .mockRejectedValue(new Error('offline'))
  vi.stubGlobal('fetch', request)
  return request
}
describe('browser forecast cache', () => {
  it('shares a fresh forecast on remount and advances the window on an offline refresh', async () => {
    const request = setup()
    const first = renderHook(useForecast)
    await advance(0)
    expect(first.result.current.status).toBe('ready')
    first.unmount()
    await advance(hour / 2)
    const next = renderHook(useForecast)
    await advance(0)
    expect(request).toHaveBeenCalledTimes(1)
    expect(next.result.current.forecast?.start).toBe(epoch + hour / 2)
    await advance(hour / 2)
    expect(request).toHaveBeenCalledTimes(2)
    expect(next.result.current.status).toBe('cached')
    expect(next.result.current.forecast?.offset).toBe(1)
    next.unmount()
    vi.setSystemTime(epoch + 24 * hour)
    const expired = renderHook(useForecast)
    await advance(0)
    expect(expired.result.current.status).toBe('unavailable')
    expect(expired.result.current.forecast).toBeNull()
  })
  it('shows no invented weather after a failed first request and can recover on retry', async () => {
    const request = setup()
    request
      .mockReset()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true, json: async () => batch() })
    const view = renderHook(useForecast)
    await advance(0)
    expect(view.result.current.status).toBe('unavailable')
    expect(view.result.current.forecast).toBeNull()
    act(() => view.result.current.retry())
    await advance(0)
    expect(view.result.current.status).toBe('ready')
  })
})
