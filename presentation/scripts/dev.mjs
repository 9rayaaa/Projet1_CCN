import { createServer } from 'node:net'
import { spawn } from 'node:child_process'

async function isAvailable(port) {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', error => {
      if (error.code === 'EADDRINUSE') resolve(false)
      else reject(error)
    })
    server.listen({ host: 'localhost', port, exclusive: true }, () => server.close(() => resolve(true)))
  })
}

const args = process.argv.slice(2)
const explicitPort = args.some(arg => arg === '-p' || arg === '--port' || arg.startsWith('--port='))
if (!explicitPort) {
  let port = 3030
  while (port <= 3050 && !await isAvailable(port)) port++
  if (port > 3050) throw new Error('Aucun port disponible entre 3030 et 3050. Choisir un port avec npm run dev -- --port 4000.')
  if (port !== 3030) console.log(`Le port 3030 est occupé. Démarrage sur http://localhost:${port}/`)
  args.push('--port', String(port))
}

const child = spawn(process.execPath, ['node_modules/@slidev/cli/bin/slidev.mjs', 'slides.md', ...args], { stdio: 'inherit' })
child.once('error', error => { console.error(error.message); process.exitCode = 1 })
child.once('exit', code => { process.exitCode = code ?? 1 })
