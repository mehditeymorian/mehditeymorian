import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '../lib/motion'
import { camera, scrollProgress } from './camera'
import { makeScene, type Scene } from './mountain'

export function useCamera() {
  const track = useRef<HTMLElement>(null)
  const landing = useRef<HTMLDivElement>(null)
  const terrain = useRef<HTMLCanvasElement>(null)
  const reduced = usePrefersReducedMotion()
  const [progress, setProgress] = useState(0)
  const [visible, setVisible] = useState(true)
  const [scene, setScene] = useState<Scene>()

  useLayoutEffect(() => {
    const ridge = terrain.current!,
      wrapper = track.current!,
      end = landing.current!
    const scheme = window.matchMedia('(prefers-color-scheme: dark)')
    // Use the real page position for mouse, touch, keyboard and hash navigation.
    // No wheel interception. Once the sticky section ends the page scrolls normally.
    function measure() {
      setProgress(scrollProgress(-wrapper.getBoundingClientRect().top, end.offsetTop, reduced))
    }
    function resize() {
      setScene(makeScene(ridge))
      measure()
    }
    const sizes = new ResizeObserver(resize)
    sizes.observe(ridge)
    sizes.observe(wrapper)
    const intersection = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    intersection.observe(ridge)
    scheme.addEventListener('change', resize)
    window.addEventListener('scroll', measure, { passive: true })
    measure()
    return () => {
      sizes.disconnect()
      intersection.disconnect()
      scheme.removeEventListener('change', resize)
      window.removeEventListener('scroll', measure)
    }
  }, [reduced])

  const view = useMemo(() => scene && camera(scene.w, scene.h, progress), [scene, progress])
  function travel() {
    const target = progress < 0.55 ? landing : track
    target.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' })
  }
  return { track, landing, terrain, progress, scene, view, visible, travel }
}
