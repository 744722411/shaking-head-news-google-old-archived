import { NextRequest, NextResponse } from 'next/server'
import { HOT_BOARD_KEYS, type HotBoardKey } from '@/types/news'
import { getHotBoard } from '@/lib/server/aggregator'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const BOARD_KEY_SET = new Set<string>(HOT_BOARD_KEYS)

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ key: string }> }
) {
  const { key } = await context.params
  if (!BOARD_KEY_SET.has(key)) {
    return NextResponse.json(
      { ok: false, error: `不支持的热榜类型: ${key}` },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  const refresh = request.nextUrl.searchParams.get('refresh') === '1'
  const boardKey = key as HotBoardKey

  try {
    const items = await getHotBoard(boardKey, refresh)
    return NextResponse.json(
      {
        ok: true,
        key: boardKey,
        generatedAt: new Date().toISOString(),
        items,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': refresh
            ? 'no-store'
            : 'public, s-maxage=180, stale-while-revalidate=300',
        },
      }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : '热榜拉取失败'
    return NextResponse.json(
      { ok: false, key: boardKey, items: [], error: message },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
