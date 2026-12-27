'use client'

import { useRef, useState, type ChangeEvent } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Cloud,
  CloudOff,
  Download,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react'
import { useAppSettings } from '@/components/app-settings-provider'
import { useAuth } from '@/components/auth-provider'
import { useI18n } from '@/lib/i18n'
import { exportOpmlXml, mergeRssSources, parseOpmlXml } from '@/lib/opml'
import type { FontSize, Language, LayoutMode, RotationMode, ThemeMode } from '@/types/settings'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'

export function SettingsClient() {
  const { t } = useI18n()
  const {
    settings,
    updateSettings,
    rssSources,
    setRssSources,
    resetRssSources,
    prefersReducedMotion,
    isSyncing,
    syncError,
    lastSyncedAt,
    syncNow,
  } = useAppSettings()
  const { isConfigured, user, authError, signInWithGoogle, signOutUser } = useAuth()

  const [newName, setNewName] = useState('')
  const [newUrl, setNewUrl] = useState('')
  const [rssMessage, setRssMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const handleAddRss = () => {
    const trimmedUrl = newUrl.trim()
    if (!trimmedUrl) {
      setRssMessage({ kind: 'err', text: '请输入 RSS 订阅地址。' })
      return
    }
    let parsed: URL
    try {
      parsed = new URL(trimmedUrl)
    } catch {
      setRssMessage({ kind: 'err', text: '请输入合法的 URL。' })
      return
    }
    if (parsed.protocol !== 'https:') {
      setRssMessage({ kind: 'err', text: '出于安全考虑，仅支持 HTTPS 订阅地址。' })
      return
    }
    const name = newName.trim() || parsed.hostname
    const id = `custom-${Date.now().toString(36)}`
    const { merged, addedCount } = mergeRssSources(rssSources, [
      { id, name, url: parsed.toString(), enabled: true },
    ])
    setRssSources(merged)
    setNewName('')
    setNewUrl('')
    setRssMessage({
      kind: 'ok',
      text: addedCount > 0 ? `已添加订阅源：${name}` : '该订阅地址已存在，已自动去重。',
    })
  }

  const moveSource = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= rssSources.length) return
    const next = [...rssSources]
    const [moved] = next.splice(index, 1)
    if (!moved) return
    next.splice(target, 0, moved)
    setRssSources(next)
  }

  const removeSource = (id: string) => {
    setRssSources(rssSources.filter((s) => s.id !== id))
  }

  const toggleSource = (id: string, enabled: boolean) => {
    setRssSources(rssSources.map((s) => (s.id === id ? { ...s, enabled } : s)))
  }

  const handleOpmlImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const xml = await file.text()
      const imported = parseOpmlXml(xml)
      if (imported.length === 0) {
        setRssMessage({ kind: 'err', text: '未在 OPML 文件中找到有效的 outline xmlUrl。' })
        return
      }
      const { merged, addedCount } = mergeRssSources(rssSources, imported)
      setRssSources(merged)
      setRssMessage({
        kind: 'ok',
        text: `OPML 导入成功：共识别 ${imported.length} 个源，新增 ${addedCount} 个。`,
      })
    } catch (error: unknown) {
      setRssMessage({
        kind: 'err',
        text: error instanceof Error ? `OPML 解析失败：${error.message}` : 'OPML 解析失败',
      })
    }
  }

  const handleOpmlExport = () => {
    const xml = exportOpmlXml(rssSources)
    const blob = new Blob([xml], { type: 'text/xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `shaking-head-news-${new Date().toISOString().slice(0, 10)}.opml`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    setRssMessage({ kind: 'ok', text: `已导出 ${rssSources.length} 个订阅源为 OPML 2.0 文件。` })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t('settingsTitle')}</h1>
        <p className="mt-1.5 text-sm text-[hsl(var(--muted-foreground))]">{t('settingsSubtitle')}</p>
      </div>

      {/* Rotation settings */}
      <Card>
        <CardHeader>
          <CardTitle>轻柔旋转与提醒</CardTitle>
          <CardDescription>{t('nonMedicalNotice')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="rotation-enabled">启用页面轻柔旋转</Label>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                仅作用于首页新闻阅读区，设置与统计页保持水平静止。
              </p>
            </div>
            <Switch
              id="rotation-enabled"
              checked={settings.rotationEnabled}
              onCheckedChange={(checked) => updateSettings({ rotationEnabled: checked })}
            />
          </div>

          {prefersReducedMotion && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
              <span className="text-amber-800 dark:text-amber-200">
                检测到系统已开启“减少动态效果”，已默认暂停旋转。
              </span>
              <div className="flex items-center gap-2">
                <Label htmlFor="override-reduced" className="text-xs">
                  仍要强制开启
                </Label>
                <Switch
                  id="override-reduced"
                  checked={settings.overrideReducedMotion}
                  onCheckedChange={(checked) => updateSettings({ overrideReducedMotion: checked })}
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>旋转模式</Label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: 'swing', label: '左右摇摆 (swing)' },
                  { value: 'tilt', label: '定向倾斜 (tilt)' },
                ] as Array<{ value: RotationMode; label: string }>
              ).map((option) => (
                <Button
                  key={option.value}
                  variant={settings.rotationMode === option.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateSettings({ rotationMode: option.value })}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>{t('intervalSec')}</Label>
              <span className="font-mono text-sm text-[hsl(var(--muted-foreground))]">
                {settings.rotationInterval} 秒
              </span>
            </div>
            <Slider
              min={15}
              max={300}
              step={5}
              value={[settings.rotationInterval]}
              onValueChange={([value]) => {
                if (typeof value === 'number') updateSettings({ rotationInterval: value })
              }}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>{t('maxAngleDeg')}</Label>
              <span className="font-mono text-sm text-[hsl(var(--muted-foreground))]">
                {settings.maxAngle.toFixed(1)}°（安全上限 5°）
              </span>
            </div>
            <Slider
              min={0.5}
              max={5}
              step={0.5}
              value={[settings.maxAngle]}
              onValueChange={([value]) => {
                if (typeof value === 'number') updateSettings({ maxAngle: value })
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Appearance & Reading */}
      <Card>
        <CardHeader>
          <CardTitle>外观与阅读偏好</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label>主题外观</Label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: 'light', label: t('themeLight') },
                  { value: 'dark', label: t('themeDark') },
                  { value: 'system', label: t('themeSystem') },
                ] as Array<{ value: ThemeMode; label: string }>
              ).map((option) => (
                <Button
                  key={option.value}
                  variant={settings.theme === option.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateSettings({ theme: option.value })}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>界面语言</Label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: 'zh', label: '简体中文' },
                  { value: 'en', label: 'English' },
                ] as Array<{ value: Language; label: string }>
              ).map((option) => (
                <Button
                  key={option.value}
                  variant={settings.language === option.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateSettings({ language: option.value })}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>字号缩放</Label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: 'small', label: '偏小' },
                  { value: 'medium', label: '标准' },
                  { value: 'large', label: '偏大' },
                  { value: 'xlarge', label: '超大' },
                ] as Array<{ value: FontSize; label: string }>
              ).map((option) => (
                <Button
                  key={option.value}
                  variant={settings.fontSize === option.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateSettings({ fontSize: option.value })}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>阅读密度</Label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: 'comfortable', label: '舒适' },
                  { value: 'compact', label: '紧凑' },
                ] as Array<{ value: LayoutMode; label: string }>
              ).map((option) => (
                <Button
                  key={option.value}
                  variant={settings.layoutMode === option.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateSettings({ layoutMode: option.value })}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* RSS Management & OPML */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>RSS 订阅源与 OPML</CardTitle>
              <CardDescription>仅允许 HTTPS 公开订阅源，服务端内置严格 SSRF 防护。</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".opml,.xml,text/xml,application/xml"
                className="hidden"
                onChange={(e) => void handleOpmlImport(e)}
              />
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" />
                导入 OPML
              </Button>
              <Button variant="outline" size="sm" onClick={handleOpmlExport}>
                <Download className="h-3.5 w-3.5" />
                导出 OPML
              </Button>
              <Button variant="ghost" size="sm" onClick={resetRssSources}>
                <RotateCcw className="h-3.5 w-3.5" />
                恢复默认
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-[180px_1fr_auto]">
            <Input
              placeholder="源名称（可选）"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <Input
              placeholder="https://example.com/rss.xml"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
            />
            <Button onClick={handleAddRss}>
              <Plus className="h-4 w-4" />
              添加
            </Button>
          </div>

          {rssMessage && (
            <p
              className={
                rssMessage.kind === 'ok'
                  ? 'text-xs text-[hsl(var(--primary))]'
                  : 'text-xs text-[hsl(var(--destructive))]'
              }
            >
              {rssMessage.text}
            </p>
          )}

          <div className="space-y-2">
            {rssSources.map((source, index) => (
              <div
                key={source.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[hsl(var(--border))] px-3 py-2.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Switch
                    checked={source.enabled}
                    onCheckedChange={(checked) => toggleSource(source.id, checked)}
                    aria-label={`启用 ${source.name}`}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{source.name}</div>
                    <div className="truncate text-xs text-[hsl(var(--muted-foreground))]">
                      {source.url}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={index === 0}
                    onClick={() => moveSource(index, -1)}
                    aria-label="上移"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={index === rssSources.length - 1}
                    onClick={() => moveSource(index, 1)}
                    aria-label="下移"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-[hsl(var(--destructive))]"
                    onClick={() => removeSource(source.id)}
                    aria-label="删除"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Firebase Account & Cloud Sync */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                {isConfigured ? (
                  <Cloud className="h-5 w-5 text-[hsl(var(--primary))]" />
                ) : (
                  <CloudOff className="h-5 w-5 text-[hsl(var(--muted-foreground))]" />
                )}
                账号与云同步
              </CardTitle>
              <CardDescription>
                {isConfigured ? t('cloudMode') : t('guestMode')}
              </CardDescription>
            </div>
            <Badge variant={isConfigured ? 'default' : 'secondary'}>
              {isConfigured ? 'Firebase Auth + Firestore' : 'Local Only'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isConfigured ? (
            <p className="rounded-xl bg-[hsl(var(--muted)/0.7)] p-4 text-sm text-[hsl(var(--muted-foreground))]">
              当前运行环境未注入 <code className="font-mono text-xs">NEXT_PUBLIC_FIREBASE_*</code>{' '}
              配置。所有设置、RSS 订阅源与统计数据均安全保存在当前浏览器{' '}
              <code className="font-mono text-xs">localStorage</code> 中，无需登录即可完整使用。
            </p>
          ) : !user ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[hsl(var(--muted-foreground))]">
                使用 Google 账号登录后，设置、订阅源与每日统计将按需同步至你的专属 Firestore 文档。
              </p>
              <Button onClick={() => void signInWithGoogle()}>
                <LogIn className="h-4 w-4" />
                {t('signInGoogle')}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 border border-[hsl(var(--border))]">
                    <AvatarImage src={user.photoURL || undefined} alt={user.displayName || 'User'} />
                    <AvatarFallback>{user.email?.[0]?.toUpperCase() || 'G'}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-medium">{user.displayName || 'Google 用户'}</div>
                    <div className="text-xs text-[hsl(var(--muted-foreground))]">{user.email}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void syncNow()}
                    disabled={isSyncing}
                  >
                    <RefreshCw className={isSyncing ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
                    {isSyncing ? t('syncing') : t('syncNow')}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => void signOutUser()}>
                    <LogOut className="h-3.5 w-3.5" />
                    {t('signOut')}
                  </Button>
                </div>
              </div>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                {t('lastSync')}：
                {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : t('neverSynced')}
              </p>
            </div>
          )}

          {(authError || syncError) && (
            <p className="rounded-lg bg-[hsl(var(--destructive)/0.1)] px-3 py-2 text-xs text-[hsl(var(--destructive))]">
              {authError || syncError}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
