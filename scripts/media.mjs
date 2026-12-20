#!/usr/bin/env node
/**
 * Optional media generation tool (not needed to build the site).
 *
 * Generates:
 *  - Branded 1200×630 JPEG Open Graph cards for every page in src/assets/img/og/
 *  - 800px-wide WebP responsive variants for the app screenshots
 *
 * Requires playwright-core and a local Chromium/Edge/Chrome browser, resolved
 * the same way as scripts/qa.mjs. Run with: npm run media
 */
import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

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

const config = JSON.parse(await readFile(path.join(ROOT, 'site.config.json'), 'utf8'))
const release = JSON.parse(await readFile(path.join(ROOT, 'release.json'), 'utf8'))
const siteOrigin = config.siteUrl.replace(/\/$/, '')
const siteHost = new URL(config.siteUrl).hostname

const decode = (value = '') =>
  value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&nbsp;', ' ')
const plain = (value = '') => decode(String(value).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()

const fontSpace = (await readFile(path.join(ROOT, 'src/assets/fonts/space-grotesk-latin.woff2'))).toString('base64')
const fontInter = (await readFile(path.join(ROOT, 'src/assets/fonts/inter-latin.woff2'))).toString('base64')
const markSvg = await readFile(path.join(ROOT, 'src/assets/img/brand/atlasgit-mark.svg'), 'utf8')

const EYEBROWS = {
  index: 'Git history, mapped clearly',
  features: 'Field guide to every feature',
  screenshots: 'Real captures · zero mockups',
  download: 'Free · Open source · MIT',
  guide: 'User guide',
  compare: 'Compare your options',
  changelog: 'Release notes',
  faq: 'Frequently asked questions',
  about: 'About the project',
  contact: 'Contact',
  privacy: 'Privacy policy',
  cookies: 'Cookies & storage',
  terms: 'Terms of use',
  accessibility: 'Accessibility',
  press: 'Press & media kit',
}

function fitTitleLength(text) {
  if (text.length <= 22) return 76
  if (text.length <= 34) return 66
  if (text.length <= 48) return 56
  if (text.length <= 66) return 48
  return 41
}

function cardHtml({ eyebrow, headline, summary }) {
  const safe = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const titleSize = fitTitleLength(headline)
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  @font-face { font-family: "Space Grotesk"; font-weight: 300 700; font-style: normal; src: url(data:font/woff2;base64,${fontSpace}) format("woff2"); }
  @font-face { font-family: "Inter"; font-weight: 100 900; font-style: normal; src: url(data:font/woff2;base64,${fontInter}) format("woff2"); }
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body {
    font-family: "Inter", system-ui, sans-serif;
    color: #edf7f3;
    background:
      radial-gradient(60% 75% at 84% 24%, rgba(53, 194, 161, 0.24), transparent 62%),
      radial-gradient(48% 70% at 6% 100%, rgba(240, 168, 90, 0.16), transparent 64%),
      radial-gradient(42% 60% at 96% 100%, rgba(69, 194, 161, 0.1), transparent 65%),
      linear-gradient(135deg, #07100e 0%, #0e1b18 52%, #07100e 100%);
    position: relative;
  }
  .grid {
    position: absolute; inset: 0;
    background-image: radial-gradient(rgba(69, 194, 161, 0.16) 1px, transparent 1.4px);
    background-size: 30px 30px;
    mask-image: linear-gradient(100deg, #000 0%, transparent 68%);
    opacity: 0.6;
  }
  .orb {
    position: absolute; right: -76px; top: 40px; width: 500px; height: 500px;
  }
  .orb svg { width: 100%; height: 100%; display: block; }
  .frame {
    position: relative; z-index: 2;
    width: 100%; height: 100%;
    padding: 56px 64px 48px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 16px; }
  .brand__mark {
    width: 54px; height: 54px; border-radius: 16px; padding: 9px;
    background: linear-gradient(145deg, rgba(53, 194, 161, 0.22), rgba(240, 168, 90, 0.1));
    border: 1px solid rgba(69, 240, 214, 0.32);
    display: flex; align-items: center; justify-content: center;
  }
  .brand__mark svg { width: 100%; height: 100%; }
  .brand__name { font-family: "Space Grotesk", sans-serif; font-size: 31px; font-weight: 700; letter-spacing: -0.035em; }
  .brand__meta { font-family: ui-monospace, "Cascadia Code", monospace; font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; color: #8aada3; margin-top: 2px; }
  .body { max-width: 790px; }
  .eyebrow {
    display: inline-flex; align-items: center; gap: 10px;
    padding: 8px 15px; border-radius: 999px;
    border: 1px solid rgba(69, 240, 214, 0.28);
    background: rgba(53, 194, 161, 0.12);
    color: #9ff2e2; font-family: ui-monospace, "Cascadia Code", monospace;
    font-size: 14px; letter-spacing: 0.09em; text-transform: uppercase;
    margin-bottom: 24px;
  }
  .eyebrow i { width: 8px; height: 8px; border-radius: 50%; background: #35c2a1; box-shadow: 0 0 14px #35c2a1; display: inline-block; }
  h1 {
    margin: 0; font-family: "Space Grotesk", sans-serif; font-weight: 700;
    font-size: ${titleSize}px; line-height: 1.02; letter-spacing: -0.045em;
    color: #edf7f3;
  }
  h1 em { font-style: normal; background: linear-gradient(96deg, #45f0d6, #35c2a1 55%, #ffca6e); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .summary { margin: 20px 0 0; color: #a9c8bd; font-size: 20px; line-height: 1.5; max-width: 700px; }
  .foot { display: flex; align-items: center; justify-content: space-between; gap: 20px; }
  .pills { display: flex; flex-wrap: wrap; gap: 10px; }
  .pill {
    padding: 8px 14px; border-radius: 999px; border: 1px solid rgba(69, 194, 161, 0.24);
    background: rgba(255, 255, 255, 0.045); color: #cfe9df;
    font-size: 15px; font-weight: 600;
  }
  .url { font-family: ui-monospace, "Cascadia Code", monospace; font-size: 15px; color: #7fa89a; letter-spacing: 0.03em; }
  .wave { position: absolute; left: 0; right: 0; bottom: 0; height: 140px; opacity: 0.7; }
</style>
</head>
<body>
  <div class="grid"></div>
  <div class="orb" aria-hidden="true">
    <svg viewBox="0 0 500 500" fill="none">
      <defs>
        <radialGradient id="halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#35c2a1" stop-opacity=".34"/>
          <stop offset=".55" stop-color="#f0a85a" stop-opacity=".12"/>
          <stop offset="1" stop-color="#f0a85a" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="ring" x1="60" y1="30" x2="440" y2="470" gradientUnits="userSpaceOnUse">
          <stop stop-color="#45f0d6"/><stop offset=".55" stop-color="#35c2a1"/><stop offset="1" stop-color="#ffca6e"/>
        </linearGradient>
      </defs>
      <circle cx="250" cy="250" r="230" fill="url(#halo)"/>
      <circle cx="250" cy="250" r="212" stroke="url(#ring)" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="3 13"/>
      <circle cx="250" cy="250" r="178" stroke="url(#ring)" stroke-opacity=".55" stroke-width="1.6" stroke-dasharray="120 34 20 34"/>
      <circle cx="250" cy="250" r="142" stroke="#8fe9d8" stroke-opacity=".18" stroke-width="1.2"/>
      <circle cx="250" cy="250" r="94" fill="#0e1b18" fill-opacity=".78" stroke="url(#ring)" stroke-width="2.2"/>
      <path d="M50 288c54-30 102-30 150-6s102 28 154 2 92-28 122-8" stroke="#35c2a1" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/>
      <path d="M34 336c60-28 112-28 164-2s108 24 158 0 96-26 130-8" stroke="#f0a85a" stroke-opacity=".22" stroke-width="2" stroke-linecap="round"/>
      <circle cx="250" cy="38" r="5" fill="#45f0d6"/>
      <circle cx="438" cy="250" r="4.4" fill="#ffca6e"/>
      <circle cx="62" cy="250" r="4.4" fill="#f0a85a"/>
      <circle cx="386" cy="398" r="4" fill="#ffca6e"/>
    </svg>
  </div>
  <div class="frame">
    <div class="brand">
      <span class="brand__mark">${markSvg}</span>
      <span><div class="brand__name">AtlasGit</div><div class="brand__meta">Open source · MIT</div></span>
    </div>
    <div class="body">
      <div class="eyebrow"><i></i>${safe(eyebrow)}</div>
      <h1>${safe(headline)}</h1>
      <p class="summary">${safe(summary)}</p>
    </div>
    <div class="foot">
      <div class="pills"><span class="pill">Local-first</span><span class="pill">0 AtlasGit telemetry</span><span class="pill">Works offline</span><span class="pill">No account</span></div>
      <span class="url">${safe(siteHost)}</span>
    </div>
  </div>
</body>
</html>`
}

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

// ---------------------------------------------------------------------------
// Open Graph cards
// ---------------------------------------------------------------------------
const ogDir = path.join(ROOT, 'src/assets/img/og')
await mkdir(ogDir, { recursive: true })
const pageFiles = (await readdir(path.join(ROOT, 'src/pages'))).filter((file) => file.endsWith('.html')).sort()
const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
const cardPage = await context.newPage()
let cards = 0

for (const file of pageFiles) {
  const slug = file.replace(/\.html$/, '')
  if (slug === '404') continue
  const raw = await readFile(path.join(ROOT, 'src/pages', file), 'utf8')
  const fm = raw.match(/<!--\s*(\{[\s\S]*?\})\s*-->/)
  const meta = fm ? JSON.parse(fm[1]) : {}
  const h1Match = raw.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
  let headline = plain(h1Match ? h1Match[1] : meta.title || config.siteName)
  if (!headline || headline === 'AtlasGit' || slug === 'index') headline = 'Every branch, mapped clearly.'
  if (slug === 'screenshots') headline = 'Twelve captures. Zero mockups.'
  const description = plain(meta.description || config.description)
  const firstSentence = description.split(/(?<=[.!?])\s/)[0] || description
  let summary = firstSentence
  if (summary.length > 132) {
    summary = `${summary.slice(0, 132).replace(/\s+\S*$/, '').replace(/[,;:.\s]+$/, '')}…`
  }
  const eyebrow = EYEBROWS[slug] || config.tagline
  await cardPage.setContent(cardHtml({ eyebrow, headline, summary }), { waitUntil: 'load' })
  await cardPage.evaluate(() => document.fonts.ready)
  await cardPage.waitForTimeout(120)
  await cardPage.screenshot({ path: path.join(ogDir, `${slug}.jpg`), type: 'jpeg', quality: 86 })
  cards += 1
}
await context.close()

// ---------------------------------------------------------------------------
// 800px-wide responsive screenshot variants (WebP)
// ---------------------------------------------------------------------------
const shotDir = path.join(ROOT, 'src/assets/img/screenshots')
const shots = (await readdir(shotDir)).filter((file) => file.endsWith('.webp') && !file.endsWith('-800.webp')).sort()
const mediaContext = await browser.newContext({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 1 })
const mediaPage = await mediaContext.newPage()
let variants = 0
for (const file of shots) {
  const buffer = await readFile(path.join(shotDir, file))
  const dataUrl = await mediaPage.evaluate(async (base64) => {
    const img = new Image()
    img.src = `data:image/webp;base64,${base64}`
    await img.decode()
    const width = Math.min(800, img.naturalWidth)
    const height = Math.round((img.naturalHeight * width) / img.naturalWidth)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, width, height)
    return canvas.toDataURL('image/webp', 0.82)
  }, buffer.toString('base64'))
  const out = Buffer.from(dataUrl.split(',')[1], 'base64')
  await writeFile(path.join(shotDir, file.replace(/\.webp$/, '-800.webp')), out)
  variants += 1
}
await mediaContext.close()
await browser.close()

console.log(`Generated ${cards} Open Graph cards in src/assets/img/og/ and ${variants} responsive screenshot variants.`)
