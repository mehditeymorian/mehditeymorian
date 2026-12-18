import { describe, it, expect } from 'vitest'
import { areaAt, altitude, coordinates, tilePoint, summit, selection, type Point } from './geo'
describe('Damavand and the H3 viewer', () => {
  it('round-trips the terrain projection to map coordinates', () => {
    const [lat, lon] = coordinates(summit)
    expect(lat).toBeCloseTo(35.9558, 4)
    expect(lon).toBeCloseTo(52.1095, 4)
    expect(altitude(...summit)).toBe(5594)
    const [x, y] = tilePoint([lat, lon])
    expect(x).toBeCloseTo(summit[0])
    expect(y).toBeCloseTo(summit[1])
  })
  it('changes grid density and the cell under the point', () => {
    const area = areaAt(summit)
    const results = [7, 8, 9].map((level) => selection(summit, area, level))
    expect(results[2].cell).toEqual('892cf325bc3ffff')
    expect(results[2].cells).toHaveLength(219)
    for (const result of results) expect(result.cells).toContain(result.cell)
    expect(results[0].cells.length).toBeLessThan(results[1].cells.length)
    expect(results[1].cells.length).toBeLessThan(results[2].cells.length)
    const moved: Point = [82, 80]
    const next = selection(moved, areaAt(moved), 9)
    expect(next.cell).not.toEqual(results[2].cell)
    expect(next.cells).toContain(next.cell)
    expect(selection(moved, areaAt(moved, 0.5), 9).cells.length).toBeLessThan(next.cells.length)
  })
})
