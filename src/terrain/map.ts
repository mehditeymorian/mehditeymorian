import { boundary, selection, type Point } from './geo'
import type { Camera } from './camera'

// H3 cell boundaries are computed only when the selection or resolution changes.
export function makeOverlay(point: Point, area: Point[], resolution: number, custom: boolean) {
  const { location, cell, cells } = selection(point, area, resolution)
  return {
    location,
    cell,
    resolution,
    polygons: cells.map(boundary),
    outline: custom ? area : null,
  }
}

export type Overlay = ReturnType<typeof makeOverlay>

export function drawOverlay(
  ctx: CanvasRenderingContext2D,
  view: Camera,
  overlay: Overlay,
  ink: string,
  paper: string,
) {
  const { project, gridOpacity } = view
  if (!gridOpacity) return
  ctx.save()
  ctx.beginPath()
  for (const polygon of overlay.polygons) {
    polygon.forEach(([x, y], i) => {
      const [u, v] = project(x, y)
      if (i === 0) ctx.moveTo(u, v)
      else ctx.lineTo(u, v)
    })
    ctx.closePath()
  }
  ctx.fillStyle = paper
  ctx.globalAlpha = 0.19 * gridOpacity
  ctx.fill()
  ctx.strokeStyle = ink
  ctx.globalAlpha = 0.74 * gridOpacity
  ctx.lineWidth = overlay.resolution === 9 ? 1 : 1.55
  ctx.stroke()
  if (overlay.outline) {
    ctx.beginPath()
    for (const p of overlay.outline) ctx.lineTo(...project(...p))
    ctx.closePath()
    ctx.setLineDash([5, 4])
    ctx.lineWidth = 2
    ctx.stroke()
  }
  ctx.restore()
}
