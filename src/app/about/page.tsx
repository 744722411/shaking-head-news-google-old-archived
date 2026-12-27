import { ShieldCheck, Sparkles, Cloud } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const GOOGLE_STACK = [
  'Next.js 16.5.3 (App Router)',
  'React 19.3.1',
  'TypeScript 6.0.3',
  'Tailwind CSS 4.3.5',
  'Google Cloud Run (Node.js 24)',
  'Cloud Firestore (Web SDK + Rules)',
  'Firebase Authentication (Google Sign-In)',
  'fast-xml-parser',
  'Framer Motion',
  'Radix UI',
  'Vitest',
]

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-3 text-center">
        <Badge variant="default">Google Cloud 原生独立版</Badge>
        <h1 className="text-4xl font-bold tracking-tight">Shaking Head News · 摇头新闻</h1>
        <p className="mx-auto max-w-2xl text-base text-[hsl(var(--muted-foreground))]">
          边看每日简报、热榜、AI/IT 资讯与个人 RSS 订阅，边用轻柔的页面倾斜提醒打断固定阅读姿势。
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-[hsl(var(--primary))]" />
              产品理念与声明
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-[hsl(var(--muted-foreground))]">
            本项目是轻量的阅读姿势提醒小工具，<strong>非医疗器械、不构成任何医疗建议</strong>。旋转幅度温和（默认
            2°、上限 5°），并自动尊重系统“减少动态效果”偏好。
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Cloud className="h-4 w-4 text-[hsl(var(--primary))]" />
              纯 Google 原生栈
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-[hsl(var(--muted-foreground))]">
            计算托管于 Cloud Run，认证使用 Firebase Authentication（Google
            登录），云同步使用按用户 UID 隔离的 Cloud Firestore 客户端安全规则，免除额外第三方后端依赖。
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-[hsl(var(--primary))]" />
              安全与隐私优先
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-[hsl(var(--muted-foreground))]">
            自定义 RSS 代理内置严格 SSRF 防护（仅 HTTPS、全记录 DNS 校验、重定向逐跳复检与 1 MiB
            上限）。未登录时全部数据保存在本浏览器 localStorage。
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>三版架构对比</CardTitle>
          <CardDescription>三个版本相互独立运行，按各自云平台最佳实践构建。</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]">
                <th className="py-2.5 pr-4 font-medium">维度</th>
                <th className="py-2.5 pr-4 font-medium">第一版（通用云）</th>
                <th className="py-2.5 pr-4 font-medium">第二版（边缘计算）</th>
                <th className="py-2.5 font-medium text-[hsl(var(--primary))]">
                  第三版（Google Cloud 当前）
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[hsl(var(--border))]">
              <tr>
                <td className="py-2.5 pr-4 font-medium">前端与运行框架</td>
                <td className="py-2.5 pr-4 text-[hsl(var(--muted-foreground))]">Next.js App Router</td>
                <td className="py-2.5 pr-4 text-[hsl(var(--muted-foreground))]">Vite SPA</td>
                <td className="py-2.5 font-medium">Next.js 16 Standalone</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium">托管平台</td>
                <td className="py-2.5 pr-4 text-[hsl(var(--muted-foreground))]">通用 Serverless</td>
                <td className="py-2.5 pr-4 text-[hsl(var(--muted-foreground))]">全球边缘节点</td>
                <td className="py-2.5 font-medium">Google Cloud Run (Node 24)</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium">身份认证</td>
                <td className="py-2.5 pr-4 text-[hsl(var(--muted-foreground))]">外部会话方案</td>
                <td className="py-2.5 pr-4 text-[hsl(var(--muted-foreground))]">自托管 OAuth 会话</td>
                <td className="py-2.5 font-medium">Firebase Authentication</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium">数据存储</td>
                <td className="py-2.5 pr-4 text-[hsl(var(--muted-foreground))]">外部关系/缓存库</td>
                <td className="py-2.5 pr-4 text-[hsl(var(--muted-foreground))]">边缘状态与对象存储</td>
                <td className="py-2.5 font-medium">Cloud Firestore (UID 隔离)</td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>核心技术栈</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {GOOGLE_STACK.map((item) => (
            <Badge key={item} variant="secondary" className="px-3 py-1 text-xs">
              {item}
            </Badge>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
