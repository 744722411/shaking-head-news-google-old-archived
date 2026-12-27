import { describe, expect, it } from 'vitest'
import { exportOpmlXml, mergeRssSources, parseOpmlXml } from '@/lib/opml'

describe('OPML import/export', () => {
  it('parses nested outline xmlUrl entries, dedupes, and exports OPML 2.0', () => {
    const sampleOpml = `<?xml version="1.0" encoding="UTF-8"?>
    <opml version="2.0">
      <head><title>My Feeds</title></head>
      <body>
        <outline text="Tech">
          <outline text="IT之家" title="IT之家" xmlUrl="https://www.ithome.com/rss/" />
          <outline text="36Kr" xmlUrl="https://36kr.com/feed" />
          <outline text="Duplicate" xmlUrl="https://www.ithome.com/rss" />
        </outline>
      </body>
    </opml>`

    const parsed = parseOpmlXml(sampleOpml)
    expect(parsed).toHaveLength(2)
    expect(parsed[0].name).toBe('IT之家')
    expect(parsed[1].url).toBe('https://36kr.com/feed')

    const { merged, addedCount } = mergeRssSources(parsed, [
      { id: 'new-1', name: '少数派', url: 'https://sspai.com/feed', enabled: true },
    ])
    expect(addedCount).toBe(1)
    expect(merged).toHaveLength(3)

    const exported = exportOpmlXml(merged)
    expect(exported).toContain('<opml version="2.0">')
    expect(exported).toContain('xmlUrl="https://sspai.com/feed"')

    const reparsed = parseOpmlXml(exported)
    expect(reparsed).toHaveLength(3)
  })
})
