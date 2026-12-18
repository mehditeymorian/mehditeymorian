import { describe, expect, it } from 'vitest'
import { camera, pick, scrollProgress } from './camera'
import { summit } from './geo'

describe('Damavand scroll camera', () => {
  it('clamps native scrolling to the two views and respects reduced motion', () => {
    expect([-20, 0, 40, 100, 500].map((y) => scrollProgress(y, 100, false))).toEqual([
      0, 0, 0.4, 1, 1,
    ])
    expect([0, 49, 50, 100].map((y) => scrollProgress(y, 100, true))).toEqual([0, 0, 1, 1])
  })

  it.each([
    [320, 580],
    [390, 844],
    [768, 1024],
    [1440, 900],
    [2560, 1080],
  ])('covers the width and fills the overhead view at %i × %i', (w, h) => {
    for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
      const view = camera(w, h, progress)
      expect(view.project(0, 0)[0]).toBeLessThan(0)
      expect(view.project(127, 127)[0]).toBeGreaterThan(w)
      const [x, y] = pick(view, ...view.project(...summit))
      expect(x).toBeCloseTo(summit[0])
      expect(y).toBeCloseTo(summit[1])
    }
    const map = camera(w, h, 1)
    expect(map.project(0, 0)[1]).toBeLessThan(0)
    expect(map.project(127, 127)[1]).toBeGreaterThan(h)
    expect(map.gridOpacity).toBe(1)
    expect(camera(w, h, 0).gridOpacity).toBe(0)
    const [x, y] = pick(map, ...map.project(67, 74))
    expect(x).toBeCloseTo(67)
    expect(y).toBeCloseTo(74)
  })
})
