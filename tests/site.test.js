import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { build } from 'vite'

const { output } = await build({ logLevel: 'error', build: { write: false, modulePreload: false } })
const html = output.find((a) => a.fileName === 'index.html').source
const js = output.find((a) => a.type === 'chunk' && a.isEntry).code
function load(path = '/') {
  const { window } = new JSDOM(html, {
    url: 'https://mehditeymorian.ir' + path,
    runScripts: 'outside-only',
  })
  const { document } = window
  const $ = (s) => document.querySelector(s)
  const all = (s) => Array.from(document.querySelectorAll(s))
  let tick
  window.setInterval = (fn) => {
    tick = fn
    return 1
  }
  window.clearInterval = () => {
    tick = null
  }
  const dialog = $('dialog')
  dialog.showModal = () => {
    dialog.open = true
  }
  dialog.close = () => {
    dialog.open = false
    dialog.dispatchEvent(new window.Event('close'))
  }
  let scrolled
  window.Element.prototype.scrollIntoView = function () {
    scrolled = this.id
  }
  window.eval(js)
  return { $, all, dialog, window, step: () => tick(), playing: () => !!tick, scrolled }
}

test('renders approved content and locally hosted assets', () => {
  const { $, all } = load()
  assert.equal($('h1').textContent.trim(), 'Mehdi Teymorian')
  assert.equal(all('#about p').length, 3)
  assert.equal($('meta[name=robots]'), null)
  for (const image of all('img')) assert(existsSync('public' + image.getAttribute('src')))
  assert.equal($('.portrait').getAttribute('src'), '/images/portrait.jpeg')
  assert.deepEqual(
    all('.project').map((a) => a.href),
    [
      'https://mehditeymorian.github.io/h3viewer/',
      'https://cutaway.codes/',
      'https://mehditeymorian.github.io/system-design-atlas/',
    ],
  )
  for (const link of all('[href^="#"]')) assert($(link.getAttribute('href')))
  assert.equal(all('#cells polygon').length, 37)
  $('.theme').click()
  assert($('html').classList.contains('night'))
  $('.theme').click()
  assert(!$('html').classList.contains('night'))
  const blocklist = 'src/content/forbidden.local.json'
  if (existsSync(blocklist)) {
    for (const term of JSON.parse(readFileSync(blocklist, 'utf8')).terms)
      assert(!(html + js).toLowerCase().includes(term.toLowerCase()), 'Blocked term in build')
  }
})

test('both résumé buttons open the same accessible, reversible timeline', () => {
  const { $, all, dialog, window, playing, step } = load()
  assert.equal(all('.stop').length, 8)
  assert.equal(all('[data-cv]').length, 2)
  for (const button of all('[data-cv]')) {
    button.click()
    assert(dialog.open)
    assert($('.resume-sheet').inert)
    assert.equal($('.position').textContent, '8 of 8')
    for (const [index, pin] of all('.stop').entries()) {
      pin.click()
      assert.equal($('.stop[aria-current="step"]'), pin)
      assert.equal(all('.passed').length, index + 1)
      assert.equal($('#stop-copy').textContent.split('.').length, 2)
    }
    $('.play').click()
    assert(playing())
    step()
    assert.equal($('.position').textContent, '2 of 8')
    $('.mode-button').click()
    assert(!playing())
    assert($('.scene').inert)
    assert(!$('.resume-sheet').inert)
    assert.equal(all('.cv article').length, 8)
    $('.mode-button').click()
    assert.equal($('.position').textContent, '2 of 8')
    dialog.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'End' }))
    assert($('.next').disabled)
    $('.previous').click()
    assert.equal($('.position').textContent, '7 of 8')
    $('.close').click()
    assert(!dialog.open)
  }
})

test('old work and CV links land on the matching sections', () => {
  assert(load('/cv/').dialog.open)
  for (const path of ['/work/', '/#work']) assert.equal(load(path).scrolled, 'projects')
})
