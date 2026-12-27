import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { parseFeedXml } from '@/lib/server/rss'
import { SsrfError, safeFetchRssXml } from '@/lib/server/ssrf'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const RequestBodySchema = z.object({
  url: z.string().trim().min(1, '请提供 RSS 订阅地址').max(2048),
})

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { ok: false, error: '请求体必须为合法 JSON' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  const parsedBody = RequestBodySchema.safeParse(body)
  if (!parsedBody.success) {
    return NextResponse.json(
      { ok: false, error: parsedBody.error.issues[0]?.message || '请求参数无效' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  try {
    const { finalUrl, xml } = await safeFetchRssXml(parsedBody.data.url)
    const feed = parseFeedXml(xml, finalUrl, 30)
    return NextResponse.json(
      {
        ok: true,
        feedTitle: feed.feedTitle,
        feedUrl: finalUrl,
        items: feed.items,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    if (error instanceof SsrfError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: error.status, headers: { 'Cache-Control': 'no-store' } }
      )
    }
    const message = error instanceof Error ? error.message : 'RSS 解析失败'
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
