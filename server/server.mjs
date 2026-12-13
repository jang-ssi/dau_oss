// dist 정적 파일 + 헬스체크 + 이벤트 수집 서버 (의존성 없음)
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const PORT = Number(process.env.PORT ?? 8080)
const ROOT = process.env.STATIC_DIR ?? join(process.cwd(), 'dist')
const VERSION = process.env.APP_VERSION ?? 'dev'
const CHAOS = Number(process.env.CHAOS_ERROR_RATE ?? 0) // canary 장애 주입용
const started = Date.now()
const events = []
let requests = 0
let errors = 0

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' }

function json(res, code, body) {
  res.writeHead(code, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

export const server = createServer(async (req, res) => {
  requests++
  const url = new URL(req.url ?? '/', 'http://x')
  if (CHAOS > 0 && Math.random() < CHAOS && url.pathname !== '/metrics') {
    errors++
    return json(res, 500, { error: 'chaos' })
  }
  if (url.pathname === '/healthz') {
    return json(res, 200, { status: 'ok', version: VERSION, uptimeSec: Math.round((Date.now() - started) / 1000) })
  }
  if (url.pathname === '/metrics') {
    return json(res, 200, { requests, errors, events: events.length, version: VERSION })
  }
  if (url.pathname === '/api/events' && req.method === 'POST') {
    let body = ''
    for await (const chunk of req) body += chunk
    try {
      events.push({ ...JSON.parse(body), receivedAt: new Date().toISOString() })
      return json(res, 202, { ok: true })
    } catch {
      return json(res, 400, { error: 'invalid json' })
    }
  }
  if (url.pathname === '/api/events') return json(res, 200, events.slice(-500))
  const safe = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '')
  const file = join(ROOT, safe === '/' || safe === '\\' ? 'index.html' : safe)
  try {
    const data = await readFile(file)
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    res.end(data)
  } catch {
    try {
      res.writeHead(200, { 'content-type': TYPES['.html'] })
      res.end(await readFile(join(ROOT, 'index.html')))
    } catch {
      json(res, 404, { error: 'not found' })
    }
  }
})

if (process.argv[1] && process.argv[1].endsWith('server.mjs')) {
  server.listen(PORT, () => console.log(`dau_oss server :${PORT} version=${VERSION} chaos=${CHAOS}`))
}
