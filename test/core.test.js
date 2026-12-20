import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile, execute } from '../electron/runtime.js'
import { checkPlan, projectRows } from '../electron/grading.js'
import { tasks } from '../electron/course/index.js'
import { runSQL } from '../electron/sql.js'
import { runGit } from '../electron/git.js'
import { loadProgress } from '../src/state.js'
test('compile видаляє типи та порожній export навіть після коментаря', () => {
  assert.doesNotMatch(compile('const x: number = 2;'), /: number|export/)
  assert.doesNotMatch(compile('// коментар\n', true), /export/)
})
test('compile локалізує діагностику та вказує рядок', () => {
  assert.throws(() => compile('\nconst n: number = "2";'), /Рядок 2.*TS2322/)
})
test('compile перевіряє типи між вкладками', () => {
  const source = {
    'a.ts': 'export const value = 2;',
    'test.spec.ts': 'import {value} from "./a"; const x: string = value;',
  }
  assert.throws(() => compile(source, true), /test.spec.ts.*TS2322/)
})
test('усі розв’язки багатофайлових вправ компілюються', () => {
  for (const t of tasks.values())
    if (t.files && t.track !== 'git') assert.doesNotThrow(() => compile(t.answers, t.site), t.id)
})
test('execute повертає результати всіх тестів і виявляє фіксовану відповідь', async () => {
  const task = tasks.get('ts-2-1')
  const r = await execute({ task, code: 'function double(n:number){return 6}', check: true })
  assert.equal(r.rows[0].ok, true)
  assert.equal(r.rows[1].ok, false)
  assert.equal((await execute({ task, code: task.solution, check: false })).rows.length, 1)
})
test('усі відповіді TypeScript, включно з Promise, проходять перевірку', async () => {
  for (const task of tasks.values())
    if (task.track === 'ts') {
      const r = await execute({ task, code: task.answers || task.solution, check: true })
      assert.ok(!r.error && r.rows.length > 0 && r.rows.every((x) => x.ok), task.id)
    }
})
test('execute зупиняє нескінченний цикл і приймає наступну спробу', async () => {
  const task = tasks.get('ts-1-1')
  const r = await execute({ task, code: 'while (true) {}', check: true })
  assert.match(r.error, /Час вичерпано/)
  assert.ok((await execute({ task, code: task.solution, check: true })).rows[0].ok)
})
test('checkPlan враховує порядок, ціль і дубльовані кліки', () => {
  const { plan } = tasks.get('pw-9-1')
  const trace = plan.map((p) => ({ ...p, ids: [p.id] }))
  assert.ok(checkPlan(plan, trace).every((r) => r.ok))
  assert.ok(!checkPlan(plan, trace.slice(1)).every((r) => r.ok))
  assert.ok(!checkPlan(plan, [...trace].reverse()).every((r) => r.ok))
  assert.ok(
    !checkPlan(
      plan,
      trace.map((a) => ({ ...a, ids: ['wrong'] })),
    ).every((r) => r.ok),
  )
})
test('фінальний проєкт не проходить з невиконаним очищенням', () => {
  const task = tasks.get('pw-16-1')
  const r = projectRows(task, [], task.answers, [{ id: 1 }, { id: 2 }])
  assert.equal(r.find((x) => x.label.includes('вихідний стан')).ok, false)
})
test('SQL відрізняє відповідь для одного набору від загального запиту', () => {
  const t = tasks.get('sql-3-1')
  assert.deepEqual(
    runSQL(t, 'SELECT 4', true).rows.map((r) => r.ok),
    [true, false],
  )
  assert.throws(() => runSQL(t, 'DELETE FROM users', true))
  assert.throws(() => runSQL(t, 'SELECT 1;SELECT 2;', true))
})
test('Git відхиляє команди поза навчальною програмою', async () => {
  await assert.rejects(runGit(tasks.get('git-1-1'), 'git push', true), /Перевір команду/)
})
test('пошкоджені налаштування не блокують відкриття', () => {
  globalThis.localStorage = { getItem: () => '{', setItem: () => {} }
  try {
    assert.equal(loadProgress(tasks, {}).track, 'ts')
  } finally {
    delete globalThis.localStorage
  }
})
test('CI порівнює YAML незалежно від порядку ключів і не виконує run', async () => {
  const { runCI } = await import('../electron/ci.js')
  for (const task of tasks.values())
    if (task.track === 'ci') {
      assert.ok(runCI(task, task.solution, true).rows.every((r) => r.ok))
      assert.ok(
        runCI(task, task.starter, true).rows.some((r) => !r.ok),
        task.title,
      )
    }
})
test('SQL зберігає початковий стан між спробами та дозволяє текстові функції', () => {
  const task = tasks.get('sql-5-1')
  runSQL(task, task.solution, true)
  assert.equal(runSQL(tasks.get('sql-3-1'), 'SELECT COUNT(*) FROM users', false).table.rows[0][0], 4)
  assert.equal(
    runSQL(tasks.get('sql-1-1'), "SELECT TRIM(REPLACE(' A ', 'A', 'B'))", false).table.rows[0][0],
    'B',
  )
})
test('збережений приклад містить lock-файл, workflow, фікстури та тести', async () => {
  const { saveExample, exampleFiles } = await import('../electron/export.js')
  const { readFile, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const files = Object.fromEntries(
    await Promise.all(
      exampleFiles.map(async (name) => [name, await readFile(join('example', name), 'utf8')]),
    ),
  )
  const dest = await saveExample(tmpdir(), files)
  try {
    for (const name of exampleFiles) assert.equal(await readFile(join(dest, name), 'utf8'), files[name])
  } finally {
    await rm(dest, { recursive: true, force: true })
  }
})
test('не зараховує порожній план дій замість сценарію', () => {
  for (const task of tasks.values())
    if (task.plan) assert.ok(checkPlan(task.plan, []).every((row) => !row.ok))
})

test('аргументи перевірок порівнюються незалежно від порядку полів', () => {
  const step = { method: 'sample', id: 'target', args: [{ key: 3, active: true }] }
  assert.ok(
    checkPlan([step], [{ method: 'sample', ids: ['target'], args: [{ active: true, key: 3 }] }])[0].ok,
  )
  assert.ok(
    !checkPlan([step], [{ method: 'sample', ids: ['target'], args: [{ active: false, key: 3 }] }])[0].ok,
  )
})
test('конфігурації Playwright перевіряються за експортом, порожні поля та хибні значення відхиляються', async () => {
  const file = 'playwright.config.ts'
  const configs = [...tasks.values()].filter((t) => t.files?.[file])
  assert.equal(configs.length, 8)
  for (const task of configs) {
    for (const [code, valid] of [
      [task.answers, true],
      [task.files, false],
    ]) {
      const result = await execute({ task, code, check: true })
      assert.equal(
        result.rows.every((r) => r.ok),
        valid,
        task.title,
      )
    }
  }
  const task = tasks.get('pw-21-3')
  const code = { [file]: task.answers[file].replace('40000', '41') }
  const result = await execute({ task, code, check: true })
  assert.deepEqual(
    result.rows.map((row) => row.ok),
    [false, true],
  )
  assert.throws(() => compile({ [file]: code[file].replace('41', '"41"') }), /TS2322/)
})
test('усі SQL-розв’язки виконуються на двох наборах', () => {
  for (const task of tasks.values())
    if (task.track === 'sql') {
      const { rows } = runSQL(task, task.solution, true)
      assert.equal(rows.length, task.cte ? 3 : 2)
      assert.ok(
        rows.every((r) => r.ok),
        task.title,
      )
    }
})
test('для перенесення комітів перевіряється операція та отримана історія', async () => {
  for (const task of tasks.values())
    if (task.diverged) {
      assert.ok((await runGit(task, task.solution, true)).ok, task.title)
      assert.ok(!(await runGit(task, 'git status', true)).ok, task.title)
    }
  await assert.rejects(
    runGit(tasks.get('git-6-2'), 'git rebase --exec example main', true),
    /Перевір команду/,
  )
})
test('Desk повертає 400 для зламаного JSON, 413 для великого тіла й не змінює записи', async () => {
  const { Desk } = await import('../electron/desk.js')
  const desk = new Desk()
  desk.base = 'http://127.0.0.1/unit/'
  desk.reset()
  for (const [body, expected] of [
    ['{', 400],
    ['null', 400],
    ['[]', 400],
    ['x'.repeat(8193), 413],
  ]) {
    const req = {
      url: '/unit/issues',
      method: 'POST',
      headers: {},
      async *[Symbol.asyncIterator]() {
        yield Buffer.from(body)
      },
    }
    let status, result
    await desk.serve(req, {
      setHeader() {},
      writeHead: (n) => {
        status = n
      },
      end: (text) => {
        result = JSON.parse(text)
      },
    })
    assert.equal(status, expected)
    assert.ok(result.error)
    assert.equal(desk.items.length, 1)
  }
})
test('Desk не відправляє JSON null із GET та DELETE після серіалізації команди', async () => {
  const { Desk } = await import('../electron/desk.js')
  const desk = new Desk()
  desk.base = 'http://127.0.0.1/unit/'
  for (const [method, status] of [
    ['get', 200],
    ['delete', 204],
    ['post', 201],
    ['patch', 200],
  ]) {
    const payload = ['get', 'delete'].includes(method) ? null : { title: 'Test' }
    desk.api = {
      [method]: async (url, options) => {
        assert.deepEqual(options, payload ? { data: payload } : {})
        return { status: () => status, json: async () => ({ id: 1 }), dispose: async () => {} }
      },
    }
    assert.equal((await desk.send(method, '/issues/1', payload)).status, status)
  }
})
