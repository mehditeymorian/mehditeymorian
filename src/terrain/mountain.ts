import { prepare } from './canvas'
import { altitude, clamp, type Point } from './geo'
import { temperatureField, type Forecast } from './forecast'

export function makeScene(terrain: HTMLCanvasElement) {
  const s = prepare(terrain)
  if (!s) return
  const {
      w,
      h,
      colors: [, , , , paper],
    } = s,
    narrow = w < 621
  const project = (x: number, y: number): Point => {
    const z = altitude(x, y),
      d = (y - 68) / 128
    return [
      w *
        ((narrow ? 0.51 : 0.722) +
          (x - 57) * (narrow ? 0.011 : 0.0087) * (1 + d * 0.45) +
          d * 0.13),
      h * (0.175 + (5594 - z) * 0.000193 + d * 0.55),
    ]
  }
  const img = document.createElement('canvas'),
    mesh = document.createElement('canvas')
  const W = (img.width = Math.round(Math.min(w, 560))),
    H = (img.height = Math.round((h * W) / w))
  const buff = img.getContext('2d')!,
    texture = buff.createImageData(W, H),
    pix = texture.data
  const xx = new Float32Array(W * H),
    yy = new Float32Array(W * H),
    zz = new Float32Array(W * H),
    live: number[] = []
  mesh.width = terrain.width
  mesh.height = terrain.height
  const m = mesh.getContext('2d')!
  m.scale(mesh.width / w, mesh.height / h)
  const V = (x: number, y: number) => {
    const [u, v] = project(x, y)
    return [(u * W) / w, (v * H) / h, x, y]
  }
  // Rasterize the mesh once. Each visible pixel retains its terrain position for picking and weather.
  function tri(a: number[], b: number[], c: number[]) {
    const i = b[0] - a[0],
      j = c[0] - a[0],
      k = b[1] - a[1],
      l = c[1] - a[1],
      det = i * l - j * k
    if (Math.abs(det) < 0.00001) return
    const left = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
      right = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0])))
    const top = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
      bottom = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])))
    for (let v = top; v <= bottom; v++)
      for (let u = left; u <= right; u++) {
        const rx = u - a[0],
          ry = v - a[1],
          q = (rx * l - ry * j) / det,
          r = (ry * i - rx * k) / det
        if (q < 0 || r < 0 || q + r > 1) continue
        const at = v * W + u
        xx[at] = a[2] + (b[2] - a[2]) * q + (c[2] - a[2]) * r
        yy[at] = a[3] + (b[3] - a[3]) * q + (c[3] - a[3]) * r
        zz[at] = altitude(xx[at], yy[at])
      }
  }
  for (let y = 0; y < 126; y += 2) {
    const upper = [],
      lower = []
    for (let x = 0; x <= 126; x += 2) {
      upper.push(V(x, y))
      lower.push(V(x, y + 2))
    }
    for (let i = 0; i < 63; i++) {
      tri(upper[i], upper[i + 1], lower[i])
      tri(lower[i], upper[i + 1], lower[i + 1])
    }
    m.globalCompositeOperation = 'destination-out'
    m.beginPath()
    for (const p of upper) m.lineTo((p[0] * w) / W, (p[1] * h) / H)
    m.lineTo(w * 2, h * 2)
    m.lineTo(-w, h * 2)
    m.closePath()
    m.fill()
    m.globalCompositeOperation = 'source-over'
    m.strokeStyle = paper
    m.lineWidth = 0.85
    m.beginPath()
    for (let j = 0; j < 63; j++) {
      const a = upper[j],
        b = upper[j + 1],
        c = lower[j]
      m.moveTo((a[0] * w) / W, (a[1] * h) / H)
      m.lineTo((b[0] * w) / W, (b[1] * h) / H)
      m.lineTo((c[0] * w) / W, (c[1] * h) / H)
      m.lineTo((a[0] * w) / W, (a[1] * h) / H)
    }
    m.stroke()
  }
  const ramp = document.createElement('canvas')
  ramp.width = 256
  ramp.height = 1
  const rc = ramp.getContext('2d')!,
    grad = rc.createLinearGradient(0, 0, 255, 0),
    probe = document.createElement('span')
  terrain.parentElement!.append(probe)
  ;['blue', 'cool', 'sea', 'sun', 'hot'].forEach((key, i) => {
    probe.style.color = 'var(--' + key + ')'
    grad.addColorStop(i / 4, getComputedStyle(probe).color)
  })
  probe.remove()
  rc.fillStyle = grad
  rc.fillRect(0, 0, 256, 1)
  const lut = rc.getImageData(0, 0, 256, 1).data
  for (let k = 0; k < zz.length; k++) if (zz[k] > 0) live.push(k)
  return { ...s, W, H, live, xx, yy, zz, buff, texture, pix, lut, img, mesh, project }
}
export type Scene = NonNullable<ReturnType<typeof makeScene>>
export function renderWeather(
  scene: Scene,
  center: Point,
  forecast: Forecast | null,
  minute: number,
  pin: HTMLButtonElement,
) {
  const { ctx: c, w, h, live, xx, yy, zz, buff, texture, pix, lut, img, mesh, project } = scene
  const at = forecast ? temperatureField(forecast, minute) : null
  if (at && forecast) {
    const [low, high] = forecast.scale
    const step = 255 / (high - low)
    for (const p of live) {
      const value = at(xx[p], yy[p], zz[p])
      const idx = 4 * clamp(Math.round((value - low) * step), 0, 255)
      pix[p * 4] = lut[idx]
      pix[p * 4 + 1] = lut[idx + 1]
      pix[p * 4 + 2] = lut[idx + 2]
      pix[p * 4 + 3] = Math.round(222 + 17 * Math.cos(value * 1.57))
    }
  } else {
    // Show monochrome relief without implying weather data while offline.
    for (const p of live) {
      pix[p * 4] = pix[p * 4 + 1] = pix[p * 4 + 2] = 128
      pix[p * 4 + 3] = Math.round(34 + (125 * (zz[p] - 1500)) / 4200)
    }
  }
  buff.putImageData(texture, 0, 0)
  c.clearRect(0, 0, w, h)
  c.globalAlpha = 0.95
  c.drawImage(img, 0, 0, w, h)
  c.globalAlpha = 0.52
  c.drawImage(mesh, 0, 0, w, h)
  c.globalAlpha = 1
  const [u, v] = project(...center),
    z = altitude(...center)
  pin.style.left = u + 'px'
  pin.style.top = v + c.canvas.offsetTop + 'px'
  const tip = pin.firstElementChild as HTMLElement,
    offset = clamp(u, 66, w - 66) - u
  tip.style.transform = 'translateX(' + offset + 'px)'
  tip.style.setProperty('--stem', 'calc(50% - ' + offset + 'px)')
  const label =
    Math.round(z).toLocaleString('en-US') +
    ' m' +
    (at ? ' · ' + at(...center, z).toFixed(1) + '°C' : '')
  if (tip.textContent !== label) tip.textContent = label
}

export function pick(scene: Scene, e: { clientX: number; clientY: number }): Point | undefined {
  const { W, H, live, xx, yy, w, h } = scene,
    r = scene.ctx.canvas.getBoundingClientRect()
  const X = (clamp(e.clientX - r.left, w < 621 ? 14 : w * 0.44, w - 12) * W) / w,
    Y = (clamp(e.clientY - r.top, 0, h - 97) * H) / h
  let best = Infinity,
    at = -1
  for (const p of live) {
    const u = p % W,
      v = Math.floor(p / W)
    if (v > ((h - 96) * H) / h || u < (w < 621 ? 0.04 : 0.44) * W) continue
    const d = (u - X) ** 2 + (v - Y) ** 2
    if (d < best) {
      best = d
      at = p
      if (d < 0.4) break
    }
  }
  if (at >= 0) return [clamp(xx[at], 1, 125), clamp(yy[at], 1, 125)]
}
