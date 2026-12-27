'use client'

import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import type { Language } from '@/types/settings'

const MESSAGES = {
  zh: {
    brandName: '摇头新闻',
    brandSub: 'Shaking Head News',
    navHome: '新闻',
    navStats: '统计',
    navSettings: '设置',
    navAbout: '关于',
    refresh: '刷新',
    refreshing: '刷新中...',
    loading: '加载中...',
    retry: '重试',
    updatedAt: '更新于',
    sourceOk: '数据源正常',
    sourcePartial: '部分源降级',
    tabDaily60s: '每日简报',
    tabHot: '热榜广场',
    tabAi: 'AI / IT 资讯',
    tabRss: '我的订阅',
    daily60sTitle: '每天 60 秒读懂世界',
    daily60sTip: '每日微语',
    daily60sEmpty: '暂时无法加载今日简报，请稍后重试。',
    aiEmpty: '暂时无法加载 AI / IT 资讯，请稍后重试。',
    hotEmpty: '该榜单暂时不可用，请切换其他榜单或稍后重试。',
    rssSelectPrompt: '请选择左侧订阅源以拉取最新文章。',
    rssAddHint: '可前往设置页添加自定义 RSS 或导入 OPML。',
    rssEnableDefault: '启用默认源',
    rssEnabled: '已启用',
    rssDisabled: '未启用',
    rssNoEnabled: '尚未启用任何订阅源，可快速启用下方推荐源：',
    rssLoadError: '订阅拉取失败',
    openOriginal: '阅读原文',
    rotationPaused: '已暂停摇摆',
    rotationActive: '轻柔摇摆中',
    rotationReduced: '已按系统“减少动态效果”自动暂停',
    pause: '暂停',
    resume: '继续',
    resetAngle: '回正角度',
    quickParams: '快捷调节',
    intervalSec: '间隔秒数',
    maxAngleDeg: '最大角度',
    spaceHint: '空格暂停/继续',
    nonMedicalNotice: '非医疗建议 · 仅通过轻微页面倾斜提醒打断久坐与固定阅读姿势。',
    signInGoogle: 'Google 登录',
    signOut: '退出登录',
    syncNow: '立即同步到云端',
    syncing: '同步中...',
    lastSync: '上次同步',
    neverSynced: '尚未同步',
    guestMode: '本地访客模式（数据保存在本浏览器）',
    cloudMode: 'Firebase 云同步已就绪',
    themeLight: '浅色',
    themeDark: '深色',
    themeSystem: '跟随系统',
    settingsTitle: '阅读与同步设置',
    settingsSubtitle: '调整轻微旋转节奏、阅读外观、RSS 订阅源与 Firebase 云同步。',
    statsTitle: '阅读统计',
    statsSubtitle: '记录你的阅读时长与体态提醒次数（数据优先保存在本地，登录后可同步至 Firestore）。',
    aboutTitle: '关于摇头新闻（Google Cloud 版）',
  },
  en: {
    brandName: 'Shaking Head News',
    brandSub: 'Google Cloud Edition',
    navHome: 'Feed',
    navStats: 'Stats',
    navSettings: 'Settings',
    navAbout: 'About',
    refresh: 'Refresh',
    refreshing: 'Refreshing...',
    loading: 'Loading...',
    retry: 'Retry',
    updatedAt: 'Updated',
    sourceOk: 'Sources healthy',
    sourcePartial: 'Partial fallback',
    tabDaily60s: '60s Brief',
    tabHot: 'Trending',
    tabAi: 'AI / IT News',
    tabRss: 'My RSS',
    daily60sTitle: '60 Seconds World Brief',
    daily60sTip: 'Daily Tip',
    daily60sEmpty: 'Daily brief is temporarily unavailable. Please retry.',
    aiEmpty: 'AI / IT news is temporarily unavailable. Please retry.',
    hotEmpty: 'This trending board is temporarily unavailable.',
    rssSelectPrompt: 'Pick a feed source to load its latest articles.',
    rssAddHint: 'Add custom RSS feeds or import OPML in Settings.',
    rssEnableDefault: 'Enable feed',
    rssEnabled: 'Enabled',
    rssDisabled: 'Disabled',
    rssNoEnabled: 'No active feeds yet. Enable a starter feed below:',
    rssLoadError: 'Failed to load feed',
    openOriginal: 'Open link',
    rotationPaused: 'Paused',
    rotationActive: 'Gentle tilt active',
    rotationReduced: 'Paused for prefers-reduced-motion',
    pause: 'Pause',
    resume: 'Resume',
    resetAngle: 'Level angle',
    quickParams: 'Quick controls',
    intervalSec: 'Interval (s)',
    maxAngleDeg: 'Max angle',
    spaceHint: 'Space to toggle',
    nonMedicalNotice:
      'Not a medical tool — gentle page rotation only helps break prolonged fixed reading posture.',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign out',
    syncNow: 'Sync to cloud',
    syncing: 'Syncing...',
    lastSync: 'Last sync',
    neverSynced: 'Not synced yet',
    guestMode: 'Local guest mode (stored in this browser)',
    cloudMode: 'Firebase cloud sync ready',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeSystem: 'System',
    settingsTitle: 'Reading & Sync Settings',
    settingsSubtitle: 'Tune gentle tilt pacing, appearance, RSS feeds, and Firebase sync.',
    statsTitle: 'Reading Stats',
    statsSubtitle: 'Track daily reading time and tilt reminders locally or synced with Firestore.',
    aboutTitle: 'About Shaking Head News (Google Cloud)',
  },
} as const

export type MessageKey = keyof (typeof MESSAGES)['zh']

interface I18nContextValue {
  language: Language
  t: (key: MessageKey) => string
}

const I18nContext = createContext<I18nContextValue>({
  language: 'zh',
  t: (key) => MESSAGES.zh[key],
})

export function I18nProvider({ language, children }: { language: Language; children: ReactNode }) {
  const t = useCallback((key: MessageKey) => MESSAGES[language][key] ?? MESSAGES.zh[key], [language])
  const value = useMemo(() => ({ language, t }), [language, t])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext)
}
