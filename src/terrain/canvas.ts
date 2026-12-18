export function prepare(canvas: HTMLCanvasElement) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  const q = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(w * q)
  canvas.height = Math.round(h * q)
  const ctx = canvas.getContext('2d')!
  ctx.scale(q, q)
  const color = (key: string) => 'var(--' + key + ')'
  const probe = document.createElement('span')
  canvas.parentElement!.append(probe)
  function resolve(k: string) {
    probe.style.color = color(k)
    return getComputedStyle(probe).color
  }
  const colors = ['mint', 'seam', 'marker', 'map', 'paper'].map(resolve)
  probe.remove()
  return { ctx, w, h, colors }
}
