import { XMLParser } from 'fast-xml-parser'
import { MAX_RSS_SOURCES, type RssSource } from '@/types/settings'

function normalizeHttpsCandidate(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null
    }
    if (parsed.protocol === 'http:') {
      parsed.protocol = 'https:'
    }
    return parsed.toString()
  } catch {
    return null
  }
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&apos;')
}

function createSourceId(url: string): string {
  let hash = 0
  for (let i = 0; i < url.length; i += 1) {
    hash = (hash * 31 + url.charCodeAt(i)) >>> 0
  }
  return `rss-${hash.toString(36)}`
}

interface OpmlOutlineNode {
  '@_text'?: string
  '@_title'?: string
  '@_xmlUrl'?: string
  '@_htmlUrl'?: string
  outline?: OpmlOutlineNode | OpmlOutlineNode[]
}

function collectOutlines(node: unknown, out: RssSource[]): void {
  if (!node) return
  if (Array.isArray(node)) {
    for (const item of node) {
      collectOutlines(item, out)
    }
    return
  }
  if (typeof node !== 'object') return

  const outline = node as OpmlOutlineNode
  const rawUrl = typeof outline['@_xmlUrl'] === 'string' ? outline['@_xmlUrl'] : ''
  const normalizedUrl = normalizeHttpsCandidate(rawUrl)
  if (normalizedUrl) {
    const rawName =
      (typeof outline['@_title'] === 'string' && outline['@_title']) ||
      (typeof outline['@_text'] === 'string' && outline['@_text']) ||
      new URL(normalizedUrl).hostname
    out.push({
      id: createSourceId(normalizedUrl),
      name: rawName.trim().slice(0, 200) || new URL(normalizedUrl).hostname,
      url: normalizedUrl,
      enabled: true,
    })
  }

  if (outline.outline) {
    collectOutlines(outline.outline, out)
  }
}

export function parseOpmlXml(xml: string): RssSource[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    trimValues: true,
    processEntities: false,
  })
  const parsed = parser.parse(xml) as { opml?: { body?: { outline?: unknown } } }
  const collected: RssSource[] = []
  collectOutlines(parsed?.opml?.body?.outline, collected)
  return dedupeRssSources(collected)
}

export function dedupeRssSources(sources: RssSource[]): RssSource[] {
  const seen = new Set<string>()
  const result: RssSource[] = []
  for (const source of sources) {
    const key = source.url.trim().replace(/\/+$/, '').toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    result.push(source)
    if (result.length >= MAX_RSS_SOURCES) break
  }
  return result
}

export function mergeRssSources(existing: RssSource[], incoming: RssSource[]): {
  merged: RssSource[]
  addedCount: number
} {
  const merged = dedupeRssSources([...existing, ...incoming])
  return {
    merged,
    addedCount: Math.max(0, merged.length - dedupeRssSources(existing).length),
  }
}

export function exportOpmlXml(sources: RssSource[], title = 'Shaking Head News Subscriptions'): string {
  const now = new Date().toUTCString()
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<opml version="2.0">',
    '  <head>',
    `    <title>${escapeXmlAttr(title)}</title>`,
    `    <dateCreated>${escapeXmlAttr(now)}</dateCreated>`,
    '  </head>',
    '  <body>',
  ]

  for (const source of sources) {
    const name = escapeXmlAttr(source.name)
    const xmlUrl = escapeXmlAttr(source.url)
    lines.push(`    <outline text="${name}" title="${name}" type="rss" xmlUrl="${xmlUrl}" />`)
  }

  lines.push('  </body>', '</opml>')
  return lines.join('\n')
}
