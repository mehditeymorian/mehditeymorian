import { contact, socials } from '../content/content'
import { altitude, clamp } from '../terrain/geo'

function nightSky() {
  let seed = 3816
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const art = []
  for (let i = 0; i < 180; i++) {
    const x = rand() * 1000,
      y = rand() * 300
    if ((x < 460 && y < 226) || (x > 810 && y < 102)) continue
    art.push(
      <circle
        key={'star' + i}
        cx={x}
        cy={y}
        r={0.3 + rand() ** 3 * 1.1}
        fill="currentColor"
        opacity={0.25 + rand() * 0.65}
      />,
    )
  }
  for (const [x, y, r] of [
    [712, 53, 4],
    [551, 104, 3],
    [943, 151, 4],
    [638, 144, 2],
  ])
    art.push(
      <path
        key={x}
        d={'M' + (x - r) + ' ' + y + 'h' + 2 * r + 'm-' + r + ' -' + r + 'v' + 2 * r}
        stroke="currentColor"
      />,
    )
  for (let row = 36; row < 128; row += 3) {
    let d = 'M-5 310'
    for (let i = -5; i <= 1006; i += 5) {
      const u = (i - 720) / 5.7 + 63
      const z = altitude(clamp(u, 0, 127), row)
      const y = 298 - (z - 2000) * 0.05 + (row - 64) * 0.57
      const v =
        u >= 0 && u <= 127
          ? y
          : y +
            (254 - y) * clamp(-u / 36, 0, 1) +
            Math.sin(i / 50 + row * 0.05) * 9 +
            Math.cos(i / 25) * 4
      d += 'L' + i + ' ' + v.toFixed(1)
    }

    art.push(
      <path
        key={row}
        d={d + 'L1006 310Z'}
        fill="var(--night)"
        stroke="currentColor"
        strokeOpacity={0.17 + (row - 36) * 0.004}
        strokeWidth=".92"
      />,
    )
  }
  return art
}
const landscape = nightSky()
export function Footer() {
  return (
    <footer className="mt-contact">
      <svg
        id="mt-night"
        aria-hidden="true"
        viewBox="0 0 1000 300"
        preserveAspectRatio="xMaxYMax slice"
      >
        {landscape}
      </svg>
      <div>
        <h2>Get in touch</h2>
        <p>{contact}</p>
        <div className="mt-links">
          {socials.map(({ label, href }) => (
            <a
              key={href}
              href={href}
              target={href.startsWith('mailto:') ? undefined : '_blank'}
              rel="noopener"
            >
              {label} ↗
            </a>
          ))}
        </div>
      </div>
      <a href="#top" className="jump">
        Back to top ↑
      </a>
    </footer>
  )
}
