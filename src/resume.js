const resume = document.querySelector('#resume')
const find = (selector) => resume.querySelector(selector)
const ascent = find('.ascent'),
  mode = find('.mode-button')
const previous = find('.previous'),
  next = find('.next'),
  play = find('.play')
const route = find('.travelled'),
  markers = find('.waypoints')
const mountain = document.querySelector('.range img').cloneNode()
mountain.removeAttribute('fetchpriority')
// A small undistorted window preserves the original sun on taller displays.
const sunDetail = mountain.cloneNode()
sunDetail.className = 'sun-detail'
find('.map-frame').prepend(mountain, sunDetail)

// Coordinates are relative to the full illustration, before the mobile crop.
// Each approach is a pair of cubic curves ending at the next pin.
const stops = [
  {
    x: 411,
    y: 857,
    side: 'start',
    year: '2018',
    period: '2018 – 2021',
    title: 'Mobile Developer',
    copy: 'I built mobile apps while studying computer engineering.',
    extra: 'BSc in Computer Engineering, 2018 – 2023',
  },
  {
    x: 553,
    y: 785,
    side: 'east',
    year: 'Apr 2021',
    period: 'April – September 2021',
    title: 'Backend Developer Intern',
    copy: 'I worked on the backend of an e-commerce platform.',
    via: 'C443 812 479 853 497 821 S531 816 553 785',
  },
  {
    x: 478,
    y: 691,
    side: 'west',
    year: 'Oct 2021',
    period: 'October 2021 – October 2022',
    title: 'Junior Software Engineer',
    copy: 'I worked on the infrastructure behind real-time messaging.',
    via: 'C583 747 512 760 526 733 S472 728 478 691',
  },
  {
    x: 651,
    y: 613,
    side: 'east',
    year: 'Nov 2022',
    period: 'November 2022 – January 2024',
    title: 'Software Engineer',
    copy: 'I developed backend features for a commuter ride-sharing app.',
    via: 'C482 657 556 691 570 658 S630 649 651 613',
  },
  {
    x: 566,
    y: 532,
    side: 'west',
    year: 'Sep 2023',
    period: 'September 2023 – September 2026',
    title: 'MSc in Software Engineering',
    copy: 'I studied cloud computing alongside my work as an engineer.',
    via: 'C672 577 609 602 619 577 S563 562 566 532',
  },
  {
    x: 758,
    y: 455,
    side: 'east',
    year: 'Feb 2024',
    period: 'February 2024 – September 2026',
    title: 'Software Engineer',
    copy: 'I helped build and run the backend for long-distance rides.',
    via: 'C571 507 642 531 673 495 S732 499 758 455',
  },
  {
    x: 674,
    y: 363,
    side: 'research',
    year: 'Sep 2024',
    period: 'September 2024 – September 2026',
    title: 'Graduate Researcher',
    copy: 'I researched how cloud services could adapt to changes in demand.',
    via: 'C783 416 714 430 724 403 S674 402 674 363',
  },
  {
    x: 785,
    y: 233,
    side: 'east',
    year: 'Now',
    period: 'September 2026 – Present',
    title: 'Senior Software Engineer',
    copy: 'I lead the design and delivery of backend systems for a ride-hailing platform.',
    via: 'C677 337 747 362 735 315 S777 291 785 233',
  },
]
const summit = stops.length - 1
let current = summit,
  timer = null,
  progress = []

const pins = stops.map((s, i) => {
  const pin = document.createElement('button')
  pin.type = 'button'
  pin.className = 'stop ' + s.side
  pin.style.setProperty('--x', s.x / 10 + '%')
  pin.style.setProperty('--y', s.y / 10 + '%')
  pin.setAttribute('aria-label', s.period + ', ' + s.title)
  pin.title = s.title + ' · ' + s.period
  pin.innerHTML = '<span class="bead"></span><span class="year">' + s.year + '</span>'
  if (i === summit)
    pin.insertAdjacentHTML(
      'beforeend',
      '<svg class="flag" viewBox="0 0 29 38" aria-hidden="true"><path d="M2 36V2" stroke="#193852" stroke-width="2.5" stroke-linecap="round"/><path d="M3 2Q10 0 16 4T28 5L22 11l5 8Q20 21 15 17T3 16Z" fill="#d55a21" stroke="#fff4e3" stroke-width="1"/></svg>',
    )
  pin.onclick = () => choose(i)
  markers.appendChild(pin)
  return pin
})
// Measure in screen pixels so the stream ends at the correct pin after a resize.
const track = find('.track')
function fitTrail() {
  if (!resume.open) return
  const w = track.clientWidth || 1000,
    h = track.clientHeight || 1000
  track.setAttribute('viewBox', '0 0 ' + w + ' ' + h)
  let d = 'M' + (stops[0].x * w) / 1000 + ' ' + (stops[0].y * h) / 1000
  const lengths = stops.map((s, i) => {
    let n = 0
    if (i) d += ' ' + s.via.replace(/[0-9]+/g, (coord) => String((+coord * (n++ % 2 ? h : w)) / 1000))
    route.setAttribute('d', d)
    return route.getTotalLength ? route.getTotalLength() : i
  })
  progress = lengths.map((length, i) => (lengths[summit] > 0 ? length / lengths[summit] : i / summit))
  pins.forEach((pin, i) => pin.style.setProperty('--delay', Math.max(0, progress[i] * 2.45 - 0.1) + 's'))
  find('.underlay').setAttribute('d', d)
  find('.trail-ahead').setAttribute('d', d)
  route.style.strokeDashoffset = String(1 - progress[current])
}
if (window.ResizeObserver) new ResizeObserver(fitTrail).observe(track)
else window.addEventListener('resize', fitTrail)

function showStop(i) {
  current = i
  const s = stops[i]
  find('.period').textContent = s.period
  find('#stop-title').textContent = s.title
  find('#stop-copy').textContent = s.copy
  find('#stop-extra').textContent = s.extra || ''
  find('#stop-extra').hidden = !s.extra
  find('.position').textContent = i + 1 + ' of ' + stops.length
  previous.disabled = i === 0
  next.disabled = i === summit
  if (progress.length) route.style.strokeDashoffset = String(1 - progress[i])
  pins.forEach((pin, j) => {
    pin.classList.toggle('passed', j <= i)
    if (i === j) pin.setAttribute('aria-current', 'step')
    else pin.removeAttribute('aria-current')
    pin.tabIndex = i === j ? 0 : -1
  })
}
function pauseTour() {
  clearInterval(timer)
  timer = null
  play.setAttribute('aria-pressed', 'false')
  play.querySelector('span').textContent = 'Play timeline'
}
function choose(i) {
  pauseTour()
  ascent.classList.remove('arriving')
  showStop(Math.max(0, Math.min(summit, i)))
}
previous.onclick = () => choose(current - 1)
next.onclick = () => choose(current + 1)
play.onclick = () => {
  if (timer !== null) {
    pauseTour()
    return
  }
  ascent.classList.remove('arriving')
  if (current === summit) showStop(0)
  play.setAttribute('aria-pressed', 'true')
  play.querySelector('span').textContent = 'Pause'
  timer = setInterval(() => {
    showStop(current + 1)
    if (current === summit) pauseTour()
  }, 7500)
}
resume.addEventListener('keydown', (event) => {
  if (
    resume.classList.contains('corporate') ||
    transition?.closing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  )
    return
  const target = {
    ArrowLeft: current - 1,
    ArrowDown: current - 1,
    ArrowRight: current + 1,
    ArrowUp: current + 1,
    Home: 0,
    End: summit,
  }[event.key]
  if (typeof target !== 'number') return
  event.preventDefault()
  choose(target)
  if (markers.contains(event.target)) pins[current].focus({ preventScroll: true })
})
const scene = find('.scene')
const sheet = find('.resume-sheet')
const listScroll = find('.list-scroll')
const homeImage = document.querySelector('.range img')
const mapFrame = find('.map-frame')
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
let transition = null
function setMode(trail) {
  pauseTour()
  ascent.classList.remove('arriving')
  resume.classList.toggle('corporate', !trail)
  scene.inert = !trail
  sheet.inert = trail
  scene.setAttribute('aria-hidden', String(!trail))
  sheet.setAttribute('aria-hidden', String(trail))
  mode.setAttribute('aria-controls', trail ? 'corporate-list' : 'career-map')
  mode.querySelector('span').textContent = trail ? 'Corporate View' : 'Mountain View'
  if (!trail) listScroll.scrollTop = 0
}
mode.onclick = () => {
  if (transition?.closing) return
  finishTransition()
  setMode(resume.classList.contains('corporate'))
  fitTrail()
}

// Keep the same mountain in view as its frame changes from the hero to the résumé.
function finishTransition() {
  const running = transition
  if (!running) return
  transition = null
  for (const a of running.animations) a.cancel()
  resume.classList.remove('moving')
  if (running.closing && resume.open) resume.close()
}
function moveScene(closing) {
  if (transition) {
    if (transition.closing === closing) return
    transition.closing = closing
    transition.animations.forEach((a) => a.reverse())
    return
  }
  if (reduceMotion() || !resume.animate) {
    if (closing) resume.close()
    return
  }
  const home = homeImage.getBoundingClientRect(),
    map = mapFrame.getBoundingClientRect()
  const shared =
    home.height > 0 &&
    map.height > 0 &&
    home.width > 0 &&
    map.width > 0 &&
    home.bottom > 0 &&
    home.top < innerHeight &&
    map.bottom > 0 &&
    map.top < innerHeight
  const transform = shared
    ? 'translate(' +
      (home.left - map.left) +
      'px,' +
      (home.top - map.top) +
      'px) scale(' +
      home.width / map.width +
      ',' +
      home.height / map.height +
      ')'
    : 'translateY(16px)'
  const running = (transition = { closing, animations: [] })
  const duration = shared ? (closing ? 510 : 650) : 350
  resume.classList.add('moving')
  function animate(element, keyframes) {
    const animation = element.animate(keyframes, {
      duration,
      direction: closing ? 'reverse' : 'normal',
      fill: 'both',
      easing: 'cubic-bezier(.36,0,.2,1)',
    })
    running.animations.push(animation)
    return animation
  }
  const fade = animate(resume, [{ opacity: 0 }, { opacity: 1, offset: shared ? 0.45 : 1 }])
  animate(mapFrame, [{ transform }, { transform: 'none' }])
  for (const element of [find('.dialog-head'), find('.chapter'), track, markers]) {
    animate(element, [{ opacity: 0 }, { opacity: 0, offset: 0.46 }, { opacity: 1 }])
  }
  if (resume.classList.contains('corporate')) {
    animate(sheet, [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 }])
  }
  fade.onfinish = () => {
    if (transition === running) finishTransition()
  }
}
function closeResume() {
  if (!resume.open) return
  pauseTour()
  moveScene(true)
}
window.addEventListener('resize', finishTransition)
document.querySelectorAll('[data-cv]').forEach(
  (button) =>
    (button.onclick = () => {
      if (resume.open) return
      setMode(true)
      showStop(summit)
      resume.showModal()
      scene.scrollTop = 0
      fitTrail()
      moveScene(false)
      ascent.classList.add('arriving')
    }),
)
resume.addEventListener('cancel', (event) => {
  event.preventDefault()
  closeResume()
})
resume.addEventListener('close', () => {
  if (resume.open) return
  finishTransition()
  pauseTour()
  ascent.classList.remove('arriving')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pauseTour()
    finishTransition()
  }
})
find('.close').onclick = closeResume

// Preserve bookmarks to the earlier standalone CV page.
if (/^\/cv\/?$/.test(location.pathname)) {
  history.replaceState(null, '', '/')
  document.querySelector('[data-cv]').click()
}
