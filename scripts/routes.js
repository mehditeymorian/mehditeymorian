import { copyFileSync, mkdirSync } from 'node:fs'

// GitHub Pages serves the same static entry for these existing inbound links.
for (const path of ['cv', 'work']) {
  mkdirSync('dist/' + path, { recursive: true })
  copyFileSync('dist/index.html', 'dist/' + path + '/index.html')
}
copyFileSync('dist/index.html', 'dist/404.html')
