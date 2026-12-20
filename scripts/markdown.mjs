/**
 * Small dependency-free HTML → Markdown converter used by the build to
 * publish clean, LLM-friendly Markdown mirrors of every page.
 */

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])
const SKIP_TAGS = new Set(['script', 'style', 'svg', 'nav', 'dialog', 'button', 'form', 'template', 'noscript', 'canvas', 'select', 'textarea'])
const BLOCK_TAGS = new Set(['address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'dd', 'dt', 'fieldset', 'figcaption', 'figure', 'footer', 'header', 'main', 'p', 'section', 'table', 'tbody', 'thead', 'tr', 'td', 'th'])

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
  mdash: '—',
  ndash: '–',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™',
  times: '×',
  middot: '·',
  rarr: '→',
  larr: '←',
  uarr: '↑',
  darr: '↓',
  check: '✓',
}

export function decodeEntities(value = '') {
  return String(value).replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g, (match, entity) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = Number.parseInt(entity.slice(2), 16)
      return Number.isFinite(code) ? String.fromCodePoint(code) : match
    }
    if (entity.startsWith('#')) {
      const code = Number.parseInt(entity.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : match
    }
    return Object.hasOwn(NAMED_ENTITIES, entity) ? NAMED_ENTITIES[entity] : match
  })
}

function parseAttrs(source = '') {
  const attrs = {}
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g
  for (const match of source.matchAll(re)) {
    const key = match[1].toLowerCase()
    const raw = match[2] ?? match[3] ?? match[4] ?? ''
    attrs[key] = decodeEntities(raw)
  }
  return attrs
}

function parseHtml(html) {
  const root = { type: 'root', tag: '#root', attrs: {}, children: [] }
  const stack = [root]
  const tokens = String(html).match(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/?[a-zA-Z][^>]*>|[^<]+/g) || []

  for (const token of tokens) {
    if (token.startsWith('<!--') || token.startsWith('<![CDATA[')) continue
    if (!token.startsWith('<')) {
      stack[stack.length - 1].children.push({ type: 'text', value: token })
      continue
    }
    const tagMatch = token.match(/^<\s*(\/?)\s*([a-zA-Z0-9:-]+)([\s\S]*?)\/?\s*>$/)
    if (!tagMatch) {
      stack[stack.length - 1].children.push({ type: 'text', value: token })
      continue
    }
    const closing = Boolean(tagMatch[1])
    const tag = tagMatch[2].toLowerCase()
    if (closing) {
      for (let index = stack.length - 1; index > 0; index -= 1) {
        if (stack[index].tag === tag) {
          stack.length = index
          break
        }
      }
      continue
    }
    const attrs = parseAttrs(tagMatch[3])
    const node = { type: 'element', tag, attrs, children: [] }
    stack[stack.length - 1].children.push(node)
    const selfClosing = /\/\s*>$/.test(token)
    if (!VOID_TAGS.has(tag) && !selfClosing) stack.push(node)
  }
  return root
}

const collapse = (value = '') => String(value).replace(/\s+/g, ' ')
const textOf = (node) => {
  if (!node) return ''
  if (node.type === 'text') return decodeEntities(node.value)
  return (node.children || []).map(textOf).join('')
}
const isElement = (node, tag) => node && node.type === 'element' && node.tag === tag
const hasClass = (node, name) => String(node?.attrs?.class || '').split(/\s+/).includes(name)

function resolveUrl(href, ctx) {
  const value = String(href || '').trim()
  if (!value) return ''
  if (value.startsWith('#')) return `${ctx.canonical}${value}`
  if (value.startsWith('/')) return `${ctx.siteOrigin}${value}`
  return value
}

function wrapInline(inner, marker) {
  const value = String(inner || '')
  if (!value.trim()) return value
  const lead = value.match(/^\s*/)?.[0] || ''
  const trail = value.match(/\s*$/)?.[0] || ''
  const core = value.slice(lead.length, value.length - trail.length)
  return `${lead}${marker}${core}${marker}${trail}`
}

function renderList(node, ctx, ordered, depth = 0) {
  const items = node.children.filter((child) => isElement(child, 'li'))
  const indent = '  '.repeat(depth)
  const lines = []
  items.forEach((item, index) => {
    const marker = ordered ? `${index + 1}.` : '-'
    const parts = []
    let inlineBuffer = ''
    for (const child of item.children) {
      if (isElement(child, 'ul') || isElement(child, 'ol')) {
        if (inlineBuffer.trim()) {
          parts.push(collapse(inlineBuffer).trim())
          inlineBuffer = ''
        }
        parts.push('\n' + renderList(child, ctx, child.tag === 'ol', depth + 1).trimEnd())
      } else if (isElement(child, 'p')) {
        inlineBuffer += ' ' + renderInline(child.children, ctx)
      } else if (isElement(child, 'div') || isElement(child, 'section')) {
        inlineBuffer += ' ' + renderInline(child.children, ctx)
      } else {
        inlineBuffer += renderInline([child], ctx)
      }
    }
    if (inlineBuffer.trim()) parts.push(collapse(inlineBuffer).trim())
    let body = parts.join('\n').replace(/\n{2,}/g, '\n').trim()
    const bodyLines = body.split('\n')
    const continuation = `${indent}  `
    lines.push(`${indent}${marker} ${bodyLines[0]}${bodyLines.length > 1 ? '\n' + bodyLines.slice(1).map((line) => (line.startsWith('  ') ? `${indent}  ${line.trimStart()}` : continuation + line)).join('\n') : ''}`)
  })
  return lines.join('\n') + '\n\n'
}

function renderTable(node, ctx) {
  const rows = []
  const collectRows = (current) => {
    for (const child of current.children || []) {
      if (isElement(child, 'tr')) {
        const cells = child.children.filter((cell) => isElement(cell, 'td') || isElement(cell, 'th'))
        rows.push(cells.map((cell) => collapse(renderInline(cell.children, ctx)).trim().replace(/\|/g, '\\|')))
      } else if (child.type === 'element') {
        collectRows(child)
      }
    }
  }
  collectRows(node)
  if (!rows.length) return '\n\n'
  const width = Math.max(...rows.map((row) => row.length))
  const normalizeRow = (row) => {
    const copy = [...row]
    while (copy.length < width) copy.push('')
    return `| ${copy.join(' | ')} |`
  }
  const header = normalizeRow(rows[0])
  const divider = `| ${Array(width).fill('---').join(' | ')} |`
  const body = rows.slice(1).map(normalizeRow).join('\n')
  return `\n\n${header}\n${divider}${body ? '\n' + body : ''}\n\n`
}

function renderDetails(node, ctx) {
  const summaryNode = node.children.find((child) => isElement(child, 'summary'))
  const rest = node.children.filter((child) => child !== summaryNode)
  const question = collapse(renderInline(summaryNode ? summaryNode.children : [], ctx)).trim()
  const answer = renderBlocks(rest, ctx).trim()
  if (hasClass(node, 'faq-item')) {
    return `\n\n### ${question}\n\n${answer}\n\n`
  }
  return `\n\n**${question}**\n\n${answer}\n\n`
}

function renderInline(nodes, ctx) {
  return nodes.map((node) => renderNode(node, ctx, 'inline')).join('')
}

function renderNode(node, ctx, mode = 'block') {
  if (!node) return ''
  if (node.type === 'text') {
    return collapse(decodeEntities(node.value))
  }
  if (node.type !== 'element') return (node.children || []).map((child) => renderNode(child, ctx, mode)).join('')
  const { tag, attrs } = node
  if (SKIP_TAGS.has(tag)) return ''
  if (attrs['aria-hidden'] === 'true') return ''
  if (tag === 'aside' && hasClass(node, 'docs-toc')) return ''

  if (/^h[1-6]$/.test(tag)) {
    const level = Number(tag[1])
    // Buttons inside headings are only decorative controls.
    const text = collapse(node.children.map((child) => renderNode(child, ctx, 'heading')).join('')).trim()
    return text ? `\n\n${'#'.repeat(level)} ${text}\n\n` : ''
  }
  switch (tag) {
    case 'p':
      return `\n\n${renderInline(node.children, ctx).trim()}\n\n`
    case 'br':
      return mode === 'heading' || mode === 'table' ? ' ' : '  \n'
    case 'hr':
      return '\n\n---\n\n'
    case 'strong':
    case 'b':
      return wrapInline(renderInline(node.children, ctx), '**')
    case 'em':
    case 'i':
      return wrapInline(renderInline(node.children, ctx), '*')
    case 'del':
    case 's':
      return wrapInline(renderInline(node.children, ctx), '~~')
    case 'a': {
      const inner = renderInline(node.children, ctx).trim()
      const href = resolveUrl(attrs.href, ctx)
      if (!href) return inner
      return `[${inner || href}](${href})`
    }
    case 'img': {
      const alt = collapse(attrs.alt || '').trim()
      if (!alt) return ''
      const src = resolveUrl(attrs.src, ctx)
      return src ? `![${alt}](${src})` : alt
    }
    case 'code': {
      const raw = textOf(node)
      if (raw.includes('`')) return `\`\` ${raw} \`\``
      return `\`${raw}\``
    }
    case 'pre': {
      const raw = textOf(node).replace(/\r\n?/g, '\n').replace(/^\n+|\n+$/g, '')
      const lang = attrs.class?.match(/language-([a-z0-9-]+)/i)?.[1] || ''
      return `\n\n\`\`\`${lang}\n${raw}\n\`\`\`\n\n`
    }
    case 'blockquote': {
      const inner = renderBlocks(node.children, ctx).trim()
      return `\n\n${inner.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n')}\n\n`
    }
    case 'ul':
      return '\n\n' + renderList(node, ctx, false)
    case 'ol':
      return '\n\n' + renderList(node, ctx, true)
    case 'table':
      return renderTable(node, ctx)
    case 'details':
      return renderDetails(node, ctx)
    case 'summary':
      return wrapInline(renderInline(node.children, ctx), '**')
    case 'figcaption':
      return `\n\n*${renderInline(node.children, ctx).trim()}*\n\n`
    case 'dt':
      return `\n\n**${renderInline(node.children, ctx).trim()}**\n`
    case 'dd':
      return `${renderInline(node.children, ctx).trim()}\n`
    case 'kbd': {
      const inner = renderInline(node.children, ctx).trim()
      return inner ? `\`${inner}\`` : ''
    }
    default: {
      if (BLOCK_TAGS.has(tag)) {
        const inner = renderBlocks(node.children, ctx)
        return `\n\n${inner.trim()}\n\n`
      }
      return renderInline(node.children, ctx)
    }
  }
}

function renderBlocks(nodes, ctx) {
  return nodes.map((node) => renderNode(node, ctx, 'block')).join('')
}

function normalizeMarkdown(value) {
  return String(value)
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+/, '')
    .trimEnd() + '\n'
}

export function htmlToMarkdown(html, { siteOrigin = '', canonical = '' } = {}) {
  const ctx = { siteOrigin: String(siteOrigin).replace(/\/$/, ''), canonical }
  const tree = parseHtml(html)
  return normalizeMarkdown(renderBlocks(tree.children, ctx))
}
