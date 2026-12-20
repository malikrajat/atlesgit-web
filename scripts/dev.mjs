#!/usr/bin/env node
/** Build, serve and rebuild on changes to src/, site.config.json or release.json. */
import { watch } from 'node:fs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { startServer } from './serve.mjs'

const execFileAsync = promisify(execFile)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

async function build() {
  try {
    const { stdout } = await execFileAsync(process.execPath, ['build.mjs'], { cwd: ROOT })
    process.stdout.write(stdout)
  } catch (error) {
    console.error(error.stdout || '')
    console.error(error.stderr || error.message)
  }
}

await build()
startServer()

let timer
const changed = (_event, file) => {
  if (file && /[\\/](dist|node_modules|\.qa)[\\/]/.test(file)) return
  clearTimeout(timer)
  timer = setTimeout(build, 180)
}
watch(path.join(ROOT, 'src'), { recursive: true }, changed)
watch(path.join(ROOT, 'site.config.json'), changed)
watch(path.join(ROOT, 'release.json'), changed)
console.log('Watching src/, site.config.json and release.json for changes…')
