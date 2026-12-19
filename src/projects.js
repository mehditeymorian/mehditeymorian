const terrain = document.querySelector('#terrain'),
  cells = document.querySelector('#cells')
function draw(target, tag, attrs) {
  const shape = document.createElementNS('http://www.w3.org/2000/svg', tag)
  Object.entries(attrs).forEach(([key, value]) => shape.setAttribute(key, value))
  target.appendChild(shape)
}
for (const [x, y, angle] of [
  [15, 18, -27],
  [339, 177, -35],
]) {
  for (let i = 0; i < 26; i++) {
    const r = 9 + i * 6.2,
      points = []
    for (let j = 0; j <= 140; j++) {
      const a = (j * Math.PI) / 70,
        b =
          r *
          (1 +
            0.12 * Math.sin(3 * a + r / 65) +
            0.076 * Math.cos(5 * a + 0.5) +
            0.028 * Math.sin(9 * a + r / 31) +
            0.009 * Math.sin(17 * a))
      points.push((1.37 * b * Math.cos(a)).toFixed(1) + ',' + (0.81 * b * Math.sin(a)).toFixed(1))
    }
    draw(terrain, 'polyline', {
      points: points.join(' '),
      transform: 'translate(' + x + ' ' + y + ') rotate(' + angle + ')',
      opacity: i % 5 === 0 ? 0.37 : 0.21,
      'stroke-width': i % 5 === 0 ? 1 : 0.7,
    })
  }
}
for (let q = -4; q <= 4; q++)
  for (let r = -3; r <= 3; r++) {
    const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r))
    if (d > 3) continue
    const x = 180 + q * 34 + r * 17,
      y = 90 + 29.445 * r
    const pts = Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3
      return (x + 19.63 * Math.sin(a)).toFixed(1) + ',' + (y + 19.63 * Math.cos(a)).toFixed(1)
    })
    draw(cells, 'polygon', {
      points: pts.join(' '),
      fill: d === 0 ? '#f3a761' : d === 1 ? '#afcfe1' : 'none',
      opacity: [1, 0.94, 0.46, 0.17][d],
      'stroke-width': d < 2 ? 1.5 : 1,
    })
  }
draw(cells, 'circle', { cx: 180, cy: 90, r: 4.4, fill: 'currentColor' })
