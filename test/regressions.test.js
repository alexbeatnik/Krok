import test from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { Worker } from 'node:worker_threads'
import { isDeepStrictEqual } from 'node:util'
import { browserGlobals } from '../electron/bridge.js'
import { projectRows } from '../electron/grading.js'
import { tasks } from '../electron/course/index.js'
import { execute } from '../electron/runtime.js'
import { runSQL } from '../electron/sql.js'
import { Desk } from '../electron/desk.js'
import { loadProgress } from '../src/state.js'

const spec = (body) => ({
  'test.spec.ts': 'import {test,expect} from "@playwright/test";test("a",async()=>{' + body + '})',
})
// Browser specs need the worker port even when they send no browser command.
const withWorker = async (use, seen = []) => {
  const worker = new Worker(new URL('../electron/runtime.js', import.meta.url))
  try {
    return await use(async (body) => {
      const reply = new Promise((resolve, reject) => {
        const onMessage = (msg) => {
          if (msg.assertion) return seen.push(msg.assertion)
          if (!msg.done) return
          worker.off('message', onMessage)
          resolve(msg.done.error)
        }
        worker.on('message', onMessage)
        worker.once('error', reject)
      })
      worker.postMessage({ task: { site: 'desk' }, code: spec(body), check: true })
      return reply
    })
  } finally {
    await worker.terminate()
  }
}

test('коментар після запиту SQL не вважається другим запитом', () => {
  const task = tasks.get('sql-1-1')
  for (const tail of [' -- готово', '\n/* готово */\n', '\n-- один\n-- два'])
    assert.ok(runSQL(task, task.solution + tail, true).rows.every((r) => r.ok))
  assert.throws(() => runSQL(task, task.solution + ' -- a\nSELECT 1;', true), /один запит/)
  assert.throws(() => runSQL(task, '/* порожньо */', true), /Додай SQL-запит/)
})
test('перевірка значень відрізняє undefined, null, NaN і довжину масиву', () =>
  withWorker(async (runSpec) => {
    for (const body of [
      'expect(undefined).toEqual(null)',
      'expect(NaN).toEqual(null)',
      'expect([undefined]).toEqual([null])',
      'expect([1,2,3]).toMatchObject([1])',
      'expect({a:[{b:1},{b:2}]}).toMatchObject({a:[{b:1}]})',
      'expect(1).not.toBe(1)',
      'expect([1]).not.toEqual([1])',
    ])
      assert.match((await runSpec(body)) ?? '', /чікується/, body)
    for (const body of [
      'expect({a:undefined}).toEqual({})',
      'expect(undefined).toBe(undefined)',
      'expect([{b:1,c:2}]).toMatchObject([{b:1}])',
      'expect(1).not.toBe(2)',
      'expect("abc").not.toContain("x")',
    ])
      assert.equal(await runSpec(body), undefined, body)
  }))
test('звичайна перевірка не позначається як expect.poll', async () => {
  const seen = []
  await withWorker(async (runSpec) => {
    assert.equal(await runSpec('expect(1).toBe(1); await expect.poll(() => 1).not.toBe(2)'), undefined)
  }, seen)
  assert.deepEqual(
    seen.map((a) => [a.label, a.poll, a.neg]),
    [
      ['test · toBe(1)', false, false],
      ['test · poll · not.toBe(2)', true, true],
    ],
  )
})
test('заперечна перевірка не замінює ствердну і навпаки', () => {
  const step = { method: 'toHaveText', id: 'status', arg: 'Закрито', explain: '' }
  const seen = { method: 'toHaveText', ids: ['status'], args: ['Закрито'], neg: false }
  const ok = (v, a) => projectRows({ verify: [v] }, [a], {}, [])[0].ok
  assert.equal(ok(step, seen), true)
  assert.equal(ok(step, { ...seen, neg: true }), false)
  assert.equal(ok({ ...step, neg: true }, seen), false)
  assert.equal(ok({ ...step, neg: true }, { ...seen, neg: true }), true)
  const poll = { method: 'toBe', want: 'ready', poll: true, explain: '' }
  assert.equal(ok(poll, { method: 'toBe', want: 'ready', poll: false }), false)
  assert.equal(ok(poll, { method: 'toBe', want: 'ready', poll: true }), true)
})
test('expect.poll і toPass повторюють спробу, зупиняються за лімітом і передають помилку читання', async () => {
  const waits = []
  const context = {
    __run: async (payload) => (waits.push(JSON.parse(payload)[2][0]), 'null'),
    __compare: (payload, same) => {
      const [method, got, want, , , neg] = JSON.parse(payload)
      return (method === 'toBe' ? same : isDeepStrictEqual(got, want)) !== !!neg
    },
  }
  const run = (code) =>
    runInNewContext(browserGlobals([], [], []) + '(async()=>{' + code + '})()', { ...context, Date, Math })
  assert.equal(await run('let n=0; await expect.poll(async()=>++n).toBe(3); return n'), 3)
  assert.deepEqual(waits.splice(0), [100, 250])
  assert.equal(await run('let n=0; await expect.poll(()=>n++).not.toBe(0); return n'), 2)
  assert.equal(await run('let n=0; await expect(()=>{if(++n<3)throw Error("ще ні")}).toPass(); return n'), 3)
  await assert.rejects(run('await expect.poll(()=>1,{timeout:200}).toBe(2)'), /відведений час.*Очікується 2/)
  await assert.rejects(
    run('await expect(()=>{throw Error("503")}).toPass({timeout:50})'),
    /відведений час.*503/,
  )
  await assert.rejects(run('await expect.poll(()=>{throw Error("offline")}).toBe(1)'), /^Error: offline$/)
})
test('вивантаження Desk проходить однакові стани незалежно від швидкості', async () => {
  const desk = new Desk()
  desk.base = 'http://127.0.0.1/unit/'
  desk.reset()
  const call = async (method, path) => {
    let status, body
    const req = { url: '/unit/' + path, method, headers: {}, async *[Symbol.asyncIterator]() {} }
    await desk.serve(req, {
      setHeader() {},
      writeHead: (n) => (status = n),
      end: (text) => (body = JSON.parse(text)),
    })
    return [status, body.state ?? body.error, body.rows]
  }
  assert.deepEqual(await call('POST', 'exports'), [202, 'queued', undefined])
  assert.deepEqual(await call('GET', 'exports/1'), [200, 'queued', null])
  assert.deepEqual(await call('GET', 'exports/1'), [200, 'running', null])
  assert.deepEqual(await call('GET', 'exports/1'), [200, 'ready', 1])
  assert.deepEqual(await call('GET', 'exports/1'), [200, 'ready', 1])
  assert.deepEqual((await call('GET', 'exports/9'))[0], 404)
  assert.deepEqual((await call('DELETE', 'exports/1'))[0], 405)
  assert.equal((await call('GET', 'issues/1'))[0], 200)
  desk.reset()
  assert.equal((await call('GET', 'exports/1'))[0], 404)
})
test('чернетка зі старої версії зберігає лише поточні файли вправи', () => {
  const code = { 'math.ts': 'a', 'main.ts': 'b', 'old.ts': 'c' }
  const drafts = {
    'ts-15-1': { time: 1, code },
    'ts-15-2': { time: 1, code: { 'main.ts': 'b' } },
    'ts-1-1': { time: 2, code: 'x' },
    'ts-1-2': { time: 2, code: null },
  }
  globalThis.localStorage = { getItem: () => JSON.stringify({ drafts }), setItem() {} }
  try {
    const state = loadProgress(tasks, {})
    assert.deepEqual(state.drafts, {
      'ts-15-1': { time: 1, code: { 'math.ts': 'a', 'main.ts': 'b' } },
      'ts-1-1': { time: 2, code: 'x' },
    })
  } finally {
    delete globalThis.localStorage
  }
})
test('початковий код TypeScript та SQL не зараховується без змін', async () => {
  for (const task of tasks.values()) {
    if (task.track === 'ts') {
      const r = await execute({ task, code: task.files || task.starter, check: true }).catch((e) => ({
        error: e.message,
      }))
      assert.ok(r.error || r.rows.some((x) => !x.ok), task.id)
    }
    if (task.track === 'sql') {
      let rows = []
      try {
        rows = runSQL(task, task.starter, true).rows
      } catch {}
      assert.ok(!rows.length || rows.some((x) => !x.ok), task.id)
    }
  }
})
test('нескінченна рекурсія та вичерпана пам’ять пояснюються і не ламають наступний запуск', async () => {
  const run = (code) => execute({ task: { track: 'ts', tests: [['value', 1]] }, code, check: true })
  assert.match(
    (await run('const f = (n: number): number => f(n + 1) + 1; const value = f(0)')).error,
    /рекурсії/,
  )
  const endless = await run(
    'function* ids() { let id = 0; while (true) yield id++ }\nconst all: number[] = []; for (const id of ids()) all.push(id); const value = 1',
  )
  assert.match(endless.error, /Пам’ять вичерпано|Час вичерпано/)
  const next = await run('const value = 1')
  assert.equal(next.rows[0].ok, true)
  assert.equal(next.broken, undefined)
})
test('типові помилки в нових вправах з даними відхиляються', async () => {
  const fails = async (id, from, to) => {
    const task = tasks.get(id)
    const code = task.solution.replace(from, to)
    assert.notEqual(code, task.solution, id)
    let result
    try {
      result = task.track === 'sql' ? runSQL(task, code, true) : await execute({ task, code, check: true })
    } catch (e) {
      result = { error: e.message }
    }
    assert.ok(result.error || result.rows.some((r) => !r.ok), id + ' · ' + to)
  }
  await fails('ts-27-1', '[...items]', 'items')
  await fails('ts-27-1', '(a, b) => a - b', '')
  await fails('ts-27-3', ' || a.id - b.id', '')
  await fails('ts-27-5', 'item.ms > slowest.ms', 'item.ms >= slowest.ms')
  await fails('ts-28-3', '1 + Math', 'Math')
  await fails('ts-28-5', 'path + "."', '""')
  await fails('ts-29-1', 'n <= to', 'n < to')
  await fails('ts-29-3', 'if (result.length === count) break;', '')
  await fails('sql-9-1', '>= 100', '> 120')
  await fails('sql-9-2', '< 80', '<= 80')
  await fails('sql-9-5', "WHEN 'new' THEN 0 ELSE 1", "WHEN 'new' THEN 1 ELSE 0")
  await fails('sql-10-1', 'EXISTS', 'NOT EXISTS')
  await fails('sql-10-3', 'UNION', 'UNION ALL')
  await fails('sql-10-4', 'INTERSECT', 'UNION')
})
