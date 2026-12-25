#!/usr/bin/env node
/**
 * Resolve the latest published GitHub release for the AtlasGit repository.
 *
 * The site has no hardcoded release URLs, versions, sizes or checksums.
 * `release.json` only describes which platform assets to look for (by glob
 * pattern) and their display metadata. At build time this module asks GitHub
 * for the latest release, matches every configured asset, and derives the
 * download URL, size, byte count and SHA-256 digest from the live release.
 *
 * Primary source: GitHub REST API (/releases/latest), with an optional
 * GITHUB_TOKEN for authenticated requests. If the API is unavailable, it
 * falls back to the public GitHub release pages and asset download headers.
 * A successful result is cached in `.cache/latest-release.json` (git-ignored)
 * so an offline build can still fall back to the last known release.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const USER_AGENT = 'atlasgit-website-build'
const API_VERSION = '2022-11-28'
const REQUEST_TIMEOUT_MS = 15000
const CACHE_FILE = path.join('.cache', 'latest-release.json')

const globToRegExp = (pattern) => {
  let source = '^'
  for (const char of pattern) {
    if (char === '*') source += '.*'
    else if (char === '?') source += '.'
    else source += char.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')
  }
  return new RegExp(`${source}$`, 'i')
}

export const formatBytes = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(2)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${bytes} B`
}

const normalizeDigest = (value) => {
  if (!value) return ''
  const hex = String(value).replace(/^sha256:/i, '').trim()
  return /^[0-9a-f]{64}$/i.test(hex) ? hex.toUpperCase() : ''
}

const decodeEntities = (value = '') =>
  String(value)
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")

async function request(url, options = {}, fetchImpl = fetch) {
  return fetchImpl(url, {
    ...options,
    headers: {
      'User-Agent': USER_AGENT,
      ...(options.headers || {}),
    },
    signal: options.signal || AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
}

async function fetchFromApi(repository, token, fetchImpl) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': API_VERSION,
  }
  if (token) headers.Authorization = `Bearer ${token}`
  const response = await request(`https://api.github.com/repos/${repository}/releases/latest`, { headers }, fetchImpl)
  if (!response.ok) throw new Error(`GitHub API returned HTTP ${response.status}`)
  const data = await response.json()
  if (!data || typeof data.tag_name !== 'string' || !Array.isArray(data.assets)) {
    throw new Error('GitHub API returned an unexpected release payload')
  }
  const tag = data.tag_name
  return {
    source: 'api',
    tag,
    url: data.html_url || `https://github.com/${repository}/releases/tag/${encodeURIComponent(tag)}`,
    publishedAt: data.published_at || data.created_at || data.updated_at || '',
    assets: data.assets.map((asset) => ({
      name: asset.name,
      url:
        asset.browser_download_url ||
        `https://github.com/${repository}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(asset.name)}`,
      bytes: Number(asset.size) || 0,
      sha256: normalizeDigest(asset.digest),
    })),
  }
}

async function fetchFromWeb(repository, fetchImpl) {
  const latest = await request(`https://github.com/${repository}/releases/latest`, { redirect: 'manual' }, fetchImpl)
  const location = latest.headers.get('location') || ''
  const tagMatch = location.match(/\/releases\/tag\/([^/?#]+)/)
  if (!tagMatch) throw new Error(`GitHub release redirect did not include a tag (HTTP ${latest.status})`)
  const tag = decodeURIComponent(tagMatch[1])

  const [tagResponse, assetsResponse] = await Promise.all([
    request(`https://github.com/${repository}/releases/tag/${encodeURIComponent(tag)}`, {}, fetchImpl),
    request(`https://github.com/${repository}/releases/expanded_assets/${encodeURIComponent(tag)}`, {}, fetchImpl),
  ])
  if (!assetsResponse.ok) throw new Error(`GitHub release asset list returned HTTP ${assetsResponse.status}`)
  const assetsHtml = await assetsResponse.text()
  const tagHtml = tagResponse.ok ? await tagResponse.text() : ''

  const dateMatch =
    tagHtml.match(/released this[\s\S]{0,2000}?<relative-time[^>]*datetime="([^"]+)"/i) ||
    tagHtml.match(/<relative-time[^>]*datetime="([^"]+)"/i)
  if (!dateMatch) throw new Error('Could not find the release publish time on GitHub')

  const blocks = assetsHtml.match(/<li[^>]*class="[^"]*\bBox-row\b[^"]*"[^>]*>[\s\S]*?<\/li>/gi) || []
  const assets = []
  for (const block of blocks) {
    const hrefMatch = block.match(/href="([^"]*\/releases\/download\/[^"]+)"/i)
    if (!hrefMatch) continue
    const href = decodeEntities(hrefMatch[1])
    const cleanPath = href.split(/[?#]/)[0]
    const encodedName = cleanPath.split('/').pop() || ''
    if (!encodedName) continue
    const name = decodeURIComponent(encodedName)
    const digestMatch = block.match(/sha256:([0-9a-f]{64})/i)
    const sizeMatch = block.match(/\b(\d+(?:\.\d+)?\s?(?:B|KB|MB|GB))\b/i)
    assets.push({
      name,
      url: href.startsWith('http') ? href : `https://github.com${href}`,
      bytes: 0,
      sizeText: sizeMatch ? sizeMatch[1].replace(/\s+/g, ' ') : '',
      sha256: normalizeDigest(digestMatch?.[0]),
    })
  }
  if (!assets.length) throw new Error('No release assets found on GitHub')

  return {
    source: 'web',
    tag,
    url: `https://github.com/${repository}/releases/tag/${encodeURIComponent(tag)}`,
    publishedAt: dateMatch[1],
    assets,
  }
}

async function fetchContentLength(url, fetchImpl) {
  try {
    const response = await request(url, { method: 'HEAD', redirect: 'follow' }, fetchImpl)
    if (!response.ok) return 0
    const length = Number(response.headers.get('content-length'))
    return Number.isFinite(length) && length > 0 ? length : 0
  } catch {
    return 0
  }
}

async function fetchChecksumMap(assets, fetchImpl) {
  const checksumAsset = assets.find((asset) => /^sha256sums\.txt$/i.test(asset.name))
  if (!checksumAsset) return new Map()
  try {
    const response = await request(checksumAsset.url, { redirect: 'follow' }, fetchImpl)
    if (!response.ok) return new Map()
    const text = await response.text()
    const map = new Map()
    for (const line of text.split(/\r?\n/)) {
      const match = line.trim().match(/^([0-9a-f]{64})\s+\*?(.+)$/i)
      if (!match) continue
      const file = match[2].replaceAll('\\', '/').split('/').pop()?.trim()
      if (file) map.set(file.toLowerCase(), match[1].toUpperCase())
    }
    return map
  } catch {
    return new Map()
  }
}

function readCache(root) {
  return readFile(path.join(root, CACHE_FILE), 'utf8')
    .then((raw) => {
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed.tag !== 'string' || !Array.isArray(parsed.assets)) throw new Error('invalid cache')
      return { ...parsed, source: 'cache' }
    })
    .catch(() => null)
}

async function writeCache(root, raw) {
  try {
    const file = path.join(root, CACHE_FILE)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, `${JSON.stringify(raw, null, 2)}\n`, 'utf8')
  } catch {
    // Cache is best-effort only; a write failure must not break a build.
  }
}

export async function loadLatestRelease({ root, config, releaseConfig = {}, fetchImpl = fetch } = {}) {
  if (!Array.isArray(releaseConfig.assets) || !releaseConfig.assets.length) {
    throw new Error('release.json is missing release asset definitions.')
  }
  const repository =
    releaseConfig.repository ||
    (config?.githubUrl || '').match(/github\.com\/([^/]+\/[^/#?]+)/)?.[1]?.replace(/\.git$/, '')
  if (!repository) throw new Error('release.json is missing the GitHub repository to query.')

  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''
  let raw = null
  let apiError = null
  try {
    raw = await fetchFromApi(repository, token, fetchImpl)
  } catch (error) {
    apiError = error
    try {
      raw = await fetchFromWeb(repository, fetchImpl)
    } catch (webError) {
      raw = await readCache(root)
      if (!raw) {
        throw new Error(
          `Could not resolve the latest GitHub release for ${repository}: API (${apiError.message}); web (${webError.message}).`,
        )
      }
      console.warn(
        `warn: could not fetch the latest GitHub release for ${repository} (${apiError.message}; ${webError.message}); using cached ${raw.tag}.`,
      )
    }
  }

  if (!raw.publishedAt) throw new Error(`Latest release ${raw.tag} has no publish timestamp.`)

  // Match configured platform definitions against the live asset names.
  const matched = []
  for (const definition of releaseConfig.assets) {
    if (!definition.pattern) throw new Error(`release.json asset "${definition.id}" is missing a filename pattern.`)
    const matcher = globToRegExp(definition.pattern)
    const candidates = raw.assets.filter((asset) => matcher.test(asset.name))
    if (!candidates.length) {
      const available = raw.assets.map((asset) => asset.name).join(', ')
      throw new Error(
        `Latest release ${raw.tag} has no asset matching "${definition.pattern}" for ${definition.id}. Available: ${available}`,
      )
    }
    if (candidates.length > 1) {
      throw new Error(
        `Latest release ${raw.tag} has multiple assets matching "${definition.pattern}" for ${definition.id}: ${candidates
          .map((asset) => asset.name)
          .join(', ')}`,
      )
    }
    matched.push({ definition, asset: candidates[0] })
  }

  let checksums = null
  const needsChecksums = matched.some(({ asset }) => !asset.sha256)
  if (needsChecksums) checksums = await fetchChecksumMap(raw.assets, fetchImpl)

  await Promise.all(
    matched.map(async ({ asset }) => {
      if (!asset.bytes) {
        asset.bytes = await fetchContentLength(asset.url, fetchImpl)
      }
      if (!asset.sha256 && checksums) {
        asset.sha256 = checksums.get(asset.name.toLowerCase()) || ''
      }
    }),
  )

  const assets = matched.map(({ definition, asset }) => {
    const bytes = Number(asset.bytes) || 0
    return {
      id: definition.id,
      baseId: definition.baseId || definition.id,
      platform: definition.platform,
      arch: definition.arch,
      format: definition.format,
      badge: definition.badge,
      label: definition.label,
      recommended: Boolean(definition.recommended),
      status: definition.status || '',
      url: asset.url,
      size: bytes ? formatBytes(bytes) : asset.sizeText || '',
      bytes,
      sha256: asset.sha256 || '',
    }
  })

  if (raw.source !== 'cache') await writeCache(root, raw)

  const publishedAt = raw.publishedAt
  const releaseDate = String(publishedAt).slice(0, 10)
  const windows = assets.find((asset) => asset.id === 'windows') || assets.find((asset) => asset.recommended) || assets[0]
  const releaseUrl = raw.url || `https://github.com/${repository}/releases/tag/${encodeURIComponent(raw.tag)}`

  return {
    source: raw.source,
    repository,
    tag: raw.tag,
    releaseDate,
    publishedAt,
    releaseUrl,
    githubReleasesUrl: config?.githubReleasesUrl || `https://github.com/${repository}/releases/latest`,
    notes: releaseConfig.notes || 'Latest AtlasGit release for Windows and Linux.',
    assets,
    installer: windows
      ? {
          platform: windows.platform,
          size: windows.size,
          bytes: windows.bytes,
          license: config?.license || 'MIT',
          sha256: windows.sha256,
          directAssetUrl: windows.url,
        }
      : null,
  }
}
