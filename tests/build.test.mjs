import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BANNED_DIST_PATTERNS, BANNED_REPO_PATTERNS, scanText } from '../scripts/guard.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const config = JSON.parse(await readFile(path.join(ROOT, 'site.config.json'), 'utf8'))
const releaseConfig = JSON.parse(await readFile(path.join(ROOT, 'release.json'), 'utf8'))
const RETIRED_LANE_SLUG = ['graph', 'workspace'].join('-')
const RETIRED_TREE_SLUG = ['workspace', 'wip'].join('-')
let release = null
let pages = []
let htmlByPage = new Map()

before(async () => {
  execFileSync(process.execPath, ['build.mjs'], { cwd: ROOT, stdio: 'pipe' })
  pages = (await readdir(DIST)).filter((file) => file.endsWith('.html')).sort()
  for (const page of pages) htmlByPage.set(page, await readFile(path.join(DIST, page), 'utf8'))
  const site = JSON.parse(await readFile(path.join(DIST, 'site.json'), 'utf8'))
  const windows = site.downloads.find((asset) => asset.id === 'windows') || site.downloads[0]
  release = {
    assets: site.downloads,
    installer: {
      directAssetUrl: windows.url,
      sha256: windows.sha256,
      size: windows.size,
      license: config.license,
    },
  }
})

async function walkTextFiles(dir, base = '') {
  const found = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${entry.name}` : entry.name
    if (entry.isDirectory()) found.push(...(await walkTextFiles(path.join(dir, entry.name), rel)))
    else if (/\.(?:html|md|txt|json|xml|webmanifest|css|js|svg)$/i.test(entry.name)) found.push(rel)
  }
  return found
}

test('build emits all site pages and host files', async () => {
  assert.equal(pages.length, 16)
  for (const page of ['index.html', 'features.html', 'screenshots.html', 'download.html', 'guide.html', 'compare.html', 'changelog.html', 'faq.html', 'about.html', 'contact.html', 'press.html', 'privacy.html', 'cookies.html', 'terms.html', 'accessibility.html', '404.html']) {
    assert.ok(pages.includes(page), `missing ${page}`)
  }
  for (const file of ['sitemap.xml', 'robots.txt', 'feed.xml', 'feed.json', 'latest.json', 'site.json', 'llms.txt', 'llms-full.txt', '.well-known/security.txt', 'site.webmanifest', 'CNAME', '_headers', '_redirects', '.nojekyll', 'favicon.ico', 'favicon-32x32.png', 'favicon-16x16.png', 'assets/fonts/OFL-Inter.txt', 'assets/fonts/OFL-SpaceGrotesk.txt']) {
    const info = await stat(path.join(DIST, file))
    assert.ok(info.isFile(), `missing ${file}`)
  }
  assert.equal((await readFile(path.join(DIST, 'CNAME'), 'utf8')).trim(), new URL(config.siteUrl).hostname)
})

test('every page has complete metadata, one h1, no unresolved tokens and valid JSON-LD', () => {
  const titles = new Set()
  const descriptions = new Set()
  const canonicals = new Set()
  for (const page of pages) {
    const html = htmlByPage.get(page)
    assert.doesNotMatch(html, /\{\{[A-Z0-9_]+\}\}/, `${page} has unresolved tokens`)
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1]
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1]
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
    assert.ok(title, `${page} missing title`)
    assert.ok(description, `${page} missing description`)
    assert.ok(canonical?.startsWith(config.siteUrl), `${page} canonical should start with site URL`)
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${page} should have exactly one h1`)
    assert.ok(!titles.has(title), `duplicate title: ${title}`)
    assert.ok(!descriptions.has(description), `duplicate description on ${page}`)
    assert.ok(!canonicals.has(canonical), `duplicate canonical: ${canonical}`)
    titles.add(title)
    descriptions.add(description)
    canonicals.add(canonical)
    for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      assert.doesNotThrow(() => JSON.parse(match[1]), `${page} JSON-LD must be valid JSON`)
    }
  }
  assert.equal(canonicals.size, pages.length)
  assert.equal((htmlByPage.get('404.html').match(/<meta name="robots" content="noindex/g) || []).length, 1)
})

test('pages use clean extensionless URLs in canonicals, links and machine-readable files', async () => {
  assert.equal(htmlByPage.get('index.html').match(/<link rel="canonical" href="([^"]+)"/)?.[1], `${config.siteUrl}/`)
  assert.equal(htmlByPage.get('features.html').match(/<link rel="canonical" href="([^"]+)"/)?.[1], `${config.siteUrl}/features`)
  const origin = new URL(config.siteUrl).origin
  for (const page of pages) {
    const html = htmlByPage.get(page)
    for (const match of html.matchAll(/(?:href|data-copy-text)="([^"]+)"/g)) {
      const href = match[1]
      if (!href.startsWith('/') && !href.startsWith(origin)) continue
      const local = href.startsWith(origin) ? href.slice(origin.length) : href
      if (/\.(?:webp|png|jpg|svg|txt|xml|json|js|css|md|ico)(?:$|[?#])/.test(local)) continue
      assert.ok(!/^\/[a-z0-9-]+\.html(?:$|[?#])/.test(local), `${page} should not link legacy .html URL: ${href}`)
    }
  }
  const redirects = await readFile(path.join(DIST, '_redirects'), 'utf8')
  assert.doesNotMatch(redirects, /^\s*[^#\s]+\s+\S+\s+200\b/m, '_redirects must not contain 200 rewrites')
  const manifest = JSON.parse(await readFile(path.join(DIST, 'site.webmanifest'), 'utf8'))
  assert.ok(manifest.shortcuts.every((shortcut) => /^\/[a-z-]+$/.test(shortcut.url)))
  const site = JSON.parse(await readFile(path.join(DIST, 'site.json'), 'utf8'))
  assert.ok(site.pages.every((entry) => !/\.html(?:$|[?#])/.test(entry.url)))
})

test('release metadata covers Windows and Linux honestly, without macOS assets', async () => {
  for (const page of ['index.html', 'features.html', 'download.html']) {
    const html = htmlByPage.get(page)
    assert.ok(html.includes(release.installer.directAssetUrl), `${page} should link the Windows installer`)
    assert.ok(html.includes('data-download-menu-panel'), `${page} header should carry the download menu`)
  }
  const download = htmlByPage.get('download.html')
  const sha = release.installer.sha256
  assert.match(sha, /^[0-9A-F]{64}$/)
  assert.ok(download.includes(sha))
  assert.equal(releaseConfig.assets.length, 4)
  assert.equal(release.assets.length, releaseConfig.assets.length)
  assert.ok(!release.assets.some((asset) => /mac/i.test(`${asset.id} ${asset.platform} ${asset.format} ${asset.url}`)), 'no macOS download asset may be advertised')
  assert.ok(release.assets.some((asset) => asset.id === 'windows' && asset.recommended))
  for (const asset of release.assets) assert.ok(download.includes(asset.url), `download page should link ${asset.id}`)
  const latest = JSON.parse(await readFile(path.join(DIST, 'latest.json'), 'utf8'))
  assert.ok(!('version' in latest))
  assert.ok(!('tag' in latest))
  assert.equal(latest.downloads.windows, release.assets[0].url)
  assert.ok(!('macos' in latest.downloads))
  assert.equal(Object.keys(latest.downloads).length, 4)

  // Release discovery must stay automatic: release.json holds only patterns and metadata.
  const releaseConfigText = await readFile(path.join(ROOT, 'release.json'), 'utf8')
  assert.doesNotMatch(releaseConfigText, /releases\/download|releases\/tag/i, 'release.json must not hardcode release URLs')
  assert.doesNotMatch(releaseConfigText, /\b\d+\.\d+\.\d+\b/, 'release.json must not hardcode a release version')
  assert.doesNotMatch(releaseConfigText, /\b[0-9a-f]{64}\b/i, 'release.json must not hardcode checksums')
  for (const asset of releaseConfig.assets) assert.ok(asset.pattern, `release.json asset ${asset.id} needs a filename pattern`)
  const repoPrefix = `https://github.com/${releaseConfig.repository}/releases/download/`
  const tags = new Set()
  for (const asset of release.assets) {
    assert.ok(asset.url.startsWith(repoPrefix), `${asset.id} should point at the latest GitHub release for ${releaseConfig.repository}`)
    assert.match(asset.sha256, /^[0-9A-F]{64}$/, `${asset.id} should carry the release SHA-256 digest`)
    assert.ok(asset.size, `${asset.id} should carry the release asset size`)
    const match = asset.url.match(/\/releases\/download\/([^/]+)\/([^/]+)$/)
    assert.ok(match, `${asset.id} should link an actual release asset`)
    tags.add(match[1])
    assert.ok(asset.id !== 'linux-appimage' || /\.AppImage$/.test(match[2]))
  }
  assert.equal(tags.size, 1, 'every platform download must come from the same latest release tag')
})

test('the site makes no versioning mention', async () => {
  const visibleText = (html) =>
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
  for (const page of pages) {
    const html = htmlByPage.get(page)
    assert.doesNotMatch(html, /version/i, `${page} should not mention versioning`)
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1] || ''
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1] || ''
    assert.doesNotMatch(`${title} ${description}`, /\bv?\d+\.\d+\.\d+\b/, `${page} metadata should not include a release number`)
    assert.doesNotMatch(visibleText(html), /\bv?\d+\.\d+\.\d+\b/, `${page} text should not include a release number`)
  }
  const latest = JSON.parse(await readFile(path.join(DIST, 'latest.json'), 'utf8'))
  assert.doesNotMatch(JSON.stringify(Object.keys(latest)), /version|tag/i)
})

test('active navigation is rendered for primary and mobile navigation', () => {
  const features = htmlByPage.get('features.html')
  assert.ok((features.match(/aria-current="page"/g) || []).length >= 3)
  assert.ok(features.includes('data-nav="features" aria-current="page"'))
  const home = htmlByPage.get('index.html')
  assert.ok(!home.includes('data-nav="features" aria-current="page"'))
  assert.ok(!home.includes('{{ATTR_'))
})

test('site loads Google Tag Manager with CSP allowances and limits other third-party code to the contact captcha', async () => {
  const gtmUrl = 'https://www.googletagmanager.com/gtm.js?id=GTM-TBN8CTP6'
  const allowedContactScript = 'https://web3forms.com/client/script.js'
  for (const page of pages) {
    const html = htmlByPage.get(page)
    const externalScripts = [...html.matchAll(/<script[^>]+src="(https?:\/\/[^"]+)"/gi)].map((match) => match[1])
    const expected = page === 'contact.html' ? [gtmUrl, allowedContactScript] : [gtmUrl]
    assert.deepEqual(externalScripts, expected, `${page} should load only the expected external scripts`)
    assert.match(html, /window\.dataLayer = window\.dataLayer \|\| \[\];/, `${page} should initialize the Google Tag Manager data layer`)
    assert.doesNotMatch(html, /<iframe\b/i, `${page} embeds a static iframe`)
    assert.doesNotMatch(html, /adsbygoogle|facebook\.net/i, `${page} contains unexpected tracking markup`)
  }
  const contact = htmlByPage.get('contact.html')
  assert.match(contact, /<div class="h-captcha" data-captcha="true" data-theme="dark"><\/div>/)
  assert.match(contact, /<script src="https:\/\/web3forms\.com\/client\/script\.js" async defer><\/script>/)
  const headers = await readFile(path.join(DIST, '_headers'), 'utf8')
  assert.match(headers, /Content-Security-Policy:/)
  assert.match(headers, /X-Content-Type-Options: nosniff/)
  for (const directive of [
    /script-src [^;]*https:\/\/web3forms\.com/,
    /script-src [^;]*https:\/\/\*\.hcaptcha\.com/,
    /script-src [^;]*https:\/\/hcaptcha\.com/,
    /script-src [^;]*https:\/\/\*\.googletagmanager\.com/,
    /frame-src 'self' https:\/\/hcaptcha\.com https:\/\/\*\.hcaptcha\.com/,
    /connect-src [^;]*https:\/\/api\.web3forms\.com/,
    /connect-src [^;]*https:\/\/\*\.hcaptcha\.com/,
    /connect-src [^;]*https:\/\/\*\.googletagmanager\.com/,
    /form-action 'self' mailto: https:\/\/api\.web3forms\.com/,
  ]) {
    assert.match(headers, directive)
  }
  const vercel = JSON.parse(await readFile(path.join(ROOT, 'vercel.json'), 'utf8'))
  const csp = vercel.headers[0].headers.find((header) => header.key === 'Content-Security-Policy')?.value || ''
  for (const directive of [
    /script-src [^;]*https:\/\/web3forms\.com/,
    /script-src [^;]*https:\/\/\*\.googletagmanager\.com/,
    /frame-src 'self' https:\/\/hcaptcha\.com https:\/\/\*\.hcaptcha\.com/,
    /connect-src [^;]*https:\/\/api\.web3forms\.com/,
    /connect-src [^;]*https:\/\/\*\.googletagmanager\.com/,
    /form-action 'self' mailto: https:\/\/api\.web3forms\.com/,
  ]) {
    assert.match(csp, directive)
  }
})

test('contact form submits through Web3Forms with required fields and captcha disclosure', async () => {
  const contact = htmlByPage.get('contact.html')
  assert.match(contact, /<form[^>]+action="https:\/\/api\.web3forms\.com\/submit"[^>]+method="POST"/)
  assert.match(contact, /<input type="hidden" name="access_key" value="9a1fcf18-a3db-48f4-8831-b7cd614f0ab6">/)
  assert.match(contact, /name="botcheck"/)
  assert.match(contact, /data-toast-region/)
  assert.doesNotMatch(contact, /data-form-status/, 'contact form should use a toast instead of inline status text')
  for (const field of ['name', 'email', 'message']) {
    assert.match(contact, new RegExp(`name="${field}"[^>]*required|required[^>]*name="${field}"`), `${field} should be required`)
  }
  const privacy = htmlByPage.get('privacy.html')
  assert.ok(privacy.includes('Web3Forms'), 'privacy policy should disclose Web3Forms')
  assert.ok(privacy.includes('hCaptcha'), 'privacy policy should disclose hCaptcha')
  const cookies = htmlByPage.get('cookies.html')
  assert.ok(cookies.includes('hCaptcha'), 'cookies page should disclose hCaptcha')
  const pagesCss = await readFile(path.join(ROOT, 'src', 'assets', 'css', 'pages.css'), 'utf8')
  assert.ok(pagesCss.includes('.toast-region') && pagesCss.includes('@keyframes toastIn'))
  assert.ok(pagesCss.includes('.form-captcha'))
  const js = await readFile(path.join(ROOT, 'src', 'assets', 'js', 'main.js'), 'utf8')
  assert.ok(js.includes('h-captcha-response'), 'contact JS should send the hCaptcha response token')
})

test('static checks pass for links, anchors, images, structured data and the copy guard', () => {
  const output = execFileSync(process.execPath, ['scripts/check.mjs'], { cwd: ROOT, encoding: 'utf8' })
  assert.match(output, /Site check passed/)
})

test('every page carries the pointer-reactive ambient current with the ink-green palette', async () => {
  for (const page of pages) {
    const html = htmlByPage.get(page)
    assert.ok(html.includes('<div class="site-ambient" data-ambient aria-hidden="true">'), `${page} missing ambient stage`)
    assert.ok(html.includes('data-ambient-canvas'), `${page} missing ambient canvas`)
    assert.ok(html.includes('site-ambient__fallback'), `${page} missing ambient CSS fallback`)
    assert.ok(html.indexOf('data-ambient') < html.indexOf('class="site-header"'), `${page} ambient stage should precede the header`)
    assert.ok(html.indexOf('data-ambient') < html.indexOf('<main'), `${page} ambient stage should precede main content`)
  }
  const css = await readFile(path.join(ROOT, 'src', 'assets', 'css', 'main.css'), 'utf8')
  const pagesCss = await readFile(path.join(ROOT, 'src', 'assets', 'css', 'pages.css'), 'utf8')
  const js = await readFile(path.join(ROOT, 'src', 'assets', 'js', 'main.js'), 'utf8')
  assert.match(css, /\.site-ambient\s*\{[^}]*position:\s*fixed;[^}]*z-index:\s*0;[^}]*pointer-events:\s*none;/)
  assert.match(css, /\.site-ambient\.no-webgl \.site-ambient__fallback\s*\{[^}]*display:\s*block;/)
  assert.ok(css.includes('@keyframes ambientDrift'))
  assert.match(css, /main\s*\{\s*position:\s*relative;\s*z-index:\s*1;\s*\}/)
  for (const token of ['--bg: #07100e', '--bg-soft: #0b1513', '--bg-elev: #0e1b18', '--aqua: #35c2a1', '--aqua-bright: #45f0d6', '--amber: #f0a85a', '--text: #edf7f3']) {
    assert.ok(css.includes(token), `main.css missing palette token ${token}`)
  }
  // Inner page heroes let the fixed current show through instead of painting an opaque slab.
  assert.match(pagesCss, /linear-gradient\(180deg, rgba\(11, 21, 19, 0\.72\) 0%, rgba\(7, 16, 14, 0\.88\) 100%\)/)
  assert.ok(js.includes('class AmbientScene'))
  assert.ok(js.includes('u_trail[16]') && js.includes('u_ripples[6]'))
  assert.match(js, /addEventListener\('pointermove'/)
  assert.match(js, /addEventListener\('pointerdown'/)
  assert.match(js, /if \(ambient\) ambient\.setPaused\(!motionOn\)/)
  assert.doesNotMatch(js, /from\s+['"]https?:/)
})

test('local-first promises, truthful network disclosure and platform honesty are built in', async () => {
  const home = htmlByPage.get('index.html')
  for (const phrase of [
    'Every branch,',
    'mapped clearly.',
    'Repository data stays local',
    'Local-first by default · Works offline',
    'on your own machine',
    'Works offline',
    'Zero AtlasGit telemetry',
    'Encrypted local vault',
    'Lane map',
  ]) {
    assert.ok(home.includes(phrase), `home page missing phrase: ${phrase}`)
  }
  for (const hook of ['hero-promise', 'vault-art', 'vault-seal', 'aria-label="Privacy shield illustration', 'id="privacy"', 'privacy-boundary', 'privacy-grid', 'on-device architecture', '0 bytes sent to the AtlasGit project']) {
    assert.ok(home.includes(hook), `home page missing privacy hook: ${hook}`)
  }
  assert.ok(home.indexOf('id="privacy"') < home.indexOf('id="features"'), 'privacy section should appear before features')

  for (const page of pages) {
    const html = htmlByPage.get(page)
    assert.ok(html.includes('class="footer-trust"'), `${page} missing footer privacy trust strip`)
    assert.ok(html.includes('<span class="announcement__badge">Local-first</span>'), `${page} missing privacy announcement`)
    for (const promise of ['Local-first', '0 AtlasGit telemetry', 'Works offline', 'Open source · MIT']) {
      assert.ok(html.includes(promise), `${page} missing site-wide promise: ${promise}`)
    }
    for (const label of scanText(html, BANNED_DIST_PATTERNS)) {
      assert.fail(`${page} contains forbidden wording: ${label}`)
    }
  }

  const privacy = htmlByPage.get('privacy.html')
  for (const phrase of ['Local-first by default', 'Your repositories stay local by default.', 'class="promise-grid reveal"', 'No AtlasGit telemetry.', 'update checks contact GitHub Releases', 'background fetch', 'Web3Forms', 'hCaptcha', 'Google Tag Manager']) {
    assert.ok(privacy.toLowerCase().includes(phrase.toLowerCase()), `privacy page missing content: ${phrase}`)
  }
  for (const page of ['privacy.html', 'faq.html', 'compare.html', 'press.html', 'guide.html']) {
    assert.match(htmlByPage.get(page), /update checks contact GitHub Releases/i, `${page} should disclose configurable GitHub Releases update checks`)
    assert.match(htmlByPage.get(page), /background fetch/i, `${page} should disclose optional background fetch`)
  }

  const css = await readFile(path.join(ROOT, 'src', 'assets', 'css', 'main.css'), 'utf8')
  const pagesCss = await readFile(path.join(ROOT, 'src', 'assets', 'css', 'pages.css'), 'utf8')
  for (const selector of ['.privacy-section', '.privacy-boundary', '.privacy-grid', '.vault-art', '.vault-seal', '.hero-promise', '.footer-trust', '.atlas-ai-demo']) {
    assert.ok(css.includes(selector), `main.css missing ${selector}`)
  }
  assert.ok(pagesCss.includes('.promise-grid'))
  const manifest = JSON.parse(await readFile(path.join(DIST, 'site.webmanifest'), 'utf8'))
  assert.equal(manifest.name, 'AtlasGit — Git history, mapped clearly.')
  assert.equal(manifest.theme_color, config.themeColor)

  // Platform honesty: macOS is not advertised as downloadable/built, but the limitation is explained.
  for (const page of ['download.html', 'faq.html', 'about.html', 'terms.html', 'guide.html', 'press.html', 'compare.html']) {
    const html = htmlByPage.get(page)
    assert.match(html, /macOS is not (?:currently )?available/i, `${page} should state plainly that macOS is not available`)
    assert.doesNotMatch(html, /\.dmg\b|Gatekeeper|Apple Silicon|Universal \(Intel|macOS 10\.\d/i, `${page} must not advertise macOS packages`)
  }
  for (const page of ['index.html', 'features.html', 'download.html', 'changelog.html']) {
    assert.doesNotMatch(htmlByPage.get(page), /Windows,\s*macOS|macOS\s*(?:&amp;|&)\s*Linux|macOS\s+Universal/i, `${page} must not list macOS as supported`)
  }
})

test('home page contains the interactive hero, Conflict Studio lab and Atlas AI hooks', async () => {
  const home = htmlByPage.get('index.html')
  for (const hook of ['data-water-canvas', 'data-ripple-orb', 'data-orb-cluster', 'data-conflict-lab', 'data-lab-output', 'data-lab-suggest', 'data-tabs', 'data-motion-toggle', 'data-copy-text', 'id="atlas-ai-tab-ask"', 'id="atlas-ai-panel-doit"']) {
    assert.ok(home.includes(hook), `home page missing ${hook}`)
  }
  assert.ok(home.includes('id="water-canvas"'))
  assert.ok(home.includes('id="showcase"'))
  assert.ok(home.includes('id="tide-lab"'))
  assert.ok(home.includes('id="ai"'))
  assert.ok(home.includes('"@type": "FAQPage"'))
  const js = await readFile(path.join(ROOT, 'src', 'assets', 'js', 'main.js'), 'utf8')
  assert.ok(js.includes('u_ripples[8]'))
  assert.ok(js.includes('triggerOrbRipple'))
  assert.doesNotMatch(js, /from\s+['"]https?:/)
})

test('every page ships LLM/agent metadata, a Markdown mirror and a per-page social card', async () => {
  for (const page of pages) {
    const html = htmlByPage.get(page)
    const slug = page.replace(/\.html$/, '')
    assert.ok(html.includes('<link rel="alternate" type="text/plain" title="AtlasGit llms.txt" href="/llms.txt">'), `${page} should link llms.txt`)
    assert.ok(html.includes('<link rel="alternate" type="application/feed+json"'), `${page} should link the JSON feed`)
    assert.ok(html.includes('<meta property="og:updated_time"'), `${page} should carry og:updated_time`)
    assert.ok(html.includes('<meta property="og:image:type"'), `${page} should carry og:image:type`)
    if (page === '404.html') continue
    assert.ok(html.includes(`<link rel="alternate" type="text/markdown" href="/${slug}.md"`), `${page} missing Markdown alternate`)
    const md = await readFile(path.join(DIST, `${slug}.md`), 'utf8')
    assert.ok(md.length > 500, `${slug}.md should contain readable page content`)
    assert.ok(md.startsWith('<!-- AtlasGit page mirror'), `${slug}.md should identify its canonical source`)
    assert.doesNotMatch(md, /\{\{[A-Z0-9_]+\}\}/)
    const card = await stat(path.join(DIST, 'assets', 'img', 'og', `${slug}.jpg`))
    assert.ok(card.isFile() && card.size > 10000, `${slug} should have a per-page Open Graph card`)
    assert.match(html, new RegExp(`<meta property="og:image" content="[^"]+/assets/img/og/${slug}\\.jpg">`))
    assert.ok(html.includes('hreflang="x-default"'), `${page} should have self-referential hreflang`)
  }
  for (const article of ['guide.html', 'changelog.html']) {
    const html = htmlByPage.get(article)
    assert.ok(html.includes('<meta property="og:type" content="article">'))
    assert.ok(html.includes('<meta property="article:published_time"'))
    assert.ok(html.includes('<meta property="article:modified_time"'))
  }
  // Hidden tab panels still have real content in Markdown mirrors.
  const homeMd = await readFile(path.join(DIST, 'index.md'), 'utf8')
  for (const phrase of ['Bring your own key. Or none at all.', 'Give every agent its own trail.', 'Pre-commit review', 'Atlas AI']) {
    assert.ok(homeMd.includes(phrase), `index.md missing hidden-panel content: ${phrase}`)
  }
  const llms = await readFile(path.join(DIST, 'llms.txt'), 'utf8')
  const llmsFull = await readFile(path.join(DIST, 'llms-full.txt'), 'utf8')
  for (const needle of ['## Key facts', '## Pages (Markdown mirrors)', 'For AI assistants and agents', '/download.md', '/faq.md', '/press.md', '/site.json', 'Atlas AI', 'Lane map', 'Conflict Studio', 'macOS is not currently available']) {
    assert.ok(llms.includes(needle), `llms.txt missing ${needle}`)
  }
  assert.ok(llmsFull.includes('Source: https://atlesgit.rajatmalik.dev/press'))
  assert.ok(llmsFull.length > llms.length * 5)
})

test('machine-readable resources, sitemap images and structured data are complete', async () => {
  const site = JSON.parse(await readFile(path.join(DIST, 'site.json'), 'utf8'))
  assert.equal(site.name, config.siteName)
  assert.equal(site.url, `${config.siteUrl.replace(/\/$/, '')}/`)
  assert.equal(site.downloads.length, releaseConfig.assets.length)
  assert.equal(site.pages.length, pages.length - 1)
  assert.equal(site.privacy.telemetryEvents, 0)
  assert.equal(site.privacy.accountRequired, false)
  assert.equal(site.privacy.thirdPartyScriptsOnSite, true)
  assert.ok(site.privacy.thirdPartyServicesOnSite.some((entry) => entry.includes('Google Tag Manager')))
  assert.equal(site.ai.brand, 'Atlas AI')
  assert.equal(site.ai.builtInPresets, 36)
  assert.ok(site.features.some((feature) => feature.includes('Lane map')))
  assert.ok(site.features.some((feature) => feature.includes('Conflict Studio')))
  assert.ok(site.features.some((feature) => feature.includes('Agent Tideboard')))
  assert.ok(site.features.some((feature) => feature.includes('Radar')))
  assert.ok(site.features.some((feature) => feature.includes('Repo Groups')))
  assert.ok(site.features.some((feature) => feature.includes('Action Center')))
  assert.ok(site.features.some((feature) => feature.includes('Team Server')))
  assert.ok(site.resources.llmsTxt.endsWith('/llms.txt'))

  const feedJson = JSON.parse(await readFile(path.join(DIST, 'feed.json'), 'utf8'))
  assert.match(feedJson.version, /jsonfeed\.org\/version\/1\.1/)
  assert.ok(feedJson.items.length >= 1)
  const feedXml = await readFile(path.join(DIST, 'feed.xml'), 'utf8')
  assert.ok(feedXml.includes('<lastBuildDate>') && feedXml.includes('<generator>'))

  const security = await readFile(path.join(DIST, '.well-known', 'security.txt'), 'utf8')
  assert.match(security, /^Contact: mailto:/m)
  assert.match(security, /^Expires: 2027-/m)

  const robots = await readFile(path.join(DIST, 'robots.txt'), 'utf8')
  for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'OAI-SearchBot', 'Google-Extended']) assert.ok(robots.includes(`User-agent: ${bot}`))
  assert.ok(robots.includes('llms.txt'))

  const sitemap = await readFile(path.join(DIST, 'sitemap.xml'), 'utf8')
  assert.ok(sitemap.includes('xmlns:image='))
  assert.ok((sitemap.match(/<image:image>/g) || []).length >= 15)
  assert.ok(sitemap.includes('/press</loc>'))
  assert.ok(sitemap.includes('/assets/img/screenshots/lane-map.webp'))
  assert.ok(sitemap.includes('/assets/img/screenshots/working-tree.webp'))
  assert.ok(!sitemap.includes(`/assets/img/screenshots/${RETIRED_LANE_SLUG}`))
  assert.ok(!sitemap.includes(`/assets/img/screenshots/${RETIRED_TREE_SLUG}`))
  assert.ok(!/\.html(?:$|[?#])/.test([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((loc) => !loc.includes('/assets/')).join('\n')))
  assert.ok(!sitemap.includes('/assets/img/brand/atlasgit-icon.png'), 'header chrome icons should not pollute the image sitemap')

  const manifest = JSON.parse(await readFile(path.join(DIST, 'site.webmanifest'), 'utf8'))
  assert.equal(manifest.screenshots.length, 3)
  assert.ok(manifest.screenshots.some((shot) => shot.src === '/assets/img/screenshots/lane-map.webp'))
  assert.ok(manifest.shortcuts.some((shortcut) => shortcut.url === '/press'))

  const compare = htmlByPage.get('compare.html')
  assert.ok(compare.includes('id="compare-faq"'))
  const compareSchema = [...compare.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]))
    .find((entry) => entry['@type'] === 'FAQPage')
  assert.equal(compareSchema.mainEntity.length, 6)
  const faqSchema = [...htmlByPage.get('faq.html').matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]))
    .find((entry) => entry['@type'] === 'FAQPage')
  assert.equal(faqSchema.mainEntity.length, 19)
  const homeSchema = [...htmlByPage.get('index.html').matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]))
    .find((entry) => entry['@type'] === 'FAQPage')
  assert.equal(homeSchema.mainEntity.length, 7)
  const screenshotsSchema = [...htmlByPage.get('screenshots.html').matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]))
    .find((entry) => entry['@type'] === 'ImageGallery')
  assert.equal(screenshotsSchema.image.length, 12)
  assert.ok(screenshotsSchema.image.every((image) => image.width && image.height && image.encodingFormat === 'image/webp'))
  const schemaShots = screenshotsSchema.image.map((image) => image.contentUrl)
  assert.ok(schemaShots.some((url) => url.endsWith('/lane-map.webp')))
  assert.ok(schemaShots.some((url) => url.endsWith('/working-tree.webp')))
  assert.ok(!schemaShots.some((url) => url.includes(RETIRED_LANE_SLUG) || url.includes(RETIRED_TREE_SLUG)))
  const aboutSchema = [...htmlByPage.get('about.html').matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]))
  assert.ok(aboutSchema.some((entry) => entry['@type'] === 'Person'))
  assert.ok(aboutSchema.some((entry) => entry['@type'] === 'SoftwareSourceCode'))
  const downloadSchema = [...htmlByPage.get('download.html').matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]))
  assert.ok(downloadSchema.some((entry) => entry['@type'] === 'HowTo'))
  assert.ok(downloadSchema.some((entry) => entry['@type'] === 'FAQPage' && entry.mainEntity.length === 4))
})

test('privacy-friendly share links, press kit and responsive media are built', async () => {
  for (const page of ['index.html', 'features.html', 'screenshots.html', 'download.html', 'guide.html', 'compare.html', 'press.html']) {
    const html = htmlByPage.get(page)
    assert.ok(html.includes('class="share-panel'), `${page} missing share panel`)
    assert.ok(html.includes('https://twitter.com/intent/tweet?'), `${page} missing X share link`)
    assert.ok(html.includes('https://www.linkedin.com/sharing/share-offsite/?'), `${page} missing LinkedIn share link`)
    assert.ok(html.includes('data-copy-text="https://atlesgit.rajatmalik.dev/'), `${page} missing copy-link button`)
    assert.ok(html.includes('href="/press"'), `${page} should link the press kit`)
  }
  const home = htmlByPage.get('index.html')
  assert.ok(home.includes('data-copy-text="https://atlesgit.rajatmalik.dev/"'))
  const press = htmlByPage.get('press.html')
  for (const needle of ['copy-ready', 'Boilerplate', 'Brand assets', 'Fact sheet', 'Media contact', 'data-copy-text=', 'download="atlasgit-icon-512.png"', 'og/index.jpg', 'rajat-malik-320.webp', 'Atlas AI', 'macOS is not currently available']) {
    assert.ok(press.toLowerCase().includes(needle.toLowerCase()), `press kit missing ${needle}`)
  }
  for (const page of pages) {
    const html = htmlByPage.get(page)
    assert.ok(html.includes('<a href="/press">Press kit</a>'), `${page} footer missing press kit link`)
    assert.ok(html.includes('<a href="/llms.txt">llms.txt</a>'), `${page} footer missing llms.txt link`)
  }
  const screenshots = htmlByPage.get('screenshots.html')
  assert.ok((screenshots.match(/-800\.webp 800w/g) || []).length >= 12, 'screenshots should use responsive 800w srcset variants')
  assert.ok(screenshots.includes('fetchpriority="high"'), 'first gallery image should load eagerly')
  for (const file of ['lane-map-800.webp', 'working-tree-800.webp', 'conflict-studio-800.webp', 'agents-worktrees-800.webp']) {
    const info = await stat(path.join(DIST, 'assets', 'img', 'screenshots', file))
    assert.ok(info.isFile() && info.size > 5000, `missing responsive variant ${file}`)
  }
  assert.ok(screenshots.includes('id="lane-map"') && screenshots.includes('id="working-tree"'))
  assert.ok(!screenshots.includes(`src="/assets/img/screenshots/${RETIRED_LANE_SLUG}`) && !screenshots.includes(`src="/assets/img/screenshots/${RETIRED_TREE_SLUG}`))
  const htmlSample = htmlByPage.get('index.html')
  assert.ok(!/srcset="https?:\/\//.test(htmlSample), 'responsive images must stay self-hosted')
})

test('feature naming is current and no competitor or retired origin-story wording appears anywhere', async () => {
  for (const term of ['Atlas AI', 'Lane map', 'Conflict Studio', 'Radar', 'Repo Groups', 'Agent Tideboard', 'Team Server', 'Action Center']) {
    assert.ok(htmlByPage.get('features.html').includes(term), `features page missing current feature name: ${term}`)
  }
  for (const page of ['index.html', 'screenshots.html', 'guide.html', 'faq.html', 'about.html', 'press.html']) {
    assert.ok(htmlByPage.get(page).includes('Atlas AI'), `${page} should use the Atlas AI name`)
  }
  assert.match(htmlByPage.get('compare.html'), /Independent implementation\. Original work\./)
  assert.match(htmlByPage.get('compare.html'), /Comparison snapshot: 20 December 2026/)
  assert.match(htmlByPage.get('compare.html'), /Sources checked:/)
  assert.match(htmlByPage.get('guide.html'), /Ctrl\+Alt\+L/)
  assert.ok(!htmlByPage.get('compare.html').includes('<th scope="col">AtlasGit</th>\n              <th scope="col">AtlasGit'))

  // Zero banned wording in every text file of dist/.
  for (const rel of await walkTextFiles(DIST)) {
    const text = await readFile(path.join(DIST, rel), 'utf8')
    for (const label of scanText(text, BANNED_DIST_PATTERNS)) {
      assert.fail(`dist/${rel} contains forbidden wording: ${label}`)
    }
    for (const stale of [RETIRED_LANE_SLUG, RETIRED_TREE_SLUG]) {
      assert.ok(!text.toLowerCase().includes(stale), `dist/${rel} references retired screenshot slug`)
    }
  }

  // Zero banned wording in the repository's own text sources (release.json holds only tagged asset URLs).
  const sourceFiles = [
    'README.md',
    'AGENTS.md',
    'THIRD_PARTY_NOTICES.md',
    'build.mjs',
    'site.config.json',
    'package.json',
    'THIRD_PARTY_NOTICES.md',
    'src/static/humans.txt',
    'tests/build.test.mjs',
  ]
  for (const rel of await walkTextFiles(path.join(ROOT, 'src'))) sourceFiles.push(`src/${rel}`)
  for (const rel of await walkTextFiles(path.join(ROOT, 'scripts'))) sourceFiles.push(`scripts/${rel}`)
  for (const rel of await walkTextFiles(path.join(ROOT, 'tests'))) sourceFiles.push(`tests/${rel}`)
  for (const rel of new Set(sourceFiles)) {
    const text = await readFile(path.join(ROOT, rel), 'utf8')
    for (const [term, label] of BANNED_REPO_PATTERNS) {
      if (text.toLowerCase().includes(term.toLowerCase())) assert.fail(`${rel} contains forbidden wording (${label})`)
    }
  }
})

test('font licenses, third-party notices and copy-accuracy details ship with the site', async () => {
  for (const file of ['assets/fonts/OFL-Inter.txt', 'assets/fonts/OFL-SpaceGrotesk.txt']) {
    const text = await readFile(path.join(DIST, file), 'utf8')
    assert.match(text, /SIL OPEN FONT LICENSE/i, `${file} should be the OFL text`)
    assert.match(text, /Copyright/i, `${file} should carry the font copyright notice`)
  }
  const terms = htmlByPage.get('terms.html')
  assert.match(terms, /id="third-party"/)
  assert.match(terms, /href="\/assets\/fonts\/OFL-Inter\.txt"/)
  assert.match(terms, /href="\/assets\/fonts\/OFL-SpaceGrotesk\.txt"/)
  const siteNotice = await readFile(path.join(ROOT, 'THIRD_PARTY_NOTICES.md'), 'utf8')
  for (const needle of ['Inter', 'Space Grotesk', 'SIL Open Font License', 'THIRD_PARTY_NOTICES', 'Web3Forms', 'hCaptcha', 'Google Tag Manager']) {
    assert.ok(siteNotice.includes(needle), `site THIRD_PARTY_NOTICES.md missing ${needle}`)
  }
  const contact = htmlByPage.get('contact.html')
  assert.ok(contact.includes('https://www.hcaptcha.com/privacy'), 'contact page should link the hCaptcha privacy policy')
  assert.ok(contact.includes('https://web3forms.com/') || contact.includes('/privacy'), 'contact page should disclose Web3Forms')
})
