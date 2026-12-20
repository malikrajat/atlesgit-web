#!/usr/bin/env node
/**
 * Full-site visual + interaction QA for the AtlasGit website.
 * Requires playwright-core and a local Chromium/Edge browser.
 * Set PLAYWRIGHT_CORE_PATH if playwright-core is not resolvable from this repo.
 */
import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { startServer } from './serve.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const CANDIDATES = [
  process.env.PLAYWRIGHT_CORE_PATH,
  'playwright-core',
].filter((candidate) => candidate && (candidate === 'playwright-core' || existsSync(candidate)))
let chromium = null
for (const candidate of CANDIDATES) {
  try {
    if (candidate === 'playwright-core') {
      ;({ chromium } = require(candidate))
    } else {
      ;({ chromium } = createRequire(candidate)('playwright-core'))
    }
    break
  } catch {
    /* try next */
  }
}
if (!chromium) {
  console.error('playwright-core not found. Install it or set PLAYWRIGHT_CORE_PATH to a package.json that resolves playwright-core.')
  process.exit(2)
}

const browsers = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].filter(Boolean)
const executablePath = browsers.find((candidate) => existsSync(candidate))
if (!executablePath) {
  console.error('No Edge/Chrome executable found. Set BROWSER_PATH.')
  process.exit(2)
}

const port = Number(process.env.QA_PORT || 4199)
const server = startServer(port)
const base = `http://127.0.0.1:${port}`
const outDir = path.join(ROOT, '.qa', 'screens')
await mkdir(outDir, { recursive: true })

const PAGES = [
  'index.html',
  'features.html',
  'screenshots.html',
  'download.html',
  'guide.html',
  'compare.html',
  'changelog.html',
  'faq.html',
  'about.html',
  'contact.html',
  'press.html',
  'privacy.html',
  'cookies.html',
  'terms.html',
  'accessibility.html',
  '404.html',
]

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

const failures = []
const report = { desktop: [], mobile: [], interactions: {}, errors: [] }
const fail = (scope, message) => failures.push(`${scope}: ${message}`)

async function scrollThrough(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  // Coarse pass loads lazy images and gives the reveal observer plenty of chances to fire.
  for (let y = 0; y < height; y += 800) {
    await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y)
    await page.waitForTimeout(45)
  }
  // Softer than scrolling once: a slow software-rendered browser can delay
  // IntersectionObserver callbacks, so step through remaining reveals with a
  // little breathing room until every reveal has received its state.
  for (let pass = 0; pass < 140; pass += 1) {
    const moved = await page.evaluate(() => {
      const el = document.querySelector('.reveal:not(.in)')
      if (!el) return false
      el.scrollIntoView({ block: 'center', behavior: 'instant' })
      return true
    })
    if (!moved) break
    await page.waitForTimeout(120)
  }
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
  await page.waitForTimeout(160)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(260)
}

async function settle(page) {
  await page.waitForTimeout(420)
}

// ---------------------------------------------------------------------------
// Desktop pages
// ---------------------------------------------------------------------------
for (const file of PAGES) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  const errors = []
  const failed = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  page.on('requestfailed', (request) => {
    if (!/favicon/.test(request.url())) failed.push(`${request.url()} — ${request.failure()?.errorText || ''}`)
  })
  const response = await page.goto(`${base}/${file === 'index.html' ? '' : file.replace(/\.html$/, '')}`, { waitUntil: 'domcontentloaded' })
  if (!response || (response.status() !== 200 && !(file === '404.html' && response.status() === 404))) {
    fail(file, `unexpected HTTP status ${response?.status()}`)
  }
  await settle(page)
  await scrollThrough(page)
  const metrics = await page.evaluate(() => ({
    title: document.title,
    h1: document.querySelector('h1')?.textContent.trim().replace(/\s+/g, ' '),
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    brokenImages: [...document.images].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.getAttribute('src')),
    hiddenReveals: [...document.querySelectorAll('.reveal')].filter((el) => !el.classList.contains('in')).length,
    navCurrent: document.querySelector('.primary-nav [aria-current="page"]')?.textContent.trim() || null,
    jsonLd: document.querySelectorAll('script[type="application/ld+json"]').length,
    bodyClass: document.body.className,
    ambient: document.querySelector('[data-ambient]')?.dataset.ambientState || null,
  }))
  if (metrics.ambient !== 'running') fail(file, `ambient background is not running on desktop (${metrics.ambient})`)
  if (metrics.overflowX) fail(file, 'horizontal overflow at 1440px')
  if (metrics.brokenImages.length) fail(file, `broken images: ${metrics.brokenImages.join(', ')}`)
  if (metrics.hiddenReveals) fail(file, `${metrics.hiddenReveals} reveal elements stayed hidden after scrolling`)
  if (errors.length) fail(file, `console errors: ${errors.join(' | ')}`)
  if (failed.length) fail(file, `failed requests: ${failed.join(' | ')}`)
  const name = file.replace(/\.html$/, '')
  await page.screenshot({ path: path.join(outDir, `desktop-${name}.png`) })
  if (file === 'index.html' || file === 'features.html' || file === 'screenshots.html' || file === 'download.html') {
    await page.screenshot({ path: path.join(outDir, `desktop-${name}-full.png`), fullPage: true, timeout: 120000 })
  }
  report.desktop.push({ file, metrics, errors, failed })
  await context.close()
}

// ---------------------------------------------------------------------------
// Mobile pages
// ---------------------------------------------------------------------------
for (const file of ['index.html', 'features.html', 'screenshots.html', 'download.html', 'guide.html', 'compare.html', 'faq.html', 'about.html', 'contact.html', 'press.html', 'changelog.html']) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  const errors = []
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  await page.goto(`${base}/${file === 'index.html' ? '' : file.replace(/\.html$/, '')}`, { waitUntil: 'domcontentloaded' })
  await settle(page)
  await scrollThrough(page)
  const metrics = await page.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    brokenImages: [...document.images].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.getAttribute('src')),
    hiddenReveals: [...document.querySelectorAll('.reveal')].filter((el) => !el.classList.contains('in')).length,
    navToggleVisible: getComputedStyle(document.querySelector('.nav-toggle')).display !== 'none',
    ambient: document.querySelector('[data-ambient]')?.dataset.ambientState || null,
  }))
  if (metrics.ambient !== 'running') fail(`mobile ${file}`, `ambient background is not running (${metrics.ambient})`)
  if (metrics.overflowX) {
    const offenders = await page.evaluate(() => {
      const vw = window.innerWidth
      return [...document.querySelectorAll('body *')].filter((el) => {
        const r = el.getBoundingClientRect()
        return r.width > 0 && (r.right > vw + 1 || r.left < -1) && getComputedStyle(el).position !== 'fixed'
      }).slice(0, 8).map((el) => `${el.tagName}.${el.className}`.slice(0, 80))
    })
    fail(`mobile ${file}`, `horizontal overflow: ${offenders.join(', ')}`)
  }
  if (metrics.brokenImages.length) fail(`mobile ${file}`, `broken images: ${metrics.brokenImages.join(', ')}`)
  if (metrics.hiddenReveals) fail(`mobile ${file}`, `${metrics.hiddenReveals} reveal elements stayed hidden`)
  if (!metrics.navToggleVisible) fail(`mobile ${file}`, 'nav toggle is not visible')
  if (errors.length) fail(`mobile ${file}`, `console errors: ${errors.join(' | ')}`)
  const name = file.replace(/\.html$/, '')
  await page.screenshot({ path: path.join(outDir, `mobile-${name}.png`) })
  if (file === 'index.html') {
    await page.screenshot({ path: path.join(outDir, `mobile-${name}-full.png`), fullPage: true, timeout: 120000 })
  }
  report.mobile.push({ file, metrics, errors })
  await context.close()
}

// ---------------------------------------------------------------------------
// Interactive checks
// ---------------------------------------------------------------------------
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 1 })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base }).catch(() => {})
  const page = await context.newPage()
  const errors = []
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  const check = (name, condition, detail = '') => {
    report.interactions[name] = Boolean(condition)
    if (!condition) fail('interaction', `${name} failed ${detail}`)
  }

  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' })
  await settle(page)
  await page.waitForTimeout(800)

  const heroState = await page.evaluate(() => ({
    webgl: !document.querySelector('.hero').classList.contains('no-webgl'),
    canvas: (() => { const c = document.querySelector('#water-canvas'); return c ? { w: c.width, h: c.height } : null })(),
    motion: document.documentElement.dataset.motion || 'on',
  }))
  check('water-webgl-active', heroState.webgl, JSON.stringify(heroState))
  check('water-canvas-sized', heroState.canvas && heroState.canvas.w > 100 && heroState.canvas.h > 100, JSON.stringify(heroState))

  const ambientState = await page.evaluate(() => {
    const stage = document.querySelector('[data-ambient]')
    const canvas = document.querySelector('[data-ambient-canvas]')
    const style = stage ? getComputedStyle(stage) : null
    return {
      present: Boolean(stage && canvas),
      active: Boolean(stage && canvas) && !stage.classList.contains('no-webgl') && stage.dataset.ambientState === 'running',
      canvas: canvas ? { w: canvas.width, h: canvas.height } : null,
      fixed: style?.position === 'fixed',
      pointerEvents: style?.pointerEvents,
      zIndex: style?.zIndex,
      mainZ: getComputedStyle(document.querySelector('main')).zIndex,
      hidden: stage?.getAttribute('aria-hidden'),
    }
  })
  check('ambient-site-wide-layer', ambientState.present && ambientState.active && ambientState.fixed && ambientState.pointerEvents === 'none' && ambientState.zIndex === '0' && ambientState.mainZ === '1' && ambientState.hidden === 'true', JSON.stringify(ambientState))
  check('ambient-canvas-sized', ambientState.canvas && ambientState.canvas.w > 100 && ambientState.canvas.h > 100, JSON.stringify(ambientState))

  const ambientStats = await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => {
          const canvas = document.querySelector('[data-ambient-canvas]')
          const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
          if (!gl) return resolve({ gl: false })
          const w = 64
          const h = 36
          const data = new Uint8Array(w * h * 4)
          gl.readPixels(Math.floor(canvas.width / 2) - w / 2, Math.floor(canvas.height / 2) - h / 2, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
          let min = 255
          let max = 0
          for (let i = 0; i < data.length; i += 4) {
            min = Math.min(min, data[i + 1])
            max = Math.max(max, data[i + 1])
          }
          resolve({ gl: true, greenMin: min, greenMax: max })
        })
      }),
  )
  check('ambient-shader-rendering', ambientStats.gl && ambientStats.greenMax - ambientStats.greenMin > 4, JSON.stringify(ambientStats))

  await page.locator('.orb').click()
  await page.waitForTimeout(200)
  check('orb-click-ripple-class', await page.locator('[data-orb-cluster]').evaluate((el) => el.classList.contains('is-rippling')))
  await page.waitForTimeout(350)
  await page.screenshot({ path: path.join(outDir, 'home-ripple-click.png') })
  // Read pixels inside a frame callback, after the water loop has rendered but before compositing.
  const canvasStats = await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const canvas = document.querySelector('#water-canvas')
            const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
            if (!gl) return resolve({ gl: false })
            const w = 64
            const h = 36
            const data = new Uint8Array(w * h * 4)
            gl.readPixels(Math.floor(canvas.width / 2) - w / 2, Math.floor(canvas.height / 2) - h / 2, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
            let min = 255
            let max = 0
            for (let i = 0; i < data.length; i += 4) {
              min = Math.min(min, data[i + 1])
              max = Math.max(max, data[i + 1])
            }
            resolve({ gl: true, greenMin: min, greenMax: max })
          })
        })
      }),
  )
  check('water-shader-rendering', canvasStats.gl && canvasStats.greenMax - canvasStats.greenMin > 12, JSON.stringify(canvasStats))

  // Hero background click also ripples around the orb.
  await page.waitForTimeout(1700)
  const heroPoint = await page.evaluate(() => {
    const hero = document.querySelector('.hero')
    const rect = hero.getBoundingClientRect()
    const probes = [
      [0.04, 0.75],
      [0.5, 0.97],
      [0.04, 0.5],
      [0.96, 0.55],
      [0.5, 0.12],
    ]
    for (const [fx, fy] of probes) {
      const x = Math.round(rect.left + rect.width * fx)
      const y = Math.round(rect.top + rect.height * fy)
      const el = document.elementFromPoint(x, y)
      if (el && hero.contains(el) && !el.closest('a, button, input, select, textarea, summary, [role="tab"]')) return { x, y }
    }
    return null
  })
  if (heroPoint) await page.mouse.click(heroPoint.x, heroPoint.y)
  await page.waitForTimeout(160)
  check('hero-background-click-ripple', Boolean(heroPoint) && (await page.locator('[data-orb-cluster]').evaluate((el) => el.classList.contains('is-rippling'))), JSON.stringify(heroPoint))

  // Motion toggle
  await page.locator('.hero .motion-pill').click()
  check('motion-pause-sets-attribute', await page.evaluate(() => document.documentElement.dataset.motion === 'off'))
  check('motion-pause-label', (await page.locator('.hero [data-motion-label]').textContent()) === 'Play motion')
  check('motion-pause-stored', await page.evaluate(() => localStorage.getItem('atlasgit-motion') === 'off'))
  check('motion-pause-ambient', await page.evaluate(() => document.querySelector('[data-ambient]').dataset.ambientState === 'paused'))
  await page.locator('.hero .motion-pill').click()
  check('motion-resume-clears-attribute', await page.evaluate(() => !document.documentElement.dataset.motion && localStorage.getItem('atlasgit-motion') === 'on'))
  check('motion-resume-label', (await page.locator('.hero [data-motion-label]').textContent()) === 'Pause motion')
  check('motion-resume-ambient', await page.evaluate(() => document.querySelector('[data-ambient]').dataset.ambientState === 'running'))

  // Announcement dismiss
  await page.locator('[data-announcement-close]').click()
  check('announcement-dismissed', await page.evaluate(() => document.documentElement.classList.contains('announcement-dismissed') && getComputedStyle(document.getElementById('announcement')).display === 'none'))

  // Download dropdown
  await page.locator('[data-download-toggle]').click()
  check('download-menu-opens', await page.locator('[data-download-menu-panel]').isVisible())
  check('download-menu-assets', (await page.locator('[data-download-menu-panel] a').count()) === 5)
  await page.keyboard.press('Escape')
  check('download-menu-escape-closes', !(await page.locator('[data-download-menu-panel]').isVisible()))

  // Showcase tabs
  await page.locator('#showcase-tab-merge').scrollIntoViewIfNeeded()
  await page.locator('#showcase-tab-merge').click()
  check('showcase-merge-tab', (await page.locator('#showcase-tab-merge').getAttribute('aria-selected')) === 'true' && await page.locator('#showcase-panel-merge').isVisible() && !(await page.locator('#showcase-panel-graph').isVisible()))
  await page.locator('#showcase-tab-merge').focus()
  await page.keyboard.press('ArrowRight')
  check('showcase-keyboard-tabs', (await page.locator('#showcase-tab-ai').getAttribute('aria-selected')) === 'true' && await page.locator('#showcase-panel-ai').isVisible())
  const aiImageOk = await page
    .waitForFunction(() => {
      const img = document.querySelector('#showcase-panel-ai img')
      return Boolean(img && img.complete && img.naturalWidth > 0)
    }, null, { timeout: 6000 })
    .then(() => true)
    .catch(() => false)
  check('showcase-image-loaded', aiImageOk)
  await page.locator('#showcase-tab-agents').click()
  check('showcase-agents-tab', await page.locator('#showcase-panel-agents').isVisible())

  // Atlas AI tabs + Do it preview
  await page.locator('#atlas-ai-tab-ask').scrollIntoViewIfNeeded()
  await page.locator('#atlas-ai-tab-ask').click()
  check('atlas-ai-ask-tab', await page.locator('#atlas-ai-panel-ask').isVisible() && !(await page.locator('#atlas-ai-panel-lifecycle').isVisible()))
  await page.locator('#atlas-ai-tab-doit').click()
  check('atlas-ai-doit-tab', await page.locator('#atlas-ai-panel-doit').isVisible())
  await page.locator('[data-demo-run]').click()
  check('atlas-ai-doit-run', await page.locator('#atlas-ai-panel-doit [data-plan-steps] li.is-done').count() === 3 && await page.locator('[data-demo-run]').isDisabled())

  // Conflict Studio lab
  const lab = page.locator('[data-conflict-lab]')
  await lab.scrollIntoViewIfNeeded()
  check('lab-initial', (await lab.locator('[data-lab-output] .code-line').count()) === 11 && await lab.locator('[data-lab-apply]').isDisabled())
  await lab.locator('[data-lab-suggest]').click()
  check('lab-suggestion', (await lab.locator('[data-lab-output] .code-line').count()) === 6 && await lab.locator('[data-lab-output] .is-added').count() === 6 && !(await lab.locator('[data-lab-apply]').isDisabled()) && (await lab.locator('[data-lab-status]').getAttribute('data-state')) === 'ready')
  await lab.locator('[data-conflict-choice="current"]').click()
  check('lab-current-choice', (await lab.locator('[data-lab-output] .code-line').count()) === 5 && (await lab.locator('[data-lab-hint]').textContent()).includes('Current (main)'))
  await lab.locator('[data-lab-apply]').click()
  check('lab-apply-complete', await lab.locator('[data-lab-toast]').isVisible() && (await lab.locator('[data-lab-status]').getAttribute('data-state')) === 'done' && await lab.locator('[data-conflict-choice="incoming"]').isDisabled())
  await page.screenshot({ path: path.join(outDir, 'home-lab-complete.png'), clip: await lab.boundingBox() })
  await lab.locator('[data-lab-reset]').click()
  check('lab-reset', (await lab.locator('[data-lab-output] .code-line').count()) === 11 && await lab.locator('[data-lab-apply]').isDisabled() && !(await lab.locator('[data-lab-toast]').isVisible()) && (await lab.locator('[data-conflict-choice="base"]').isEnabled()))

  // Copy primary checksum
  const copyButton = page.locator('.copy-btn').first()
  await copyButton.scrollIntoViewIfNeeded()
  await copyButton.click()
  await page.waitForTimeout(180)
  const copiedLabel = await copyButton.textContent()
  const clipboard = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''))
  check('copy-checksum-button', copiedLabel.includes('Copied') && /^[0-9A-F]{64}$/.test(clipboard.trim()), `${copiedLabel} / ${clipboard.slice(0, 12)}`)

  // FAQ opens/closes
  const secondFaq = page.locator('#faq .faq-item').nth(1)
  const wasOpen = await secondFaq.evaluate((el) => el.open)
  await secondFaq.locator('summary').click()
  check('faq-accordion-toggle', (await secondFaq.evaluate((el) => el.open)) !== wasOpen)

  // Mobile nav toggle on small viewport
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(200)
  await page.locator('.nav-toggle').click()
  check('mobile-nav-opens', await page.locator('#mobile-nav').isVisible())
  await page.keyboard.press('Escape')
  check('mobile-nav-escape-closes', !(await page.locator('#mobile-nav').isVisible()))

  check('home-interactions-no-console-errors', errors.length === 0, errors.join(' | '))
  await context.close()
}

// Screenshots page: filter + lightbox
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } })
  const page = await context.newPage()
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(e.message))
  const check = (name, condition, detail = '') => {
    report.interactions[name] = Boolean(condition)
    if (!condition) fail('interaction', `${name} failed ${detail}`)
  }
  await page.goto(`${base}/screenshots`, { waitUntil: 'domcontentloaded' })
  await settle(page)
  check('gallery-all-visible', (await page.locator('.gallery-cell:not([hidden])').count()) === 12)
  await page.locator('[data-gallery-filter="merge"]').click()
  check('gallery-filter-merge', (await page.locator('.gallery-cell:not([hidden])').count()) === 3 && (await page.locator('[data-gallery-count]').textContent()).includes('3 of 12'))
  await page.locator('[data-gallery-filter="ai"]').click()
  check('gallery-filter-ai', (await page.locator('.gallery-cell:not([hidden])').count()) === 4)
  await page.locator('[data-gallery-filter="agents"]').click()
  check('gallery-filter-agents', (await page.locator('.gallery-cell:not([hidden])').count()) === 1)
  await page.locator('[data-gallery-filter="all"]').click()
  await page.locator('[data-lightbox]').first().click()
  await page.waitForTimeout(200)
  check('lightbox-opens', await page.evaluate(() => document.getElementById('lightbox').open))
  check('lightbox-counter-1', (await page.locator('[data-lightbox-counter]').textContent()) === '1 / 12')
  await page.locator('[data-lightbox-next]').click()
  check('lightbox-next', (await page.locator('[data-lightbox-counter]').textContent()) === '2 / 12')
  await page.keyboard.press('ArrowRight')
  check('lightbox-keyboard-next', (await page.locator('[data-lightbox-counter]').textContent()) === '3 / 12')
  const lbImageOk = await page
    .waitForFunction(() => {
      const img = document.querySelector('[data-lightbox-img]')
      return Boolean(img && img.complete && img.naturalWidth > 0)
    }, null, { timeout: 6000 })
    .then(() => true)
    .catch(() => false)
  check('lightbox-image-loaded', lbImageOk)
  await page.screenshot({ path: path.join(outDir, 'gallery-lightbox.png') })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)
  check('lightbox-escape-closes', await page.evaluate(() => !document.getElementById('lightbox').open && document.documentElement.style.overflow === ''), JSON.stringify(await page.evaluate(() => ({ open: document.getElementById('lightbox').open, overflow: document.documentElement.style.overflow }))))
  check('gallery-no-console-errors', errors.length === 0, errors.join(' | '))
  await context.close()
}

// Contact form copy message
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base }).catch(() => {})
  const page = await context.newPage()
  const check = (name, condition, detail = '') => {
    report.interactions[name] = Boolean(condition)
    if (!condition) fail('interaction', `${name} failed ${detail}`)
  }
  await page.goto(`${base}/contact`, { waitUntil: 'domcontentloaded' })
  await settle(page)
  await page.locator('#contact-name').fill('Ada Lovelace')
  await page.locator('#contact-email').fill('ada@example.com')
  await page.locator('#contact-subject').fill('AtlasGit question')
  await page.locator('#contact-message').fill('Hello from the automated QA run.')
  await page.locator('[data-copy-message]').click()
  await page.waitForTimeout(150)
  const status = (await page.locator('[data-toast]').textContent()).toLowerCase()
  const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''))
  check('contact-copy-message', status.includes('copied') && clip.includes('Hello from the automated QA run.') && clip.includes('To: contact@rajatmalik.dev'), status)
  await page.locator('#contact-name').fill('Ada Lovelace')
  await page.locator('#contact-email').fill('ada@example.com')
  await page.locator('#contact-phone').fill('+1 555 123 4567')
  await page.locator('[data-copy-message]').click()
  await page.waitForTimeout(150)
  const clipWithPhone = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''))
  check('contact-phone-included', clipWithPhone.includes('Phone: +1 555 123 4567'), clipWithPhone.slice(0, 160))
  const action = await page.locator('[data-contact-form]').getAttribute('action')
  check('contact-form-web3forms-action', action === 'https://api.web3forms.com/submit', action || '')
  const accessKey = await page.locator('[data-contact-form] [name="access_key"]').getAttribute('value')
  check('contact-form-access-key', accessKey === '9a1fcf18-a3db-48f4-8831-b7cd614f0ab6', accessKey ? 'present' : 'missing')
  await context.close()
}

// Reduced motion default
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' })
  await settle(page)
  const check = (name, condition, detail = '') => {
    report.interactions[name] = Boolean(condition)
    if (!condition) fail('interaction', `${name} failed ${detail}`)
  }
  check('reduced-motion-defaults-off', await page.evaluate(() => document.documentElement.dataset.motion === 'off'))
  check('reduced-motion-ambient-paused', await page.evaluate(() => document.querySelector('[data-ambient]').dataset.ambientState === 'paused'))
  check('reduced-motion-label-play', (await page.locator('.hero [data-motion-label]').textContent()) === 'Play motion')
  await page.locator('.hero .motion-pill').click()
  check('reduced-motion-can-enable', await page.evaluate(() => !document.documentElement.dataset.motion && localStorage.getItem('atlasgit-motion') === 'on'))
  check('reduced-motion-ambient-can-enable', await page.evaluate(() => document.querySelector('[data-ambient]').dataset.ambientState === 'running'))
  await context.close()
}

await browser.close()
server.close()

report.failures = failures
await writeFile(path.join(ROOT, '.qa', 'qa-report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8')
if (failures.length) {
  console.error(`QA failed with ${failures.length} issue(s):`)
  for (const failure of failures) console.error(` - ${failure}`)
  process.exit(1)
}
console.log(JSON.stringify({ pagesDesktop: report.desktop.length, pagesMobile: report.mobile.length, interactions: report.interactions, failures }, null, 2))
