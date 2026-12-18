import { latLngToCell, cellToBoundary, polygonToCells } from 'h3-js'
import grid from './damavand.json'

// Mapzen Terrarium tile 11/1320/804, sampled every other pixel (meters).
// https://registry.opendata.aws/terrain-tiles/
export { grid }
export type Point = [number, number]
export const summit: Point = [57, 68]
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(x, b))
export function altitude(x: number, y: number) {
  const i = Math.min(126, Math.floor(x)),
    j = Math.min(126, Math.floor(y)),
    u = x - i,
    v = y - j
  return (
    (grid[j][i] * (1 - u) + grid[j][i + 1] * u) * (1 - v) +
    (grid[j + 1][i] * (1 - u) + grid[j + 1][i + 1] * u) * v
  )
}

export function coordinates([x, y]: Point): Point {
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (804 + y / 128)) / 2048))) * 180) / Math.PI
  return [lat, ((1320 + x / 128) * 360) / 2048 - 180]
}
export function tilePoint([lat, lon]: Point): Point {
  return [
    128 * (((lon + 180) * 2048) / 360 - 1320),
    128 * (1024 * (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) - 804),
  ]
}

const outline: Point[] = [
  [30, 70],
  [36, 54],
  [52, 45],
  [76, 52],
  [87, 66],
  [74, 79],
  [63, 88],
  [43, 82],
]
export function areaAt(point: Point, size = 1): Point[] {
  return outline.map(([x, y]) => [
    point[0] + (x - summit[0]) * size,
    point[1] + (y - summit[1]) * size,
  ])
}
export function selection(center: Point, area: Point[], resolution: number) {
  const location = coordinates(center)
  return {
    location,
    cell: latLngToCell(...location, resolution),
    cells: polygonToCells(area.map(coordinates), resolution),
  }
}
export function boundary(id: string) {
  return cellToBoundary(id).map(tilePoint)
}
