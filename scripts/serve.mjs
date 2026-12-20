#!/usr/bin/env node
/** Minimal dependency-free static preview server for the built dist/ folder. */
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const PORT = Number(process.env.PORT || 4173)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
}

async function resolveFile(requestPath) {
  const clean = decodeURIComponent((requestPath || '/').split('?')[0]).replaceAll('\\', '/')
  if (clean.includes('\0')) return null
  const relative = clean.replace(/^\/+/, '')
  let target = path.resolve(DIST, relative || 'index.html')
  if (!target.startsWith(DIST)) return null

  try {
    const info = await stat(target)
    if (info.isDirectory()) target = path.join(target, 'index.html')
  } catch {
    if (!path.extname(target)) {
      const html = `${target}.html`
      try {
        const info = await stat(html)
        if (info.isFile()) return html
      } catch {
        /* fall through */
      }
    }
    return null
  }

  try {
    const info = await stat(target)
    return info.isFile() ? target : null
  } catch {
    return null
  }
}

export function startServer(port = PORT) {
  const server = createServer(async (request, response) => {
    const file = await resolveFile(request.url)
    if (!file) {
      try {
        const notFound = await readFile(path.join(DIST, '404.html'))
        response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
        response.end(notFound)
      } catch {
        response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
        response.end('Not found')
      }
      return
    }
    const body = await readFile(file)
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream'
    const immutable = file.startsWith(path.join(DIST, 'assets'))
    response.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    })
    response.end(body)
  })
  return server.listen(port, () => {
    console.log(`AtlasGit site preview: http://localhost:${port}/`)
  })
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer()
}
