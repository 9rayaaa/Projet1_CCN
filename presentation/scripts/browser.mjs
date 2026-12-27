import { chromium } from 'playwright-chromium'
import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export function browserPath() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH
  if (existsSync(chromium.executablePath())) return chromium.executablePath()
  const cache = join(homedir(), '.cache/ms-playwright')
  if (existsSync(cache)) {
    for (const dir of readdirSync(cache).filter(x => /^chromium-\d+$/.test(x)).sort().reverse()) {
      for (const binary of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
        const path = join(cache, dir, binary)
        if (existsSync(path)) return path
      }
    }
  }
  throw new Error('Chromium absent. Installer avec : npx playwright-chromium install chromium, ou définir CHROMIUM_PATH.')
}
