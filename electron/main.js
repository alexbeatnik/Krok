import { saveExample } from './export.js'
import { validSpeed, defaultSpeed } from './preferences.js'
import { LIMITS } from './limits.js'
import { runGit } from './git.js'
import { checkPlan, projectRows } from './grading.js'
import { resolve, relative, sep, isAbsolute } from 'node:path'
import { dialog, app, BrowserWindow, ipcMain, Menu, session, protocol } from 'electron'
import { join, extname } from 'node:path'
import { readFile } from 'node:fs/promises'
import { Worker } from 'node:worker_threads'
import { tasks } from './course/index.js'
import { Lab, selectors, actions, checks } from './lab.js'
const root = join(import.meta.dirname, '../app')
protocol.registerSchemesAsPrivileged([
  { scheme: 'krok', privileges: { standard: true, secure: true, supportFetchAPI: true } },
])
const testing = !app.isPackaged && process.env.KROK_MANUL === 'yes'
if (testing) app.setPath('userData', process.env.KROK_PROFILE)
let win,
  lab,
  worker,
  lintWorker,
  linting = false,
  busy = false,
  pending = Promise.resolve()
const reset = (site) => (pending = pending.catch(() => {}).then(() => lab.reset(site)))
const clean = (s) => s.replace(/\x1b\[[0-9;]*m/g, '').slice(0, 1800)
function run(task, code, check, speed) {
  return new Promise((resolve) => {
    if (!worker) {
      const created = new Worker(join(import.meta.dirname, 'runtime.js'))
      created.once('exit', () => {
        if (worker === created) worker = null
      })
      worker = created
    }
    const w = worker
    const callbacks = new Map()
    const transform = (id, data) =>
      new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          callbacks.delete(id)
          reject(Error('Не завершено route.fulfill'))
        }, 2000)
        callbacks.set(id, (json, status, error) => {
          clearTimeout(timeout)
          callbacks.delete(id)
          if (error) reject(Error(error))
          else resolve({ json, status: status ?? data.status })
        })
        w.postMessage({ route: { id, data } })
      })
    let settled = false
    const timer = setTimeout(
      () => finish({ error: 'Виконання надто довге. Перевір цикли й очікування.' }, true),
      task.site ? LIMITS.browserWorkerTime : LIMITS.workerTime,
    )
    const fail = (e) => finish({ error: e.message }, true)
    async function finish(r, kill = false) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      w.off('exit', onExit)
      w.off('error', fail)
      w.off('message', onMessage)
      if (kill) {
        if (worker === w) worker = null
        await w.terminate().catch(() => {})
      }
      if (task.site && lab) {
        r.steps = lab.trace.map((x) => x.label)
        if (check)
          r.rows = task.verify
            ? projectRows(task, lab.trace, code, lab.desk?.items ?? [])
            : checkPlan(task.plan, lab.trace)
      }
      r.ok = !!(check && !r.error && r.rows?.length && r.rows.every((x) => x.ok))
      if (r.error) r.error = clean(r.error)
      resolve(r)
    }
    async function onMessage(msg) {
      if (msg.done) {
        const { broken, ...result } = msg.done
        return finish(result, broken)
      }
      if (msg.patch) {
        const [id, ...args] = msg.patch
        callbacks.get(id)?.(...args)
        return
      }
      if (msg.assertion && task.verify && lab) lab.trace.push(msg.assertion)
      if (msg.cmd && task.site) {
        try {
          const result = await lab.command(msg.cmd, speed, transform)
          w.postMessage({ reply: true, result })
        } catch (e) {
          w.postMessage({ reply: true, error: clean(e.message) })
        }
      }
    }
    const onExit = () => finish({ error: 'Виконавець завершив роботу. Запусти код ще раз.' })
    w.once('exit', onExit)
    w.once('error', fail)
    w.on('message', onMessage)
    w.postMessage({ task, code, check, selectors, actions, checks })
  })
}
function lint(code, pw) {
  if (linting) return {}
  linting = true
  return new Promise((resolve) => {
    lintWorker ??= new Worker(join(import.meta.dirname, 'runtime.js'))
    const w = lintWorker
    const timer = setTimeout(failed, LIMITS.workerTime)
    function finish(result) {
      clearTimeout(timer)
      w.off('error', failed)
      w.off('exit', failed)
      w.off('message', finish)
      linting = false
      resolve(result)
    }
    function failed() {
      if (lintWorker === w) lintWorker = null
      w.terminate()
      finish({})
    }
    w.once('error', failed)
    w.once('exit', failed)
    w.once('message', finish)
    w.postMessage({ lint: true, code, pw })
  })
}
function open() {
  win = new BrowserWindow({
    title: 'Крок',
    width: 1340,
    height: 900,
    minWidth: 990,
    minHeight: 685,
    backgroundColor: '#f8f8f5',
    ...(process.platform === 'darwin'
      ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 20, y: 27 } }
      : {}),
    webPreferences: {
      preload: join(import.meta.dirname, 'preload.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => {
    if (!testing) e.preventDefault()
  })
  if (testing)
    win.webContents.on('console-message', (d) => {
      if (d.level === 'error') console.error(d.message)
    })
  win.on('closed', () => {
    worker?.terminate()
    worker = null
    lintWorker?.terminate()
    lintWorker = null
    win = null
    lab = null
  })
  win.loadURL('krok://app/')
}
app.whenReady().then(() => {
  protocol.handle('krok', async (req) => {
    const u = new URL(req.url)
    let file
    try {
      file = resolve(root, decodeURIComponent(u.pathname === '/' ? 'index.html' : u.pathname.slice(1)))
    } catch {
      return new Response('400', { status: 400 })
    }
    const rel = relative(root, file)
    if (!rel || rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel) || u.host !== 'app')
      return new Response('403', { status: 403 })
    const mime = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.woff2': 'font/woff2',
      '.json': 'application/json',
      '.svg': 'image/svg+xml',
      '.txt': 'text/plain',
    }[extname(file)]
    if (mime)
      try {
        return new Response(await readFile(file), { headers: { 'Content-Type': mime } })
      } catch {}
    return new Response('404', { status: 404 })
  })
  session.defaultSession.setPermissionRequestHandler((_w, _p, done) => done(false))
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: 'Крок',
        submenu: [
          { role: 'about', label: 'Про «Крок»' },
          { role: 'hide', label: 'Сховати' },
          { role: 'quit', label: 'Вийти' },
        ],
      },
      {
        label: 'Редагування',
        submenu: ['undo', 'redo', 'cut', 'copy', 'paste', 'selectAll'].map((role) => ({ role })),
      },
      { label: 'Вигляд', submenu: [{ role: 'togglefullscreen', label: 'На весь екран' }] },
    ]),
  )
  ipcMain.handle('example', async (e) => {
    if (e.sender !== win.webContents) return
    const choice = await dialog.showOpenDialog(win, {
      title: 'Зберегти навчальний проєкт',
      properties: ['openDirectory', 'createDirectory'],
    })
    if (choice.canceled) return
    const files = JSON.parse(await readFile(join(import.meta.dirname, 'example.json'), 'utf8'))
    return saveExample(choice.filePaths[0], files)
  })
  ipcMain.handle('lab', async (e, rect, id) => {
    if (e.sender !== win.webContents) return
    if (!rect) {
      lab?.bounds(null)
      return
    }
    lab ??= new Lab(win)
    lab.bounds(rect)
    const site = tasks.get(id)?.site
    if (site && !busy) await reset(site)
  })
  ipcMain.handle('run', async (e, id, code, check, speed) => {
    const task = tasks.get(id)
    if (
      e.sender !== win.webContents ||
      !task ||
      busy ||
      (task.files
        ? !code ||
          Object.keys(code).length !== Object.keys(task.files).length ||
          Object.keys(task.files).some((f) => typeof code[f] !== 'string' || code[f].length > 24000)
        : typeof code !== 'string' || code.length > 24000)
    )
      return { error: 'Перевір обсяг коду й дочекайся завершення запуску.' }
    if (check === 'lint') return ['ts', 'pw'].includes(task.track) ? lint(code, task.site) : {}
    busy = true
    try {
      if (task.track === 'git') return await runGit(task, code, check)
      if (task.site) await reset(task.site)
      return await run(task, code, !!check, testing ? 0 : validSpeed(speed) ? speed : defaultSpeed)
    } catch (e) {
      return { error: clean(e.message) }
    } finally {
      busy = false
    }
  })
  open()
  app.on('activate', () => {
    if (!win) open()
  })
})
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' || testing) app.quit()
})
