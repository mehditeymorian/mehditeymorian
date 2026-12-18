export function prepare(canvas: HTMLCanvasElement) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  const ratio = Math.min(window.devicePixelRatio || 1, 1.8, 1800 / Math.max(w, h))
  canvas.width = Math.round(w * ratio)
  canvas.height = Math.round(h * ratio)
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  const img = document.createElement('canvas')
  const density = Math.min(1.4, 1024 / w, Math.sqrt(650000 / (w * h)))
  img.width = Math.max(256, Math.round(w * density))
  img.height = Math.round(h * density)
  const off = img.getContext('2d')!
  const texture = off.createImageData(img.width, img.height)
  const probe = document.createElement('i')
  canvas.parentElement!.append(probe)
  function color(key: string) {
    probe.style.color = 'var(--' + key + ')'
    return getComputedStyle(probe).color
  }
  const ramp = off.createLinearGradient(0, 0, 256, 0)
  ;['blue', 'cool', 'sea', 'sun', 'hot'].forEach((key, i) => ramp.addColorStop(i / 4, color(key)))
  off.fillStyle = ramp
  off.fillRect(0, 0, 256, 1)
  const lut = off.getImageData(0, 0, 256, 1).data
  const paper = color('paper'),
    ink = color('ink')
  probe.remove()
  return {
    ctx,
    w,
    h,
    img,
    off,
    texture,
    lut,
    paper,
    ink,
    night: matchMedia('(prefers-color-scheme: dark)').matches,
  }
}
