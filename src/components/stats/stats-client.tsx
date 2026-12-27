'use client'

import { Activity, Clock, RotateCw, TrendingUp } from 'lucide-react'
import { useAppSettings } from '@/components/app-settings-provider'
import { useI18n } from '@/lib/i18n'
import { formatMinutes, formatShortDate, getRecentDateKeys } from '@/lib/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function StatsClient() {
  const { t } = useI18n()
  const { statsMap, todayStats } = useAppSettings()

  const recentKeys = getRecentDateKeys(7)
  const series = recentKeys.map((dateKey) => {
    const entry = statsMap[dateKey]
    return {
      dateKey,
      label: formatShortDate(dateKey),
      minutes: entry ? entry.readingSeconds / 60 : 0,
      rotations: entry?.rotationCount ?? 0,
    }
  })

  const totalMinutes7d = series.reduce((sum, item) => sum + item.minutes, 0)
  const totalRotations7d = series.reduce((sum, item) => sum + item.rotations, 0)
  const maxMinutes = Math.max(1, ...series.map((item) => item.minutes))
  const maxRotations = Math.max(1, ...series.map((item) => item.rotations))

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t('statsTitle')}</h1>
        <p className="mt-1.5 text-sm text-[hsl(var(--muted-foreground))]">{t('statsSubtitle')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[hsl(var(--primary))]" />
              今日阅读时长
            </CardDescription>
            <CardTitle className="font-mono text-3xl">
              {formatMinutes(todayStats.readingSeconds)}
              <span className="ml-1 text-sm font-normal text-[hsl(var(--muted-foreground))]">
                分钟
              </span>
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <RotateCw className="h-4 w-4 text-[hsl(var(--primary))]" />
              今日旋转提醒
            </CardDescription>
            <CardTitle className="font-mono text-3xl">
              {todayStats.rotationCount}
              <span className="ml-1 text-sm font-normal text-[hsl(var(--muted-foreground))]">
                次
              </span>
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-[hsl(var(--secondary))]" />
              近 7 天累计时长
            </CardDescription>
            <CardTitle className="font-mono text-3xl">
              {formatMinutes(totalMinutes7d * 60)}
              <span className="ml-1 text-sm font-normal text-[hsl(var(--muted-foreground))]">
                分钟
              </span>
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-[hsl(var(--secondary))]" />
              近 7 天提醒总计
            </CardDescription>
            <CardTitle className="font-mono text-3xl">
              {totalRotations7d}
              <span className="ml-1 text-sm font-normal text-[hsl(var(--muted-foreground))]">
                次
              </span>
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">近 7 天阅读时长（分钟）</CardTitle>
            <CardDescription>纯 CSS 柱状图展示，零重型图表依赖。</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-48 items-end justify-between gap-2 pt-6">
              {series.map((item) => {
                const heightPct = Math.max(item.minutes > 0 ? 8 : 3, (item.minutes / maxMinutes) * 100)
                return (
                  <div key={item.dateKey} className="flex flex-1 flex-col items-center gap-2">
                    <span className="font-mono text-[11px] text-[hsl(var(--muted-foreground))]">
                      {item.minutes > 0 ? formatMinutes(item.minutes * 60) : '0'}
                    </span>
                    <div className="flex h-32 w-full items-end justify-center">
                      <div
                        className="w-full max-w-[34px] rounded-t-md bg-[hsl(var(--primary))] transition-all duration-300"
                        style={{ height: `${heightPct}%` }}
                        title={`${item.dateKey}: ${formatMinutes(item.minutes * 60)} 分钟`}
                      />
                    </div>
                    <span className="text-xs text-[hsl(var(--muted-foreground))]">{item.label}</span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">近 7 天旋转提醒（次数）</CardTitle>
            <CardDescription>仅在页面可见且未暂停时触发计数。</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-48 items-end justify-between gap-2 pt-6">
              {series.map((item) => {
                const heightPct = Math.max(
                  item.rotations > 0 ? 8 : 3,
                  (item.rotations / maxRotations) * 100
                )
                return (
                  <div key={item.dateKey} className="flex flex-1 flex-col items-center gap-2">
                    <span className="font-mono text-[11px] text-[hsl(var(--muted-foreground))]">
                      {item.rotations}
                    </span>
                    <div className="flex h-32 w-full items-end justify-center">
                      <div
                        className="w-full max-w-[34px] rounded-t-md bg-[hsl(var(--secondary))] transition-all duration-300"
                        style={{ height: `${heightPct}%` }}
                        title={`${item.dateKey}: ${item.rotations} 次`}
                      />
                    </div>
                    <span className="text-xs text-[hsl(var(--muted-foreground))]">{item.label}</span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
