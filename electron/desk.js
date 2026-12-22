import { sites } from './sites.js'
import { LIMITS } from './limits.js'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { request } from 'playwright-core'
const esc = (s) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export class Desk {
  async start() {
    this.server = createServer((req, res) =>
      this.serve(req, res).catch(() => {
        if (!res.headersSent) res.writeHead(400)
        res.end()
      }),
    )
    this.server.listen(0, '127.0.0.1')
    await once(this.server, 'listening')
    this.base = 'http://127.0.0.1:' + this.server.address().port + '/' + randomUUID() + '/'
    this.api = await request.newContext({ timeout: 2000 })
  }
  close() {
    this.api?.dispose().catch(() => {})
    this.server?.close()
    this.server?.closeAllConnections()
  }
  reset() {
    this.items = [{ id: 1, title: 'Демо', done: false }]
    this.next = 2
    this.exports = []
  }
  async serve(req, res) {
    const prefix = new URL(this.base).pathname
    if (!req.url.startsWith(prefix)) {
      res.writeHead(404)
      res.end()
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    const resource = req.url.slice(prefix.length)
    if (resource === 'studio') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      return res.end(sites.studio)
    }
    if (resource === 'report.csv') {
      res.writeHead(200, {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="report.csv"',
      })
      return res.end('id,amount\n1,120\n2,80\n')
    }
    if (!resource || resource === 'board' || resource === 'tickets') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(
        this.html().replace(
          '<title>Desk</title>',
          resource === 'tickets' ? '<title>Заявки</title>' : '<title>Desk</title>',
        ),
      )
      return
    }
    const match = resource.match(/^(issues|exports)(?:\/(\d+))?$/)
    const reply = (n, data) => {
      res.writeHead(n, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    if (!match) return reply(404, { error: 'not found' })
    const chunks = []
    let bytes = 0
    if (Number(req.headers['content-length']) > LIMITS.bodyBytes) return reply(413, { error: 'too large' })
    for await (const chunk of req) {
      bytes += chunk.length
      if (bytes > LIMITS.bodyBytes) return reply(413, { error: 'too large' })
      chunks.push(chunk)
    }
    const body = Buffer.concat(chunks).toString('utf8')
    let data
    try {
      data = body ? JSON.parse(body) : {}
    } catch {
      return reply(400, { error: 'invalid JSON' })
    }
    if (!data || typeof data !== 'object' || Array.isArray(data))
      return reply(400, { error: 'object required' })
    if (match[1] === 'exports') return this.serveExport(req.method, match[2], reply)
    const issue = this.items.find((i) => i.id === Number(match[2]))
    if (match[2] && !issue) return reply(404, { error: 'not found' })
    if (req.method === 'GET') return reply(200, issue || this.items)
    if (req.method === 'POST' && !issue) {
      if (typeof data.title !== 'string' || !data.title.trim()) return reply(422, { error: 'title required' })
      if (this.items.some((i) => i.title === data.title)) return reply(409, { error: 'duplicate' })
      const item = { id: this.next++, title: data.title, done: false }
      this.items.push(item)
      return reply(201, item)
    }
    if (req.method === 'PATCH' && issue) {
      if (typeof data.done !== 'boolean') return reply(422, { error: 'boolean required' })
      issue.done = data.done
      return reply(200, issue)
    }
    if (req.method === 'DELETE' && issue) {
      this.items = this.items.filter((i) => i !== issue)
      return reply(204)
    }
    reply(405, { error: 'method' })
  }
  // The report is prepared in the background. Every read moves it one stage further,
  // so an exercise sees the same sequence on a fast and on a slow computer.
  serveExport(method, id, reply) {
    if (method === 'POST' && !id) {
      const job = { id: this.exports.length + 1, rows: this.items.length, reads: 0 }
      this.exports.push(job)
      return reply(202, { id: job.id, state: 'queued' })
    }
    if (method !== 'GET' || !id) return reply(405, { error: 'method' })
    const job = this.exports.find((x) => x.id === Number(id))
    if (!job) return reply(404, { error: 'not found' })
    const state = ['queued', 'running', 'ready'][Math.min(job.reads++, 2)]
    reply(200, { id: job.id, state, rows: state === 'ready' ? job.rows : null })
  }
  async send(method, path, data) {
    if (
      !['get', 'post', 'patch', 'delete'].includes(method) ||
      typeof path !== 'string' ||
      !/^\/(issues|exports)(\/\d+)?$/.test(path)
    )
      throw Error('Доступні лише методи навчального API /issues, /issues/{id}, /exports та /exports/{id}.')
    // The VM serializes an absent argument in its message array as null.
    // GET and DELETE have no request body in the Desk API.
    const options = method === 'get' || method === 'delete' ? {} : { data }
    const res = await this.api[method](this.base + path.slice(1), options)
    const status = res.status(),
      body = status === 204 ? null : await res.json()
    await res.dispose()
    return { status, body }
  }
  html() {
    return `<!doctype html><html lang="uk"><title>Desk</title><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'">
   <style>body{margin:0;background:#f2f5fc;color:#243056;font:14px system-ui}main{padding:16px}h1{font-size:21px;margin:0 0 14px}h1:before{content:"◈";color:#6353c7;margin-right:8px}ul{padding:0}li{display:flex;align-items:center;gap:8px;margin:8px 0;padding:12px;background:white;border-radius:12px;border:1px solid #dce1f1}strong{flex:1;overflow-wrap:anywhere}button{background:#5653af;color:white;border:0;border-radius:8px;padding:9px;font:600 13px system-ui}button:disabled{background:#c6efd5;color:#075331}small{color:#657499}output{display:block;margin:8px 0;color:#265543;font-weight:600}</style>
   <main><h1 id="title">Desk</h1><small>Заявки команди</small><ul>${this.items.map((i) => `<li id="row${i.id}" data-testid="issue-${i.id}"><small>#${i.id}</small><strong id="item${i.id}">${esc(i.title)}</strong><button id="done${i.id}" data-id="${i.id}" ${i.done ? 'disabled' : ''}>${i.done ? 'Готово' : 'Закрити'}</button></li>`).join('')}</ul><output id="status">Заявок: ${this.items.length}</output></main>
   <script>for(const b of document.querySelectorAll('button'))b.onclick=async()=>{try{const r=await fetch('issues/'+b.dataset.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({done:true})});if(!r.ok){document.querySelector('output').textContent='Помилка '+r.status;return;}const issue=await r.json();b.disabled=true;b.textContent='Готово';document.querySelector('output').textContent='Закрито: '+issue.title}catch{document.querySelector('output').textContent='Немає зв’язку'}}</script></html>`
  }
}
