import { LIMITS } from './limits.js'
import { Studio } from './studio.js'
import { Desk } from './desk.js'
import { WebContentsView, session } from 'electron'
import { chromium } from 'playwright-core'
import { expect } from 'playwright/test'
import { sites } from './sites.js'

// Connect only the exercise view to Playwright. No debugging port in the installed app.
async function connect(wc) {
  const debug = wc.debugger
  debug.attach('1.3')
  const { targetInfo } = await debug.sendCommand('Target.getTargetInfo')
  const sid = 'krok-view'
  const transport = {
    async send({ id, method, params, sessionId }) {
      await Promise.resolve()
      try {
        let result
        if (!sessionId && method === 'Target.setAutoAttach') {
          transport.onmessage({
            method: 'Target.attachedToTarget',
            params: {
              sessionId: sid,
              waitingForDebugger: false,
              targetInfo: { ...targetInfo, type: 'page', browserContextId: 'lab' },
            },
          })
          result = {}
        } else {
          result = await debug.sendCommand(method, params, sessionId === sid ? undefined : sessionId)
        }
        transport.onmessage?.({ id, sessionId, result })
      } catch (e) {
        transport.onmessage?.({ id, sessionId, error: { message: e.message, code: -32000 } })
      }
    },
    close() {
      if (!wc.isDestroyed() && debug.isAttached()) debug.detach()
    },
  }
  debug.on('message', (_e, method, params, sessionId) =>
    transport.onmessage?.({ method, params, sessionId: sessionId || sid }),
  )
  debug.once('detach', () => transport.onclose?.())
  const browser = await chromium.connectOverCDP(transport, { noDefaults: true, timeout: 5000 })
  const page = browser.contexts()[0].pages()[0]
  if (!page) throw Error('Не вдалося приєднати вікно до Playwright.')
  page.setDefaultTimeout(LIMITS.locatorTime)
  return page
}
export const selectors = [
  'getByRole',
  'getByText',
  'getByLabel',
  'getByPlaceholder',
  'getByTestId',
  'getByTitle',
  'getByAltText',
  'locator',
  'first',
  'last',
  'nth',
  'filter',
  'and',
  'or',
]
export const actions = [
  'click',
  'fill',
  'check',
  'uncheck',
  'selectOption',
  'press',
  'hover',
  'focus',
  'clear',
  'dblclick',
  'dragTo',
  'setInputFiles',
  'count',
  'innerText',
  'inputValue',
  'isVisible',
  'isChecked',
  'getAttribute',
  'allTextContents',
]
export const checks = [
  'toBeVisible',
  'toBeHidden',
  'toBeEnabled',
  'toBeDisabled',
  'toBeChecked',
  'toBeFocused',
  'toHaveText',
  'toContainText',
  'toHaveValue',
  'toHaveScreenshot',
  'toHaveCount',
  'toHaveAttribute',
  'toHaveAccessibleName',
  'toHaveAccessibleDescription',
]
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
export class Lab {
  constructor(win) {
    this.win = win
    const ses = session.fromPartition('krok-lab')
    ses.setPermissionRequestHandler((_w, _p, done) => done(false))
    ses.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (d, cb) =>
      cb({
        cancel:
          !(this.desk?.base && d.url.startsWith(this.desk.base)) &&
          !d.url.startsWith('data:') &&
          d.url !== 'about:blank',
      }),
    )
    this.view = new WebContentsView({
      webPreferences: {
        session: ses,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: false,
      },
    })
    const wc = this.view.webContents
    wc.setWindowOpenHandler(() => ({ action: 'deny' }))
    wc.on('will-navigate', (e) => e.preventDefault())
    this.view.setVisible(false)
    win.contentView.addChildView(this.view)
    this.ready = wc
      .loadURL('about:blank')
      .then(() => connect(wc))
      .then((p) => (this.page = p))
    this.ready.catch((e) => console.error(e))
    win.on('closed', () => {
      this.desk?.close()
      if (!wc.isDestroyed()) wc.close()
    })
  }
  bounds(rect) {
    if (!rect) {
      this.view.setVisible(false)
      return
    }
    const z = this.win.webContents.getZoomFactor()
    const b = Object.fromEntries(['x', 'y', 'width', 'height'].map((k) => [k, Math.round(rect[k] * z)]))
    this.view.setBounds(b)
    this.view.setVisible(true)
  }
  async reset(site) {
    await this.ready
    await this.page.unrouteAll({ behavior: 'wait' })
    this.events = []
    this.site = site
    this.studio?.reset()
    if (site === 'studio') this.studio ??= new Studio(this.view.webContents)
    if (site === 'desk' || site === 'studio') {
      this.desk ??= new Desk()
      if (!this.desk.base) await this.desk.start()
      this.desk.reset()
      await this.view.webContents.loadURL(this.desk.base + (site === 'studio' ? 'studio' : ''))
    } else {
      if (!Object.hasOwn(sites, site)) throw Error('Невідомий сайт')
      await this.view.webContents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(sites[site]))
    }
    await this.page.locator('main').waitFor()
    this.trace = []
  }
  locate(path, depth = 0) {
    if (depth > 4 || !Array.isArray(path) || !path.length || path.length > 15) throw Error('Перевір локатор.')
    let l = this.page
    for (const [key, a] of path) {
      if (!selectors.includes(key) || !Array.isArray(a) || typeof l[key] !== 'function')
        throw Error('Перевір назву локатора.')
      if (key === 'locator' && (typeof a[0] !== 'string' || !/^[.#\w\-\[\] ="':>]+$/.test(a[0])))
        throw Error('Використай простий CSS-селектор або getByRole.')
      if (key === 'and' || key === 'or') l = l[key](this.locate(a[0]?.path, depth + 1))
      else if (key === 'filter') {
        const opts = { ...a[0] }
        for (const prop of ['has', 'hasNot'])
          if (opts[prop]) opts[prop] = this.locate(opts[prop].path, depth + 1)
        l = l.filter(opts)
      } else l = l[key](...a)
    }
    return l
  }
  async command([path, method, args, neg, phase = 'test'], speed, transform) {
    if (path === 'timer' && method === 'wait') return delay(Math.min(Math.max(Number(args[0]) || 0, 0), 1000))
    if (path === 'keyboard' && method === 'press') {
      if (typeof args[0] !== 'string' || !args[0]) throw Error('Передай назву клавіші, наприклад "Tab".')
      const label = 'keyboard.press · ' + args[0]
      this.win.webContents.send('step', label)
      if (speed) await delay(speed)
      await this.page.keyboard.press(args[0])
      this.trace.push({ phase, method: 'keyboard', args, ids: [], neg: false, label })
      return
    }
    if (path === 'page' && this.site === 'studio') {
      const result = await this.studio.pageCommand(this.page, method, args)
      const label = method + ' · ' + JSON.stringify(result)
      this.win.webContents.send('step', label)
      this.trace.push({ phase, method, args, label, result })
      return result
    }
    if (path === 'api' && this.site === 'desk') {
      const [url, data] = args
      const result = await this.desk.send(method, url, data)
      const label = phase + ' · ' + method.toUpperCase() + ' ' + url + ' → ' + result.status
      this.win.webContents.send('step', label)
      this.trace.push({ phase, method, url, data, result, label: label + ' ' + JSON.stringify(result.body) })
      if (speed) await delay(speed)
      return result
    }
    if (
      path === 'page' &&
      this.site === 'desk' &&
      ['goto', 'waitForURL', 'waitForLoadState', 'toHaveURL', 'toHaveTitle'].includes(method)
    ) {
      const value = args[0]
      if (
        ['goto', 'waitForURL', 'toHaveURL'].includes(method) &&
        !['/', '/board', '/tickets'].includes(value)
      )
        throw Error('Доступні лише локальні шляхи /, /board та /tickets.')
      const label = 'page · ' + method + '(' + JSON.stringify(value) + ')'
      this.win.webContents.send('step', label)
      if (method === 'goto') await this.page.goto(this.desk.base + value.slice(1))
      if (method === 'waitForURL') await this.page.waitForURL(this.desk.base + value.slice(1))
      if (method === 'waitForLoadState') await this.page.waitForLoadState(value)
      if (method === 'toHaveURL')
        await expect(this.page, { timeout: 2000 }).toHaveURL(this.desk.base + value.slice(1))
      if (method === 'toHaveTitle') await expect(this.page, { timeout: 2000 }).toHaveTitle(value)
      this.trace.push({ phase, method, label, args })
      if (speed) await delay(speed)
      return
    }
    if (path === 'page' && this.site === 'desk' && method !== 'reload') {
      const [pattern, mode, options] = args
      if (method === 'event') {
        const event = await this.events[pattern]
        delete this.events[pattern]
        if (!event || event.error)
          throw Error('Подія не надійшла. Підготуй очікування до кліку, а await постав після кліку.')
        const response = typeof event.status === 'function'
        const result = response
          ? { status: event.status(), body: await event.json() }
          : { method: event.method(), url: event.url() }
        this.trace.push({ phase, method, result, label: 'Подія · ' + (result.status || result.method) })
        return result
      }
      if (typeof pattern !== 'string' || !/^\*\*\/issues\/(?:[0-9]+|\*)$/.test(pattern))
        throw Error('Вкажи маску **/issues/1 або **/issues/*')
      const label = method + ' ' + pattern + (mode ? ' → ' + mode : '')
      if (method === 'route') {
        if (!['fulfill', 'abort', 'continue', 'fetch'].includes(mode)) throw Error('Невідома дія маршруту')
        await this.page.route(pattern, async (route) => {
          if (mode === 'fetch') {
            try {
              const response = await route.fetch({ timeout: 2000 })
              const patch = await transform(options, {
                status: response.status(),
                body: await response.json(),
              })
              await route.fulfill({ response, ...patch })
            } catch {
              await route.abort().catch(() => {})
            }
            return
          }
          if (mode === 'fulfill') await route.fulfill({ status: options.status || 200, json: options.json })
          else await route[mode]()
        })
      } else if (method === 'unroute') await this.page.unroute(pattern)
      else if (method === 'waitForResponse' || method === 'waitForRequest') {
        this.events.push(
          this.page[method](pattern, { timeout: LIMITS.eventTime }).catch((error) => ({ error })),
        )
      } else throw Error('Немає такого методу')
      this.trace.push({ phase, method, mode, label })
      this.win.webContents.send('step', label)
      return this.events.length - 1
    }
    if (path === 'page' && method === 'reload' && this.site === 'desk') {
      await this.page.reload()
      this.trace.push({ phase, method, label: phase + ' · page.reload()' })
      this.win.webContents.send('step', 'page.reload()')
      if (speed) await delay(speed)
      return
    }
    if (!Array.isArray(args)) throw Error('Перевір аргументи дії.')
    const l = this.locate(path)
    if (!actions.includes(method) && !checks.includes(method))
      throw Error('Цей метод недоступний у тренажері.')
    if (
      !['dragTo', 'setInputFiles'].includes(method) &&
      args.some((v) => typeof v !== 'string' && typeof v !== 'number')
    )
      throw Error('Перевір аргументи методу.')
    const label =
      path.map(([k, a]) => k + '(' + a.map((x) => JSON.stringify(x)).join(', ') + ')').join('.') +
      ' → ' +
      (neg ? 'not.' : '') +
      method
    this.win.webContents.send('step', label)
    if (speed) {
      await l.evaluateAll((els) =>
        els.forEach((el) => {
          el.animate(
            [
              { outline: '3px solid #ff9845', outlineOffset: '3px' },
              { outline: '3px solid #ff984500', outlineOffset: '6px' },
            ],
            { duration: 800 },
          )
        }),
      )
      await delay(speed)
    }
    let result
    const beforeIds = actions.includes(method) ? await l.evaluateAll((els) => els.map((el) => el.id)) : []
    if (method === 'setInputFiles' || method === 'toHaveScreenshot') {
      if (this.site !== 'studio') throw Error('Відкрий урок «Файли, сесії та знімки».')
      if (method === 'setInputFiles') await this.studio.attach(l, args[0])
      else await this.studio.compare(this.page, l, args[0], neg)
    } else if (checks.includes(method)) {
      const assertion = expect(l, { timeout: LIMITS.assertionTime })
      await (neg ? assertion.not : assertion)[method](...args)
    } else if (method === 'dragTo') {
      if (args.length !== 1) throw Error('Передай один локатор цілі.')
      const target = this.locate(args[0]?.path)
      const id = await target.getAttribute('id')
      await l.dragTo(target)
      args = [id]
    } else result = await l[method](...args)
    const ids = beforeIds.length ? beforeIds : await l.evaluateAll((els) => els.map((el) => el.id))
    this.trace.push({ method, ids, args, neg, result, label, phase, path })
    return result
  }
}
