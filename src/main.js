import './projects.js'
import './resume.js'

const theme = document.querySelector('.theme')
theme.onclick = () => {
  const night = document.documentElement.classList.toggle('night')
  document.querySelector('meta[name="theme-color"]').content = night ? '#162942' : '#fcf4e7'
  theme.title = night ? 'Use light theme' : 'Use dark theme'
  theme.setAttribute('aria-label', theme.title)
}

if (/^\/work\/?$/.test(location.pathname) || location.hash === '#work') {
  history.replaceState(null, '', '/#projects')
  document.querySelector('#projects').scrollIntoView({ behavior: 'instant' })
}
