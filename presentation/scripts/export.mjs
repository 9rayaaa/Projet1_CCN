import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { browserPath } from './browser.mjs'

mkdirSync('exports', { recursive: true })
const result = spawnSync(process.execPath, [
  'node_modules/@slidev/cli/bin/slidev.mjs', 'export', 'slides.md',
  '--output', 'exports/SecureDocs-Presentation.pdf',
  '--executable-path', browserPath(), '--per-slide', '--wait', '500',
], { stdio: 'inherit', env: process.env })
process.exit(result.status ?? 1)
