import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export async function servePreview(port = 4173) {
  const root = resolve('dist')
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp4': 'video/mp4', '.webm': 'video/webm' }
  const server = createServer(async (req, res) => {
    try {
      let path = resolve(root, `.${decodeURIComponent(new URL(req.url, 'http://localhost').pathname)}`)
      if (path !== root && !path.startsWith(root + sep)) { res.writeHead(403).end(); return }
      if (extname(path) === '') path = resolve(root, 'index.html')
      if (!(await stat(path)).isFile()) { res.writeHead(404).end(); return }
      res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' })
      res.end(await readFile(path))
    } catch { res.writeHead(404).end('Fichier introuvable') }
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })
  return server
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await servePreview()
  console.log('Présentation compilée : http://127.0.0.1:4173')
}
