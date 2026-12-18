import { coordinates, grid, summit, type Point } from './geo'

export const hour = 3600000
export const duration = 24 * 60
const [peakX, peakY] = summit
const samples = [0, peakY, 127].flatMap((y) =>
  [0, peakX, 127].map((x) => ({
    position: coordinates([x, y]),
    elevation: grid[y][x],
  })),
)
// A second prediction in the same model cell gives the provider's temperature
// adjustment per meter. Do not mix the summit's altitude into adjacent valleys.
samples.push({ position: coordinates(summit), elevation: 3000 })

const axis = (i: 0 | 1) => samples.map(({ position }) => position[i].toFixed(5)).join(',')
export const forecastUrl =
  'https://api.open-meteo.com/v1/forecast?latitude=' +
  axis(0) +
  '&longitude=' +
  axis(1) +
  '&elevation=' +
  samples.map((s) => s.elevation).join(',') +
  '&hourly=temperature_2m&forecast_hours=48&timeformat=unixtime&cell_selection=nearest'

export type Forecast = {
  start: number
  offset: number
  temperatures: number[][]
  scale: Point
}

export function parseForecast(raw: unknown, now: number): Forecast | null {
  if (!Array.isArray(raw) || raw.length !== samples.length) return null
  const times = raw[0]?.hourly?.time
  if (
    !Array.isArray(times) ||
    times.length !== 48 ||
    !times.every((t, i) => Number.isInteger(t) && t === times[0] + 3600 * i)
  )
    return null
  const start = Math.floor(now / 60000) * 60000
  const offset = (start - times[0] * 1000) / hour
  if (offset < 0 || offset + 24 > times.length - 1) return null
  const temperatures: number[][] = []
  for (const [i, row] of raw.entries()) {
    const values = row?.hourly?.temperature_2m
    if (
      row?.elevation !== samples[i].elevation ||
      row.hourly_units?.temperature_2m !== '°C' ||
      !Array.isArray(values) ||
      values.length !== times.length ||
      !values.every((t) => Number.isFinite(t) && Math.abs(t) < 100) ||
      !Array.isArray(row.hourly.time) ||
      row.hourly.time.length !== times.length ||
      !times.every((time, j) => row.hourly.time[j] === time)
    )
      return null
    temperatures.push(values)
  }
  const forecast: Forecast = { start, offset, temperatures, scale: [0, 0] }
  // Use one range for the whole loop, including the cold summit. Rescaling
  // each frame would hide changes in temperature throughout the day.
  let low = Infinity,
    high = -Infinity
  for (let m = 0; m <= duration; m += 60) {
    const at = temperatureField(forecast, m)
    for (let y = 0; y < 128; y += 4)
      for (let x = 0; x < 128; x += 4) {
        const value = at(x, y, grid[y][x])
        low = Math.min(low, value)
        high = Math.max(high, value)
      }
    low = Math.min(low, at(peakX, peakY, grid[peakY][peakX]))
    high = Math.max(high, at(127, 127, grid[127][127]))
  }
  forecast.scale = [
    Math.floor(low / 2) * 2,
    Math.max(Math.ceil(high / 2) * 2, Math.floor(low / 2) * 2 + 2),
  ]
  return forecast
}

// Interpolate time first, then interpolate horizontally at a shared reference
// height. Finally restore the actual terrain elevation at each pixel or pin.
export function temperatureField(forecast: Forecast, minute: number) {
  const time = forecast.offset + minute / 60
  const i = Math.min(Math.floor(time), forecast.temperatures[0].length - 2)
  const t = time - i
  const values = forecast.temperatures.map((row) => row[i] + (row[i + 1] - row[i]) * t)
  const slope = (values[4] - values[9]) / (samples[4].elevation - samples[9].elevation)
  const base = values.map((v, j) => v - slope * samples[j].elevation)
  return (x: number, y: number, z: number) => {
    const left = x < peakX,
      top = y < peakY
    const index = (top ? 0 : 3) + (left ? 0 : 1)
    const u = left ? x / peakX : (x - peakX) / (127 - peakX)
    const v = top ? y / peakY : (y - peakY) / (127 - peakY)
    const north = base[index] * (1 - u) + base[index + 1] * u
    const south = base[index + 3] * (1 - u) + base[index + 4] * u
    return north * (1 - v) + south * v + z * slope
  }
}
