import { prepare } from './canvas'
import { altitude, clamp, grid, summit, type Point } from './geo'
import { temperatureField, type Forecast } from './forecast'
import { mix, summitHeight, type Camera } from './camera'
import { drawOverlay, type Overlay } from './map'

const heights = Float32Array.from(grid.flat())
// Northwest light emphasizes the ridges even when the air temperature is uniform.
const shade = heights.map((_, k) => {
  const x = k % 128,
    y = Math.floor(k / 128)
  const dx = (grid[y][Math.min(127, x + 1)] - grid[y][Math.max(x - 1, 0)]) / 152
  const dy = (grid[Math.min(127, y + 1)][x] - grid[Math.max(y - 1, 0)][x]) / 152
  return clamp((0.88 + 0.53 * dx + 0.23 * dy) / Math.hypot(1, dx, dy), 0.19, 1)
})

export function makeScene(canvas: HTMLCanvasElement) {
  const surface = prepare(canvas)
  if (!surface) return
  return {
    ...surface,
    temperature: new Float32Array(heights.length),
    column: new Float32Array(128),
    light: new Float32Array(128),
    thermal: new Float32Array(128),
  }
}
export type Scene = NonNullable<ReturnType<typeof makeScene>>

function drawTerrain(scene: Scene, view: Camera, forecast: Forecast | null) {
  const { ctx, img, off, texture, lut, night, temperature, column, light, thermal } = scene
  const { w, h, cx, cy, scale, depth, lift, t } = view
  const { width, height, data: pixels } = texture
  const fy = height / h,
    dy = depth * fy,
    dz = lift * fy,
    anchor = cy * fy
  const [low, high] = forecast?.scale ?? [0, 1]
  const step = 255 / (high - low)
  pixels.fill(0)
  // The camera tilts around X. Rasterize each column front to back so only
  // visible portions of each slope paint the sky or the more distant terrain.
  for (let col = 0; col < width; col++) {
    const x = clamp(summit[0] + (((col + 0.5) * w) / width - cx) / scale, 0, 126.9999)
    const ix = Math.floor(x),
      u = x - ix
    for (let y = 0, k = ix; y < 128; y++, k += 128) {
      column[y] = mix(heights[k], heights[k + 1], u)
      light[y] = mix(shade[k], shade[k + 1], u)
      thermal[y] = mix(temperature[k], temperature[k + 1], u)
    }
    let bottom = height
    for (let y = 126; y >= 0; y--) {
      const a = anchor + (y - summit[1]) * dy + (summitHeight - column[y]) * dz
      const b = anchor + (y + 1 - summit[1]) * dy + (summitHeight - column[y + 1]) * dz
      if (a >= bottom || a >= b) continue
      const start = Math.max(0, Math.ceil(a)),
        inv = 1 / (b - a)
      const haze = night ? 0 : Math.max(0, (67 - y) * 0.0028) * (1 - t) + 0.03
      for (let row = start; row < bottom; row++) {
        const f = Math.min(1, (row - a) * inv)
        const z = mix(column[y], column[y + 1], f)
        const intensity = mix(light[y], light[y + 1], f)
        const g = (row * width + col) * 4
        const fract = z * 0.01 - Math.floor(z * 0.01)
        const contour = 1 - Math.min(1, Math.min(fract, 1 - fract) * 22)
        const l = (0.64 + 0.42 * intensity - contour * (0.1 + 0.12 * t)) * (night ? 0.84 : 1)
        if (forecast) {
          const value = mix(thermal[y], thermal[y + 1], f)
          const idx = clamp(Math.round((value - low) * step), 0, 255) * 4
          pixels[g] = mix(lut[idx] * l, 246, haze)
          pixels[g + 1] = mix(lut[idx + 1] * l, 250, haze)
          pixels[g + 2] = mix(lut[idx + 2] * l, 245, haze)
        } else {
          // No forecast yet or offline. Use neutral shaded relief only.
          pixels[g] = pixels[g + 1] = pixels[g + 2] = (night ? 112 : 186) * l
        }
        pixels[g + 3] = 255
      }
      bottom = start
      if (!bottom) break
    }
  }
  off.putImageData(texture, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.drawImage(img, 0, 0, w, h)
}

function drawMesh(scene: Scene, view: Camera) {
  const { ctx, paper } = scene
  const { project, t, gridOpacity } = view
  if (gridOpacity === 1) return
  ctx.save()
  ctx.strokeStyle = paper
  ctx.lineWidth = 0.68
  ctx.globalAlpha = (0.36 - 0.1 * t) * (1 - gridOpacity)
  ctx.beginPath()
  const horizon = new Float32Array(128).fill(view.h + 1000)
  let prevRow: Point[] = []
  for (let y = 126; y >= 0; y -= 2) {
    const current: Point[] = []
    for (let x = 0; x <= 126; x += 2) {
      const p = project(x, y)
      if (p[1] > horizon[x]) continue
      horizon[x] = p[1]
      current[x] = p
      for (const q of [prevRow[x], prevRow[x - 2], current[x - 2]])
        if (q) {
          ctx.moveTo(...p)
          ctx.lineTo(...q)
        }
    }
    prevRow = current
  }
  ctx.stroke()
  ctx.restore()
}

export function renderWeather(
  scene: Scene,
  view: Camera,
  overlay: Overlay,
  center: Point,
  forecast: Forecast | null,
  minute: number,
  pin: HTMLButtonElement,
) {
  const at = forecast ? temperatureField(forecast, minute) : null
  if (at)
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) scene.temperature[y * 128 + x] = at(x, y, grid[y][x])
  drawTerrain(scene, view, forecast)
  drawMesh(scene, view)
  drawOverlay(scene.ctx, view, overlay, scene.ink, scene.paper)
  const [x, y] = view.project(...center)
  const z = altitude(...center)
  pin.style.left = x + 'px'
  pin.style.top = y + 'px'
  const tip = pin.firstElementChild as HTMLElement
  const shift = clamp(x, 68, view.w - 68) - x
  tip.style.transform = 'translateX(' + shift + 'px)'
  tip.style.setProperty('--stem', 'calc(50% - ' + shift + 'px)')
  const label =
    Math.round(z).toLocaleString('en-US') +
    ' m' +
    (at ? ' · ' + at(...center, z).toFixed(1) + '°C' : '')
  if (tip.textContent !== label) tip.textContent = label
}
