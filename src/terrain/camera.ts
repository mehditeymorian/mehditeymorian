import { altitude, clamp, summit, type Point } from './geo'

export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function ease(value: number) {
  const t = clamp(value, 0, 1)
  return t * t * (3 - 2 * t)
}

export function scrollProgress(distance: number, travel: number, reduced: boolean) {
  const progress = clamp(distance / Math.max(1, travel), 0, 1)
  return reduced ? Number(progress >= 0.5) : progress
}

export const summitHeight = altitude(...summit)

// Orthographic camera anchored to the summit. The final scale covers all
// four corners of the viewport, including tall phones and wide displays.
export function camera(w: number, h: number, progress: number) {
  const mobile = w <= 620
  const t = ease(progress)
  const angle = (mix(8, 90, t) * Math.PI) / 180
  const side = Math.max(w * 0.01225, h * (mobile ? 0.0125 : 0.019))
  const overhead = Math.max(w * 0.00955, h * (mobile ? 0.00835 : 0.00905))
  const scale = mix(side, overhead, t) * (1 + 0.095 * Math.sin(Math.PI * t))
  const cx = w * mix(mobile ? 0.56 : 0.668, mobile ? 0.5 : 0.532, t)
  const cy = h * mix(mobile ? clamp(320 / h, 0.46, 0.55) : 0.31, mobile ? 0.56 : 0.5, t)
  // Limit vertical exaggeration on very wide screens so the flanks
  // remain visible at the edges even in landscape orientation.
  const vertical = mix(Math.min(side, h * 0.021), overhead, t) * (1 + 0.095 * Math.sin(Math.PI * t))
  const depth = vertical * Math.sin(angle)
  const lift = (Math.cos(angle) * vertical * (mobile ? 1.38 : 1.55)) / 124
  const project = (x: number, y: number): Point => [
    cx + (x - summit[0]) * scale,
    cy +
      (y - summit[1]) * depth +
      (summitHeight - altitude(clamp(x, 0, 127), clamp(y, 0, 127))) * lift,
  ]
  return {
    w,
    h,
    cx,
    cy,
    scale,
    depth,
    lift,
    project,
    t,
    gridOpacity: ease((progress - 0.65) / 0.35),
  }
}
export type Camera = ReturnType<typeof camera>

// Invert the horizontal projection, then search the column from the front
// so a click on a ridge never picks a hidden point on its far slope.
export function pick(view: Camera, px: number, py: number): Point {
  const { cx, cy, depth, scale, project, w, h, t } = view
  const x = clamp(summit[0] + (clamp(px, 14, w - 14) - cx) / scale, 0, 127)
  const target = clamp(py, Math.min(116, h * 0.26), h - 24)
  if (t === 1) return [x, clamp(summit[1] + (target - cy) / depth, 0, 127)]
  let best = Infinity,
    nearest = summit[1]
  for (let j = 127; j > 0; j--) {
    const front = project(x, j)[1],
      back = project(x, j - 1)[1]
    if (front < back) continue
    if (target >= back && target <= front) return [x, j - 1 + (target - back) / (front - back || 1)]
    if (Math.abs(target - back) < best) {
      best = Math.abs(target - back)
      nearest = j - 1
    }
  }
  return [x, nearest]
}
