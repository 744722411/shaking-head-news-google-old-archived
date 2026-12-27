import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT_DIR = process.cwd()

const BANNED_PACKAGES = [
  '@cloudflare',
  'wrangler',
  'better-auth',
  'next-auth',
  '@upstash',
  '@vercel',
  'hono',
  'firebase-admin',
]

function collectFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectFiles(full))
    } else if (/\.(ts|tsx|js|jsx|mjs|css|json)$/.test(entry.name)) {
      files.push(full)
    }
  }
  return files
}

describe('Google-only & zero-secret redlines', () => {
  it('package.json contains no banned non-Google or legacy auth packages', () => {
    const pkgRaw = fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')
    const pkg = JSON.parse(pkgRaw) as {
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }
    const allDeps = [
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.devDependencies ?? {}),
    ]

    for (const dep of allDeps) {
      for (const banned of BANNED_PACKAGES) {
        expect(dep.includes(banned), `Found banned dependency: ${dep}`).toBe(false)
      }
    }
  })

  it('src/ and package.json contain no hardcoded WEIBO_COOKIE or SUB= tokens', () => {
    const pkgRaw = fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')
    const srcFiles = collectFiles(path.join(ROOT_DIR, 'src'))
    const secretNeedle1 = ['WEIBO', 'COOKIE'].join('_')
    const secretNeedle2 = ['SU', 'B='].join('')

    expect(pkgRaw).not.toContain(secretNeedle1)
    expect(pkgRaw).not.toContain(secretNeedle2)

    for (const file of srcFiles) {
      const text = fs.readFileSync(file, 'utf8')
      expect(text, `Secret marker found in ${file}`).not.toContain(secretNeedle1)
      expect(text, `Cookie token found in ${file}`).not.toContain(secretNeedle2)
    }
  })
})
