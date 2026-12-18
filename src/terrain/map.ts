import { prepare } from './canvas'
import { boundary, selection, grid, clamp, type Point } from './geo'
// Cache shaded relief and elevation contours until size or appearance changes.
export function backdrop(map: HTMLCanvasElement) {
  const s = prepare(map)
  if (!s) return
  const {
    w,
    h,
    colors: [mint],
  } = s
  const scale = Math.max(w / 126, h / 126),
    x0 = w / 2 - 63 * scale,
    y0 = h / 2 - 63 * scale

  const background = document.createElement('canvas')
  background.width = background.height = Math.ceil((127 * scale * map.width) / w)
  const c = background.getContext('2d')!
  c.scale(background.width / 127, background.height / 127)
  const g = grid
  for (let y = 0; y < 127; y++)
    for (let x = 0; x < 127; x++) {
      const z = g[y][x],
        dx = g[y][x + 1] - z,
        dy = g[y + 1][x] - z
      c.fillStyle = mint
      c.globalAlpha = Math.min(
        0.25,
        Math.max(0, 0.042 + (dx + dy) * 0.00085 + (z - 1800) * 0.000019),
      )
      c.fillRect(x, y, 1.05, 1.05)
    }
  for (let z = 1700; z < 5600; z += 80) {
    c.beginPath()
    c.strokeStyle = mint
    c.globalAlpha = z % 400 === 100 ? 0.32 : 0.151
    c.lineWidth = (z % 400 === 100 ? 1 : 0.62) / scale
    for (let y = 0; y < 127; y++)
      for (let x = 0; x < 127; x++) {
        const a = g[y][x],
          b = g[y][x + 1],
          d = g[y + 1][x],
          e = g[y + 1][x + 1]
        if (z < Math.min(a, b, d, e) || z >= Math.max(a, b, d, e)) continue
        let move = true
        function put(u: number, v: number) {
          if (move) c.moveTo(u, v)
          else c.lineTo(u, v)
          move = !move
        }
        if (a > z != b > z) put(x + (z - a) / (b - a), y)
        if (b > z != e > z) put(x + 1, y + (z - b) / (e - b))
        if (e > z != d > z) put(x + (z - d) / (e - d), y + 1)
        if (d > z != a > z) put(x, y + (z - a) / (d - a))
      }
    c.stroke()
  }
  return { ...s, scale, x0, y0, background, paths: new Map<string, Path2D>() }
}

type Frame = NonNullable<ReturnType<typeof backdrop>>
export function paint(frame: Frame, center: Point, area: Point[], level: number) {
  const {
    ctx: c,
    w,
    h,
    scale,
    colors: [mint, , marker, , paper],
    background,
  } = frame
  const x0 = (frame.x0 = clamp(w / 2 - 63 * scale, w - 127 * scale, 0))
  const y0 = (frame.y0 = clamp(h / 2 - (center[1] * 0.83 + 63 * 0.17) * scale, h - 127 * scale, 0))

  c.clearRect(0, 0, w, h)
  c.drawImage(background, x0, y0, 127 * scale, 127 * scale)
  c.save()
  c.translate(x0, y0)
  c.scale(scale, scale)

  const { location, cell, cells } = selection(center, area, level)
  function hexagon(id: string) {
    const cached = frame.paths.get(id)
    if (cached) return cached
    const path = new Path2D()
    for (const point of boundary(id)) path.lineTo(...point)
    path.closePath()
    frame.paths.set(id, path)
    return path
  }
  const shapes = new Path2D()
  for (const id of cells) shapes.addPath(hexagon(id))
  c.fillStyle = mint
  c.globalAlpha = 0.38
  c.fill(shapes)
  c.globalAlpha = 0.94
  c.lineWidth = 0.85 / scale
  c.strokeStyle = mint
  c.stroke(shapes)
  c.beginPath()
  area.forEach((p) => c.lineTo(...p))
  c.closePath()
  c.strokeStyle = marker
  c.lineWidth = 1.6 / scale
  c.setLineDash([4 / scale, 3 / scale])
  c.stroke()
  c.setLineDash([])

  c.fillStyle = marker
  c.globalAlpha = 0.75
  c.fill(hexagon(cell))
  c.restore()
  const px = center[0] * scale + x0,
    py = center[1] * scale + y0
  c.beginPath()
  c.moveTo(px, py - 6)
  c.lineTo(px + 5, py + 4)
  c.lineTo(px - 5, py + 4)
  c.closePath()
  c.fillStyle = marker
  c.fill()
  c.strokeStyle = paper
  c.lineWidth = 1.25
  c.stroke()

  return { location, cell, count: cells.length }
}
export function position(frame: Frame, e: PointerEvent): Point {
  const rect = frame.ctx.canvas.getBoundingClientRect()
  return [
    clamp((e.clientX - rect.left - frame.x0) / frame.scale, 0, 127),
    clamp((e.clientY - rect.top - frame.y0) / frame.scale, 0, 127),
  ]
}
