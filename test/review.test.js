import test from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { browserGlobals } from '../electron/bridge.js'
import { validSpeed } from '../electron/preferences.js'
import { buildPwCourse, pwLessons } from '../electron/course/pw.js'
import { ordersLesson } from '../electron/course/orders.js'
import { courses, tasks } from '../electron/course/index.js'
import { execute } from '../electron/runtime.js'
import { runGit } from '../electron/git.js'
import { runSQL } from '../electron/sql.js'
import { sites } from '../electron/sites.js'

test('ordersLesson створює незалежні завдання та локатори, імпорт pw.js дає повний курс', () => {
  const a = ordersLesson(),
    b = ordersLesson()
  assert.equal(a.site, 'orders')
  assert.equal(a.tasks.length, 6)
  assert.match(a.tasks.at(-1).solution, /getByTestId\("parcel"\).dragTo\(page.getByTestId\("shelf"\)\)/)
  for (const item of a.tasks) {
    assert.doesNotMatch(item.solution, /undefined/)
    for (const step of item.plan) {
      // Cell IDs are produced during table rendering. Manul exercises the resulting DOM.
      if (/^cell0[12]$/.test(step.id)) assert.ok(step.line.includes('getByTestId("' + step.id + '")'))
      else assert.ok(sites.orders.includes('id="' + step.id + '"'), step.id)
    }
  }
  a.tasks[0].plan.length = 0
  assert.ok(b.tasks[0].plan.length > 0)
  const course = buildPwCourse()
  assert.deepEqual(course[22], b)
  assert.deepEqual(
    course.map((l) => l.title),
    pwLessons.map((l) => l.title),
  )
  course[0].tasks.length = 0
  assert.ok(buildPwCourse()[0].tasks.length > 0)
})
test('validSpeed відкидає рядки, null та нечислові значення без приведення типу', () => {
  for (const value of [0, 350, 750]) assert.equal(validSpeed(value), true)
  for (const value of [undefined, null, '350', '0', false, NaN, -1, 350.1, Infinity, {}, []])
    assert.equal(validSpeed(value), false)
})
test('browserGlobals передає ланцюжок локаторів, аргументи й заперечення до моста', async () => {
  const calls = []
  // Only the fixed bridge and test below run here. Learner programs run in QuickJS.
  const globals = browserGlobals(['getByRole', 'nth'], ['click', 'innerText'], ['toHaveText'])
  const result = await runInNewContext(
    globals +
      `
    (async()=>{
      const button=page.getByRole('button',{name:'Додати'}).nth(1)
      await button.click()
      await expect(button).not.toHaveText('Куплено')
      return button.innerText()
    })()
  `,
    {
      __run: async (payload) => {
        calls.push(JSON.parse(payload))
        return JSON.stringify('Додати')
      },
    },
  )
  assert.equal(result, 'Додати')
  const path = [
    ['getByRole', ['button', { name: 'Додати' }]],
    ['nth', [1]],
  ]
  assert.deepEqual(calls, [
    [path, 'click', [], false, 'test'],
    [path, 'toHaveText', ['Куплено'], true, 'test'],
    [path, 'innerText', [], false, 'test'],
  ])
})
test('вставлені уроки Promise не переміщують збережені відповіді на інші завдання', () => {
  assert.deepEqual(
    courses.ts.slice(20, 24).map((l) => l.id),
    ['ts-21', 'ts-25', 'ts-26', 'ts-22'],
  )
  assert.equal(courses.ts[tasks.get('ts-22-1').lesson].title, 'Помилки та повтори')
  for (const task of tasks.values()) assert.equal(courses[task.track][task.lesson].tasks[task.index], task)
})
test('помилкове послідовне очікування блокується тестом незалежних запитів', async () => {
  const task = tasks.get('ts-26-1')
  const code = task.solution.replace('return Promise.all([a(), b()]);', 'return [await a(), await b()];')
  assert.notEqual(code, task.solution)
  assert.match((await execute({ task, code, check: true })).error, /Promise не завершився/)
  const next = await execute({ task, code: task.solution, check: true })
  assert.ok(next.rows.every((row) => row.ok))
})
test('незавершений Promise не зараховується, порожній race не зависає', async () => {
  const task = tasks.get('ts-26-5')
  const r = await execute({
    task,
    code: 'function solve(jobs: Promise<string>[]) {return Promise.race([])}',
    check: true,
  })
  assert.match(r.error, /Promise не завершився/)
})
test('Git зіставляє реальні проігноровані шляхи включно з винятками', async () => {
  for (const task of tasks.values())
    if (task.ignore) {
      assert.ok((await runGit(task, task.answers, true)).ok)
      for (const rules of ['*\n', '']) {
        const wrong = await runGit(task, { ...task.answers, '.gitignore': rules }, true)
        assert.equal(wrong.ok, false)
        assert.equal(wrong.rows.find((r) => r.label === 'Проігноровані файли').ok, false)
      }
    }
})
test('відкат вимагає правильних проміжних даних і не відкриває інші записи', () => {
  const task = tasks.get('sql-8-2')
  const valid = runSQL(task, task.solution, true)
  assert.equal(valid.table.rows.find(([phase, id]) => phase === 'UPDATE' && id === 3)[3], 70)
  assert.equal(valid.table.rows.find(([phase, id]) => phase === 'ROLLBACK' && id === 3)[3], 50)
  for (const code of [task.solution.replace('+ 20', '+ 10'), task.solution.replace('ROLLBACK', 'COMMIT')])
    assert.ok(runSQL(task, code, true).rows.every((r) => !r.ok))
  for (const code of [
    'BEGIN;ROLLBACK;',
    task.solution + 'SELECT 1;',
    'BEGIN;UPDATE users SET city=NULL;ROLLBACK;',
    'BEGIN;UPDATE orders SET id=9 WHERE id=1;ROLLBACK;',
    'BEGIN;DELETE FROM orders;COMMIT;',
  ])
    assert.throws(() => runSQL(task, code, true))
  assert.throws(() => runSQL(tasks.get('sql-1-1'), 'BEGIN;', true))
})
test('WITH у коментарі не заміняє CTE', () => {
  const task = tasks.get('sql-7-1')
  const rows = runSQL(task, "-- WITH\nSELECT id,amount FROM orders WHERE state='new' ORDER BY id", true).rows
  assert.deepEqual(
    rows.map((r) => r.ok),
    [true, true, false],
  )
})
test('кожен синтетичний HTML-документ має власну політику завантаження ресурсів', () => {
  for (const site of Object.values(sites)) {
    assert.match(site, /Content-Security-Policy/i)
    assert.match(site, /default-src 'none'/)
  }
})
