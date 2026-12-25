#!/usr/bin/env node
/**
 * Dependency-free static verification for the built site in dist/.
 * Checks unresolved tokens, metadata, JSON-LD (including visible FAQ
 * alignment), internal links and anchors, images/srcset, sitemap coverage,
 * LLM/agent files (llms.txt, Markdown mirrors, site.json, feeds, security.txt)
 * and required host files.
 */
import { execFileSync } from 'node:child_process'
import { readFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BANNED_DIST_PATTERNS, scanText } from './guard.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const config = JSON.parse(await readFile(path.join(ROOT, 'site.config.json'), 'utf8'))
const releaseConfig = JSON.parse(await readFile(path.join(ROOT, 'release.json'), 'utf8'))
const siteOrigin = config.siteUrl.replace(/\/$/, '')
const errors = []
const warnings = []

const htmlFiles = (await readdir(DIST)).filter((file) => file.endsWith('.html'))
const pageIds = new Map()
const cleanPagePath = (file) => (file === 'index.html' ? '/' : `/${file.replace(/\.html$/, '')}`)

function decodeEntities(value = '') {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&nbsp;', ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
}

const normalizeText = (value = '') =>
  decodeEntities(String(value).replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()

const visibleText = (html = '') =>
  normalizeText(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' '),
  )

async function exists(file) {
  try {
    return (await stat(file)).isFile()
  } catch {
    return false
  }
}

async function resolveTarget(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0].split('#')[0])
  if (!clean || clean === '/') return path.join(DIST, 'index.html')
  const relative = clean.replace(/^\/+/, '')
  let target = path.join(DIST, relative)
  if (await exists(target)) return target
  if (!path.extname(target) && (await exists(`${target}.html`))) return `${target}.html`
  if (await exists(path.join(target, 'index.html'))) return path.join(target, 'index.html')
  return null
}

async function localAssetExists(url) {
  let pathname = url
  if (url.startsWith(siteOrigin)) pathname = url.slice(siteOrigin.length) || '/'
  if (!pathname.startsWith('/')) return false
  return Boolean(await resolveTarget(pathname))
}

for (const file of htmlFiles) {
  const raw = await readFile(path.join(DIST, file), 'utf8')
  const rel = file

  if (/\{\{[A-Z0-9_]+\}\}/.test(raw)) errors.push(`${rel}: unresolved template token`)
  if (!/<html lang="en"/.test(raw)) errors.push(`${rel}: missing lang="en"`)

  const title = raw.match(/<title>([\s\S]*?)<\/title>/)?.[1]
  if (!title) errors.push(`${rel}: missing <title>`)
  const description = raw.match(/<meta name="description" content="([^"]*)"/)?.[1]
  if (!description) errors.push(`${rel}: missing meta description`)
  const canonical = raw.match(/<link rel="canonical" href="([^"]*)"/)?.[1]
  if (!canonical) errors.push(`${rel}: missing canonical`)
  else if (!canonical.startsWith(config.siteUrl)) errors.push(`${rel}: canonical does not use ${config.siteUrl}`)
  else {
    const expectedCanonical = `${siteOrigin}${cleanPagePath(rel)}`
    if (canonical !== expectedCanonical) errors.push(`${rel}: canonical should be ${expectedCanonical}, found ${canonical}`)
  }

  for (const property of ['og:title', 'og:description', 'og:url', 'og:type', 'og:image', 'og:image:alt', 'og:image:width', 'og:image:height', 'og:updated_time']) {
    if (!new RegExp(`<meta property="${property}" content="[^"]+"`).test(raw)) errors.push(`${rel}: missing ${property}`)
  }
  for (const name of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt']) {
    if (!new RegExp(`<meta name="${name}" content="[^"]+"`).test(raw)) errors.push(`${rel}: missing ${name}`)
  }
  const ogImage = raw.match(/<meta property="og:image" content="([^"]+)"/)?.[1]
  if (ogImage && !(await localAssetExists(ogImage))) errors.push(`${rel}: Open Graph image not found ${ogImage}`)

  const h1s = raw.match(/<h1[\s>]/g) || []
  if (h1s.length !== 1) errors.push(`${rel}: expected exactly one <h1>, found ${h1s.length}`)

  const ids = new Set([...raw.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
  if (ids.size !== [...raw.matchAll(/\sid="([^"]+)"/g)].length) {
    const seen = new Set()
    for (const match of raw.matchAll(/\sid="([^"]+)"/g)) {
      if (seen.has(match[1])) errors.push(`${rel}: duplicate id "${match[1]}"`)
      seen.add(match[1])
    }
  }
  pageIds.set(rel, ids)

  // LLM / Markdown alternates
  if (file !== '404.html') {
    const slug = file.replace(/\.html$/, '')
    const expectedMarkdown = `<link rel="alternate" type="text/markdown" href="/${slug}.md"`
    if (!raw.includes(expectedMarkdown)) errors.push(`${rel}: missing Markdown alternate link`)
    const mdPath = path.join(DIST, `${slug}.md`)
    if (!(await exists(mdPath))) {
      errors.push(`${rel}: missing Markdown mirror ${slug}.md`)
    } else {
      const md = await readFile(mdPath, 'utf8')
      if (md.trim().length < 200) errors.push(`${slug}.md: Markdown mirror is unexpectedly short`)
      if (/\{\{[A-Z0-9_]+\}\}/.test(md)) errors.push(`${slug}.md: unresolved template token`)
      if (!md.includes(`Canonical: ${canonical}`)) errors.push(`${slug}.md: canonical comment missing or mismatched`)
    }
    if (!raw.includes('hreflang="en"') || !raw.includes(`hreflang="x-default" href="${canonical}"`)) {
      errors.push(`${rel}: missing self-referential hreflang links`)
    }
  } else if (raw.includes('type="text/markdown"')) {
    errors.push(`${rel}: 404 page should not advertise a Markdown mirror`)
  }

  // JSON-LD validity + FAQPage alignment with visible content
  const pageText = visibleText(raw)
  for (const match of raw.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let parsed
    try {
      parsed = JSON.parse(match[1])
    } catch (error) {
      errors.push(`${rel}: invalid JSON-LD (${error.message})`)
      continue
    }
    const blocks = Array.isArray(parsed) ? parsed : [parsed]
    for (const block of blocks) {
      if (block['@type'] !== 'FAQPage') continue
      const questions = Array.isArray(block.mainEntity) ? block.mainEntity : []
      if (!questions.length) errors.push(`${rel}: FAQPage schema has no questions`)
      for (const question of questions) {
        const q = normalizeText(question.name || '')
        const a = normalizeText(question.acceptedAnswer?.text || '')
        if (!q) errors.push(`${rel}: FAQPage question without name`)
        else if (!pageText.includes(q)) errors.push(`${rel}: FAQPage question not visible on page: "${q.slice(0, 60)}"`)
        if (!a) errors.push(`${rel}: FAQPage question "${q.slice(0, 40)}" has no answer text`)
      }
    }
  }

  for (const match of raw.matchAll(/<img\b([^>]*)>/g)) {
    const attrs = match[1]
    if (!/\salt=/.test(attrs)) errors.push(`${rel}: <img> without alt attribute`)
    if (!/\swidth=/.test(attrs) || !/\sheight=/.test(attrs)) errors.push(`${rel}: <img> without width/height`)
    const src = attrs.match(/\ssrc="([^"]+)"/)?.[1]
    if (src && src.startsWith('/')) {
      if (!(await resolveTarget(src))) errors.push(`${rel}: missing image ${src}`)
    }
    const srcset = attrs.match(/\ssrcset="([^"]+)"/)?.[1]
    if (srcset) {
      for (const candidate of srcset.split(',')) {
        const url = candidate.trim().split(/\s+/)[0]
        if (url.startsWith('/') && !(await resolveTarget(url))) errors.push(`${rel}: missing srcset image ${url}`)
      }
    }
  }

  for (const match of raw.matchAll(/<(?:a|link)\b([^>]*?)\shref="([^"]+)"([^>]*)>/g)) {
    const href = decodeEntities(match[2])
    if (!href) continue
    if (/^(https?:|mailto:|tel:|data:|javascript:|#)/i.test(href)) {
      if (href.startsWith('#') && href.length > 1) {
        const anchor = href.slice(1)
        if (!ids.has(anchor)) errors.push(`${rel}: broken in-page anchor ${href}`)
      }
      continue
    }
    const [pathname, hash] = href.split('#')
    if (/\.html$/.test(pathname)) errors.push(`${rel}: internal page link should use the clean URL, not ${href}`)
    const target = await resolveTarget(pathname)
    if (!target) {
      errors.push(`${rel}: broken internal link ${href}`)
      continue
    }
    if (hash) {
      const targetFile = path.basename(target)
      const targetIds = pageIds.get(targetFile) || new Set([...((await readFile(target, 'utf8')).matchAll(/\sid="([^"]+)"/g))].map((m) => m[1]))
      if (!targetIds.has(hash)) errors.push(`${rel}: broken anchor ${href}`)
    }
  }
}

// Second pass: confirm anchors that pointed to pages loaded later in the loop.
for (const file of htmlFiles) {
  const raw = await readFile(path.join(DIST, file), 'utf8')
  for (const match of raw.matchAll(/<(?:a|link)\b([^>]*?)\shref="([^"]+)"([^>]*)>/g)) {
    const href = decodeEntities(match[2])
    if (/^(https?:|mailto:|tel:|data:|javascript:|#)/i.test(href)) continue
    const [pathname, hash] = href.split('#')
    if (!hash) continue
    const target = await resolveTarget(pathname)
    if (!target) continue
    const targetIds = pageIds.get(path.basename(target))
    if (targetIds && !targetIds.has(hash)) errors.push(`${file}: broken anchor ${href}`)
  }
}

// Required host files
const host = new URL(config.siteUrl).hostname
const cname = (await readFile(path.join(DIST, 'CNAME'), 'utf8').catch(() => '')).trim()
if (cname !== host) errors.push(`CNAME mismatch: expected ${host}, found "${cname}"`)

for (const required of [
  'sitemap.xml',
  'robots.txt',
  'feed.xml',
  'feed.json',
  'latest.json',
  'site.json',
  'llms.txt',
  'llms-full.txt',
  '.well-known/security.txt',
  'site.webmanifest',
  '_headers',
  '_redirects',
  'favicon.ico',
  'favicon-32x32.png',
  'favicon-16x16.png',
  '.nojekyll',
  'assets/fonts/OFL-Inter.txt',
  'assets/fonts/OFL-SpaceGrotesk.txt',
]) {
  if (!(await exists(path.join(DIST, required)))) errors.push(`Missing dist/${required}`)
}

// Copy-accuracy guard: competitor names, legacy feature naming, retired
// origin-story boilerplate and unqualified absolute privacy claims must never
// appear anywhere in dist/ (pages, Markdown mirrors, JSON, feeds, CSS or JS).
async function walkFiles(dir, base = '') {
  const found = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${entry.name}` : entry.name
    if (entry.isDirectory()) found.push(...(await walkFiles(path.join(dir, entry.name), rel)))
    else if (/\.(?:html|md|txt|json|xml|webmanifest|css|js|svg)$/i.test(entry.name)) found.push(rel)
  }
  return found
}
const guardFiles = await walkFiles(DIST)
for (const relFile of guardFiles) {
  const text = await readFile(path.join(DIST, relFile), 'utf8')
  for (const label of scanText(text, BANNED_DIST_PATTERNS)) {
    errors.push(`${relFile}: contains ${label}`)
  }
}

// Obsolete screenshot slugs must not be referenced anywhere in dist/.
for (const relFile of guardFiles) {
  const text = await readFile(path.join(DIST, relFile), 'utf8')
  for (const stale of ['graph' + '-workspace', 'workspace' + '-wip']) {
    if (text.toLowerCase().includes(stale)) errors.push(`${relFile}: references retired screenshot name ${stale}`)
  }
}

// Screenshot references must stick to the current twelve capture set.
const allowedScreenshots = new Set([
  'agents-worktrees',
  'ai-preferences',
  'ai-provider-catalog',
  'ai-recompose-plan',
  'ai-stash-form',
  'commit-details',
  'conflict-studio',
  'lane-map',
  'merge-progress',
  'revise-wizard',
  'terminal',
  'working-tree',
])
for (const relFile of htmlFiles) {
  const raw = await readFile(path.join(DIST, relFile), 'utf8')
  for (const match of raw.matchAll(/\/assets\/img\/screenshots\/([a-z0-9-]+?)(?:-800)?\.webp/g)) {
    if (!allowedScreenshots.has(match[1])) errors.push(`${relFile}: unknown screenshot "${match[1]}"`)
  }
}

// Platform honesty: release.json must not advertise a macOS asset.
if (releaseConfig.assets.some((asset) => /mac/i.test(`${asset.id} ${asset.platform} ${asset.format}`))) {
  errors.push('release.json: macOS must not be advertised as a downloadable asset')
}
const macClaimPatterns = [
  /\bmacOS\s+10\.\d/i,
  /\bUniversal\s*\(Intel\s*\+\s*Apple\s*Silicon\)/i,
  /\bGatekeeper\b/i,
  /\b\.dmg\b/i,
  /Apple Silicon/i,
]
for (const relFile of htmlFiles) {
  const raw = await readFile(path.join(DIST, relFile), 'utf8')
  const visible = visibleText(raw)
  for (const pattern of macClaimPatterns) {
    if (pattern.test(visible)) errors.push(`${relFile}: advertises an unavailable macOS package (${pattern})`)
  }
  if (/Windows,\s*macOS|\bmacOS\s*&\s*Linux|macOS\s+Universal/.test(raw)) errors.push(`${relFile}: lists macOS as a supported/downloadable platform`)
}

const redirectsFile = await readFile(path.join(DIST, '_redirects'), 'utf8')
for (const line of redirectsFile.split(/\r?\n/)) {
  const rule = line.trim()
  if (!rule || rule.startsWith('#')) continue
  const [, destination, code] = rule.split(/\s+/)
  if (code === '200') errors.push(`_redirects: 200 rewrite rules loop on Cloudflare Pages with clean URLs: ${rule}`)
  else if (/\.html(?:$|[?#])/.test(destination || '')) errors.push(`_redirects: point redirects at clean URLs, not ${destination}`)
}

// Sitemap coverage + image entries
const sitemap = await readFile(path.join(DIST, 'sitemap.xml'), 'utf8')
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
for (const page of htmlFiles.filter((f) => f !== '404.html')) {
  const expected = `${siteOrigin}${cleanPagePath(page)}`
  if (!locs.includes(expected)) errors.push(`Sitemap is missing ${expected}`)
}
if (locs.some((loc) => loc.includes('404'))) errors.push('Sitemap should not include 404.html')
if (locs.some((loc) => /\.html(?:$|[?#])/.test(loc))) errors.push('Sitemap should use clean page URLs, not .html')
if (!sitemap.includes('xmlns:image=') || !sitemap.includes('<image:image>')) errors.push('Sitemap is missing image entries')
if (!(await exists(path.join(DIST, config.ogImage.replace(/^\//, ''))))) warnings.push(`Open Graph default image not found yet: ${config.ogImage}`)

// robots.txt
const robots = await readFile(path.join(DIST, 'robots.txt'), 'utf8')
for (const needle of [`Sitemap: ${siteOrigin}/sitemap.xml`, 'llms.txt', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Allow: /']) {
  if (!robots.includes(needle)) errors.push(`robots.txt is missing "${needle}"`)
}

// LLM and machine-readable resources
const llms = await readFile(path.join(DIST, 'llms.txt'), 'utf8')
for (const needle of ['# AtlasGit', '## Key facts', '## Get AtlasGit', '## Pages (Markdown mirrors)', 'site.json', 'llms-full.txt', 'feed.json']) {
  if (!llms.includes(needle)) errors.push(`llms.txt is missing "${needle}"`)
}
for (const page of htmlFiles.filter((f) => f !== '404.html')) {
  const slug = page.replace(/\.html$/, '')
  if (!llms.includes(`${siteOrigin}/${slug}.md`)) errors.push(`llms.txt does not link the ${slug}.md mirror`)
}
const llmsFull = await readFile(path.join(DIST, 'llms-full.txt'), 'utf8')
if (llmsFull.length < 20000) errors.push('llms-full.txt looks too short')
for (const page of htmlFiles.filter((f) => f !== '404.html')) {
  const expected = `${siteOrigin}${cleanPagePath(page)}`
  if (!llmsFull.includes(`Source: ${expected}`)) errors.push(`llms-full.txt is missing ${page}`)
}

let site = null
try {
  site = JSON.parse(await readFile(path.join(DIST, 'site.json'), 'utf8'))
} catch (error) {
  errors.push(`site.json is invalid JSON: ${error.message}`)
}
if (site) {
  if (site.name !== config.siteName) errors.push('site.json name mismatch')
  if (!site.description || !site.license?.name) errors.push('site.json is missing core facts')
  if (!Array.isArray(site.downloads) || site.downloads.length !== releaseConfig.assets.length) errors.push('site.json downloads do not match release.json')
  if (Array.isArray(site.downloads)) {
    const expectedRepo = releaseConfig.repository
    const tags = new Set()
    for (const download of site.downloads) {
      const match = String(download.url || '').match(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/releases\/download\/([^/]+)\//)
      if (!match) errors.push(`site.json download ${download.id} is not a GitHub release asset URL`)
      else {
        if (match[1].toLowerCase() !== expectedRepo.toLowerCase()) errors.push(`site.json download ${download.id} points at ${match[1]}, expected ${expectedRepo}`)
        tags.add(match[2])
      }
    }
    if (tags.size > 1) errors.push(`site.json downloads resolve to multiple release tags: ${[...tags].join(', ')}`)
  }
  if (!Array.isArray(site.pages) || site.pages.length !== htmlFiles.length - 1) errors.push('site.json pages do not match indexable pages')
  if (Array.isArray(site.pages) && site.pages.some((page) => /\.html(?:$|[?#])/.test(page.url || ''))) errors.push('site.json page URLs should be clean, not .html')
  if (!site.resources?.llmsTxt || !site.resources?.securityTxt) errors.push('site.json resources incomplete')
}

try {
  const feedJson = JSON.parse(await readFile(path.join(DIST, 'feed.json'), 'utf8'))
  if (!feedJson.version || !Array.isArray(feedJson.items) || !feedJson.items.length) errors.push('feed.json is missing version or items')
} catch (error) {
  errors.push(`feed.json is invalid JSON: ${error.message}`)
}
const feedXml = await readFile(path.join(DIST, 'feed.xml'), 'utf8')
if (!feedXml.includes('<lastBuildDate>') || !feedXml.includes('<item>')) errors.push('feed.xml is missing lastBuildDate or items')

const securityTxt = await readFile(path.join(DIST, '.well-known/security.txt'), 'utf8')
for (const field of ['Contact:', 'Expires:', 'Canonical:']) {
  if (!securityTxt.includes(field)) errors.push(`security.txt is missing ${field}`)
}

const manifest = JSON.parse(await readFile(path.join(DIST, 'site.webmanifest'), 'utf8'))
if (!Array.isArray(manifest.screenshots) || manifest.screenshots.length < 1) errors.push('site.webmanifest is missing PWA screenshots')

const press = await readFile(path.join(DIST, 'press.html'), 'utf8').catch(() => '')
if (!press) errors.push('Missing dist/press.html')
else {
  for (const needle of ['press-assets', 'data-copy-text', 'og/index.jpg', 'site.json', 'llms.txt']) {
    if (!press.includes(needle)) errors.push(`press.html is missing "${needle}"`)
  }
}

// Tracked-file guard: local scratch folders and binary installers must never
// be committed or published, and media assets must not carry renamed third-party names.
try {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\0').filter(Boolean)
  const bannedBinary = new RegExp('(?:' + ['krak' + 'en', 'axo' + 'soft'].join('|') + ')[^/]*\\.(?:png|jpe?g|webp|gif|svg|pdf)$', 'i')
  const FORBIDDEN_TRACKED = [
    [/(^|\/)\.tmp(\/|$)/i, 'scratch path'],
    [bannedBinary, 'third-party product image asset'],
    [/\.(?:exe|msi|deb|rpm|appimage|dmg)$/i, 'binary installer/package'],
  ]
  for (const file of tracked) {
    for (const [pattern, label] of FORBIDDEN_TRACKED) {
      if (pattern.test(file)) errors.push(`${file}: tracked file is a ${label}`)
    }
  }
} catch {
  // git not available: other checks still run
}

for (const warning of warnings) console.warn(`warn: ${warning}`)
if (errors.length) {
  console.error(`Site check failed (${errors.length}):`)
  for (const error of errors) console.error(` - ${error}`)
  process.exit(1)
}
console.log(`Site check passed: ${htmlFiles.length} HTML pages, ${pageIds.size ? [...pageIds.values()].reduce((n, ids) => n + ids.size, 0) : 0} anchors, ${locs.length} sitemap URLs, ${htmlFiles.length - 1} Markdown mirrors, LLM/agent files present.`)
