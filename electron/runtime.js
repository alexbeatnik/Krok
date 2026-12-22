import { browserGlobals } from './bridge.js'
import { compile } from './compiler.js'
export { compile }
import { LIMITS } from './limits.js'
import { getQuickJS } from 'quickjs-emscripten'
import { parentPort } from 'node:worker_threads'
import { isDeepStrictEqual } from 'node:util'
const json = (v) => JSON.stringify(v) ?? 'undefined'
const explain = (message) =>
  /interrupt/i.test(message)
    ? 'Час вичерпано. Перевір умову виходу з циклу.'
    : /InternalError: (out of memory|string too long)/.test(message)
      ? 'Пам’ять вичерпано. Перевір умову виходу з циклу та кількість даних.'
      : /InternalError: stack overflow|Maximum call stack/.test(message)
        ? 'Забагато вкладених викликів. Перевір умову зупинки рекурсії.'
        : message
let respond
const call = (msg) =>
  new Promise((resolve, reject) => {
    respond = ({ error, result }) => (error ? reject(Error(error)) : resolve(result))
    parentPort.postMessage({ cmd: msg })
  })
export async function execute({ code, task, check, selectors = [], actions = [], checks = [] }) {
  if (task.track === 'ci') return (await import('./ci.js')).runCI(task, code, check)
  if (task.track === 'sql') return (await import('./sql.js')).runSQL(task, code, check)
  const js = compile(code, task.site)
  const Quick = await getQuickJS(),
    vm = Quick.newContext()
  const logs = [],
    results = [],
    queue = []
  const start = Date.now(),
    deadline = start + (task.site ? LIMITS.pwTime : LIMITS.tsTime)
  vm.runtime.setMemoryLimit(LIMITS.memory)
  vm.runtime.setMaxStackSize(LIMITS.stack)
  vm.runtime.setInterruptHandler(() => Date.now() > deadline)
  const expose = (name, fn) => vm.newFunction(name, fn).consume((h) => vm.setProp(vm.global, name, h))
  let finished = false,
    failure = '',
    steps = 0
  expose('__compare', (h, equal) => {
    const [method, actual, want, phase, soft, neg, poll] = JSON.parse(vm.getString(h))
    const match = (got, v) =>
      v && typeof v === 'object'
        ? !!got &&
          typeof got === 'object' &&
          Array.isArray(got) === Array.isArray(v) &&
          (!Array.isArray(v) || got.length === v.length) &&
          Object.keys(v).every((k) => Object.hasOwn(got, k) && match(got[k], v[k]))
        : isDeepStrictEqual(got, v)
    const matched =
      method === 'toBe'
        ? vm.dump(equal)
        : method === 'toContain'
          ? (Array.isArray(actual) || typeof actual === 'string') && actual.includes(want)
          : method === 'toHaveLength'
            ? actual?.length === want
            : method === 'toMatchObject'
              ? match(actual, want)
              : isDeepStrictEqual(actual, want)
    const ok = matched !== !!neg
    if (ok && ++steps < 60)
      parentPort.postMessage({
        assertion: {
          method,
          actual,
          phase,
          soft,
          neg: !!neg,
          poll: !!poll,
          want,
          label:
            phase +
            ' · ' +
            (poll && method !== 'toPass' ? 'poll · ' : '') +
            (neg ? 'not.' : '') +
            method +
            (method === 'toPass' ? '' : '(' + json(want) + ')'),
        },
      })
    return ok ? vm.true : vm.false
  })
  expose('__print', (s) => {
    if (logs.length < 50) logs.push(vm.getString(s).slice(0, 1500))
  })
  expose('__answer', (s) => {
    results.push(vm.getString(s).slice(0, 5000))
  })
  expose('__finish', (s) => {
    finished = true
    failure = vm.getString(s).slice(0, 1800)
  })
  if (task.site)
    expose('__run', (s) => {
      const promise = vm.newPromise()
      queue.push([promise, vm.getString(s)])
      return promise.handle
    })
  const routing = (msg) => {
    if (!msg.route) return
    try {
      vm.unwrapResult(
        vm.evalCode(
          'globalThis.__receive(' + JSON.stringify(msg.route.id) + ',' + JSON.stringify(msg.route.data) + ')',
        ),
      ).dispose()
      vm.unwrapResult(vm.runtime.executePendingJobs())
    } catch (e) {
      parentPort.postMessage({ patch: [msg.route.id, null, null, e.message] })
    }
  }
  if (task.site) {
    parentPort.on('message', routing)
    expose('__patch', (h) => {
      parentPort.postMessage({ patch: JSON.parse(vm.getString(h)) })
    })
  }
  const bootstrap = browserGlobals(selectors, actions, checks)
  const tests = task.tests?.slice(0, check ? undefined : 1) || []
  const program =
    bootstrap +
    '\n(async()=>{\n' +
    js +
    '\n' +
    tests.map(([expr]) => '__answer(JSON.stringify(await (' + expr + ')) ?? "undefined");').join('\n') +
    '\n})().then(()=>__finish(""),e=>__finish(String(e)))'
  let outcome
  try {
    vm.unwrapResult(vm.evalCode(program)).dispose()
    while (!finished || queue.length) {
      vm.unwrapResult(vm.runtime.executePendingJobs())
      if (queue.length) {
        const [p, request] = queue.shift()
        try {
          if (finished) throw Error('Додай await перед кожною дією та перевіркою.')
          if (++steps > LIMITS.steps || Date.now() > deadline || request.length > 8000)
            throw Error('Перевищено ліміт дій для однієї вправи.')
          let result
          try {
            result = await call(JSON.parse(request))
          } catch (e) {
            vm.newString(e.message).consume((h) => p.reject(h))
            continue
          }
          vm.newString(json(result ?? null)).consume((h) => p.resolve(h))
        } finally {
          p.dispose()
        }
      } else if (!finished) throw Error('Promise не завершився. Перевір виклики async і await.')
    }
    if (failure) throw Error(failure)
    const rows = tests.map(([expr, want], i) => {
      let ok = false
      try {
        ok = isDeepStrictEqual(JSON.parse(results[i]), want)
      } catch {}
      return { label: expr, want: json(want), got: results[i] ?? 'undefined', ok }
    })
    outcome = { logs, rows }
  } catch (e) {
    outcome = { logs, error: explain(e.message) }
  } finally {
    if (task.site) parentPort.off('message', routing)
    // QuickJS aborts instead of freeing a context that ran out of memory inside a generator.
    // Keep the learner's result and ask for a new worker, because the leaked heap stays allocated.
    try {
      for (const [p] of queue) p.dispose()
      vm.dispose()
    } catch {
      outcome.broken = true
    }
  }
  return outcome
}
parentPort?.on('message', async (msg) => {
  if (msg.route) return
  if (msg.lint) {
    try {
      compile(msg.code, msg.pw)
      parentPort.postMessage({})
    } catch (e) {
      parentPort.postMessage({ error: e.message })
    }
    return
  }
  if (msg.reply) {
    respond(msg)
    return
  }
  try {
    parentPort.postMessage({ done: await execute(msg) })
  } catch (e) {
    parentPort.postMessage({ done: { error: e.message } })
  }
})
