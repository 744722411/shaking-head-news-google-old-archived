import { NextRequest, NextResponse } from 'next/server'
import { getHomeData } from '@/lib/server/aggregator'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const refresh = request.nextUrl.searchParams.get('refresh') === '1'
  const payload = await getHomeData({ refresh })

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      'Cache-Control': refresh
        ? 'no-store'
        : 'public, s-maxage=120, stale-while-revalidate=300',
    },
  })
}
