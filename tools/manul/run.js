import { spawn } from 'node:child_process'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir, homedir } from 'node:os'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { once } from 'node:events'
import electron from 'electron'
import { tasks } from '../../electron/course/index.js'
const args = process.argv.slice(2),
  cwd = import.meta.dirname
const port = Number(process.env.KROK_PORT || 9437),
  url = 'http://127.0.0.1:' + port
const bin = join(homedir(), '.local/bin/manul')
const manul = process.env.MANUL || (existsSync(bin) ? bin : 'manul')
const targets = args.filter((a) => a !== '--course')
const specified = targets.some((a) => a.endsWith('.hunt') || a.endsWith('/'))
if (args.includes('--course')) {
  await mkdir(join(cwd, 'generated'), { recursive: true })
  const only = process.env.KROK_ONLY ? new RegExp(process.env.KROK_ONLY) : null
  const groups = new Map()
  for (const task of tasks.values()) {
    if (only && !only.test(task.id)) continue
    // Keep the longer browser sessions short and make each group independently rerunnable.
    const part = task.track === 'pw' ? '-' + (1 + Math.floor(task.lesson / 4)) : ''
    const name = task.track + part
    if (!groups.has(name)) groups.set(name, [])
    groups.get(name).push(task)
  }
  if (!groups.size) throw Error('Немає вправ за фільтром KROK_ONLY')
  for (const [name, group] of groups) {
    const steps = group.map(
      (t, i) => `STEP ${i + 1}: ${t.title}
    NAVIGATE to krok://app/#/task/${t.id}
    WAIT FOR '${t.title}' to be visible
    CLICK the 'Розв’язок' button
    CLICK the 'Вставити в редактор' button
    CLICK the 'Перевірити' button
    WAIT FOR 'Усе правильно!' to be visible`,
    )
    const file = 'generated/' + name + '.hunt'
    await writeFile(
      join(cwd, file),
      '@title: ' +
        name +
        ' курс\n@context: Перевірка всіх прикладів у редакторі\n\n' +
        steps.join('\n\n') +
        '\n\nDONE.\n',
    )
    if (!specified) targets.push(file)
  }
} else if (!specified) targets.unshift('tests/')
// One fresh Electron profile per course part keeps page targets and draft state independent.
if (args.includes('--course') && !specified) {
  const options = args.filter((arg) => arg !== '--course')
  for (const file of targets.filter((arg) => arg.endsWith('.hunt'))) await runGroup([file, ...options])
} else await runGroup(targets)
async function runGroup(targets) {
  const profile = await mkdtemp(join(tmpdir(), 'krok-test-'))
  const app = spawn(
    process.env.KROK_APP || electron,
    [process.env.KROK_APP ? '--user-data-dir=' + profile : '.', '--remote-debugging-port=' + port],
    { env: { ...process.env, KROK_MANUL: 'yes', KROK_PROFILE: profile }, stdio: 'inherit' },
  )
  try {
    let ready = false
    for (let i = 0; i < 120; i++) {
      try {
        const pages = await (await fetch(url + '/json/list')).json()
        if (pages.some((p) => p.url.startsWith('krok://'))) {
          ready = true
          break
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 100))
    }
    if (!ready) throw Error('Electron не відкрився')
    const test = spawn(
      manul,
      ['run', ...targets, '--cdp', url, '--isolate=false', '--target', 'url=krok://app/', '--timeout', '10s'],
      {
        cwd,
        stdio: 'inherit',
      },
    )
    const [status] = await once(test, 'exit')
    if (status !== 0) process.exitCode = status ?? 1
  } finally {
    if (app.exitCode === null) {
      app.kill('SIGTERM')
      await once(app, 'exit')
    }
    await rm(profile, { recursive: true, force: true })
  }
}
