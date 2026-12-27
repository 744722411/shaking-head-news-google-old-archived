import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clearAggregatorCache,
  fetchDaily60sRaw,
  getHomeData,
  getShanghaiDateParts,
} from '@/lib/server/aggregator'

describe('aggregator', () => {
  afterEach(() => {
    clearAggregatorCache()
    vi.restoreAllMocks()
  })

  it('falls back from day 0 (404) to previous day for 60s daily brief', async () => {
    const day0 = getShanghaiDateParts(0).iso
    const dayMinus1 = getShanghaiDateParts(-1).iso

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes(day0)) {
        return new Response('Not Found', { status: 404 })
      }
      if (url.includes(dayMinus1)) {
        return new Response(
          JSON.stringify({
            date: dayMinus1,
            news: ['1. 第一条简报测试内容', '2. 第二条简报测试内容'],
            lunar_date: '丙午年十一月十八',
            tip: '保持好心情',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      }
      return new Response('Not Found', { status: 404 })
    })

    const result = await fetchDaily60sRaw()
    expect(result.date).toBe(dayMinus1)
    expect(result.news.length).toBe(2)
    expect(result.lunarDate).toBe('丙午年十一月十八')
    expect(result.tip).toBe('保持好心情')
    expect(fetchMock).toHaveBeenCalled()
  })

  it('tolerates partial upstream failure in getHomeData and records errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()

      // Simulate Weibo failure
      if (url.includes('weibo.com')) {
        throw new Error('Weibo upstream timeout')
      }

      // 60s success
      if (url.includes('60s-static-host')) {
        return new Response(
          JSON.stringify({
            date: '2026-12-27',
            news: ['新闻条目 A', '新闻条目 B'],
            tip: '测试微语',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      }

      // AI news fallback to IT之家 RSS
      if (url.includes('ai-bot.cn')) {
        return new Response('Service Unavailable', { status: 503 })
      }
      if (url.includes('ithome.com/rss')) {
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>
          <rss version="2.0"><channel><title>IT之家</title>
          <item><title>AI 测试新闻</title><link>https://www.ithome.com/1.htm</link><description>摘要</description><pubDate>Sun, 27 Dec 2026 08:00:00 GMT</pubDate></item>
          </channel></rss>`,
          { status: 200, headers: { 'content-type': 'application/xml' } }
        )
      }

      // Bilibili success
      if (url.includes('bilibili.com')) {
        return new Response(
          JSON.stringify({ list: [{ hot_id: 'b1', keyword: 'B站热门测试' }] }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      }

      // Zhihu success
      if (url.includes('zhihu.com')) {
        return new Response(
          JSON.stringify({
            data: [
              {
                detail_text: '120万热度',
                target: {
                  title: '知乎热门测试',
                  excerpt: '测试摘要',
                  url: 'https://api.zhihu.com/questions/12345',
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      }

      return new Response('Not Found', { status: 404 })
    })

    const home = await getHomeData({ refresh: true })
    expect(home.ok).toBe(true)
    expect(home.daily60s?.news.length).toBe(2)
    expect(home.aiNews?.provider).toBe('ithome')
    expect(home.aiNews?.news.length).toBe(1)
    expect(home.boards.bili.length).toBe(1)
    expect(home.boards.zhihu.length).toBe(1)
    expect(home.boards.weibo).toEqual([])
    expect(home.errors.some((e) => e.source === 'weibo')).toBe(true)
  })
})
