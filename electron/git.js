import { execFile } from 'node:child_process'
import { isDeepStrictEqual, promisify } from 'node:util'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { existsSync } from 'node:fs'
import { delimiter, isAbsolute, join } from 'node:path'
const spawnGit = promisify(execFile)
const nullPath = process.platform === 'win32' ? 'NUL' : '/dev/null'
const paths = [
  ...(process.env.PATH || '').split(delimiter),
  '/opt/homebrew/bin',
  '/usr/local/bin',
  '/usr/bin',
  '/bin',
].filter(isAbsolute)
const executable = paths
  .map((p) => join(p, process.platform === 'win32' ? 'git.exe' : 'git'))
  .find((p) => existsSync(p))
const allowedFiles = new Set(['README.md', 'test.ts', 'api.ts'])
const forms = [
  /^status( --short| -s)?$/,
  /^status --short --ignored -uall$/,
  /^check-ignore -v \.env$/,
  /^diff( --cached| --staged| --name-only| --stat)?( README\.md| test\.ts)?$/,
  /^show --stat( HEAD)?$/,
  /^log( --oneline)?( main\.\.feature)?$/,
  /^branch( --show-current| qa)?$/,
  /^switch( -c)? (main|feature|qa)$/,
  /^merge (feature|--abort)$/,
  /^rebase main$/,
  /^cherry-pick feature$/,
  /^log --oneline --graph --all$/,
  /^stash (push( -u)?|list|pop)$/,
  /^commit -m "[\p{L}\d ._:!?\/-]{1,72}"$/u,
]
function parse(code) {
  const lines = code
    .split('\n')
    .map((x) => x.trim())
    .filter((x) => x && !x.startsWith('#'))
  if (!lines.length || lines.length > 12) throw Error('Напиши від 1 до 12 команд Git.')
  return lines.map((line) => {
    const cmd = line.replace(/\s+/g, ' ').replaceAll("'", '"')
    const rest = cmd.slice(4)
    const [verb, ...args] = rest.split(' ')
    const fileCommand =
      (verb === 'add' &&
        args.length > 0 &&
        (args.join(' ') === '.' || args.every((a) => allowedFiles.has(a)))) ||
      (verb === 'restore' &&
        args.length === 2 &&
        ['--ours', '--theirs', '--staged'].includes(args[0]) &&
        allowedFiles.has(args[1]))
    if (!cmd.startsWith('git ') || !(fileCommand || forms.some((re) => re.test(rest))))
      throw Error(
        'Перевір команду «' +
          line +
          '». Тут можна виконувати локальні команди з уроків Git. Вводь кожну з нового рядка.',
      )
    return rest.startsWith('commit') ? ['commit', '-m', rest.slice(11, -1)] : rest.split(' ')
  })
}
async function simulate(commands, task, files) {
  if (!executable)
    throw Error('Не знайдено Git. На macOS встанови Command Line Tools командою xcode-select --install.')
  const cwd = await mkdtemp(join(tmpdir(), 'krok-git-'))
  const env = {
    PATH: paths.join(delimiter),
    ...(process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot } : {}),
    HOME: cwd,
    LANG: 'C',
    GIT_CONFIG_GLOBAL: nullPath,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_TERMINAL_PROMPT: '0',
    GIT_EDITOR: 'true',
    GIT_AUTHOR_NAME: 'Student',
    GIT_COMMITTER_NAME: 'Student',
    GIT_AUTHOR_EMAIL: 'student@example.test',
    GIT_COMMITTER_EMAIL: 'student@example.test',
    GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z',
    GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z',
  }
  const git = async (...args) => {
    const { stdout, stderr } = await spawnGit(
      executable,
      ['-c', 'core.hooksPath=' + nullPath, '-c', 'protocol.allow=never', ...args],
      { cwd, env, timeout: 3000 },
    )
    return (stdout + stderr).trimEnd()
  }
  const file = (name, text) => writeFile(join(cwd, name), text + '\n')
  try {
    await git('init', '-q', '-b', 'main')
    await file('README.md', 'QA')
    await git('add', 'README.md')
    await git('commit', '-qm', 'Start')
    if (task.ignore) {
      await mkdir(join(cwd, 'playwright-report'))
      await mkdir(join(cwd, 'test-results/run'), { recursive: true })
      for (const name of [
        '.env',
        '.env.example',
        'report.spec.ts',
        'playwright-report/index.html',
        'test-results/run/trace.zip',
        'run.log',
        'server.log',
        'sample.log',
      ])
        await file(name, 'fixture')
      await file('.gitignore', files['.gitignore'])
    } else if (task.conflict) {
      await git('switch', '-c', 'feature')
      await file('README.md', 'API tests')
      await git('commit', '-qam', 'API')
      await git('switch', 'main')
      await file('README.md', 'UI tests')
      await git('commit', '-qam', 'UI')
      try {
        await git('merge', 'feature')
      } catch (e) {
        if (e.code !== 1 || !(await git('ls-files', '-u'))) throw e
      }
      if (task.files) await file('README.md', files['README.md'].trimEnd())
    } else {
      await git('switch', '-c', 'feature')
      await file('api.ts', 'export const version = 1;')
      await git('add', 'api.ts')
      await git('commit', '-qm', 'API')
      await git('switch', 'main')
      await file('README.md', 'QA\nPractice')
      if (task.diverged) {
        await git('commit', '-qam', 'Practice')
        await git('switch', 'feature')
      } else await file('test.ts', 'const ready = true;')
    }
    const logs = []
    for (const args of commands) {
      let output
      try {
        output = await git(...args)
      } catch (error) {
        if (args[0] !== 'check-ignore' || error.code !== 1) throw error
        output = 'Файл не ігнорується.'
      }
      logs.push('$ git ' + args.join(' ') + '\n' + output)
    }
    const branch = await git('branch', '--show-current'),
      status = await git('status', '--short'),
      stash = await git('stash', 'list'),
      head = await git('log', '-1', '--format=%s %T %P')
    logs.push(branch + ' · ' + (status || 'Чиста робоча папка') + (stash ? '\n' + stash : ''))
    return {
      logs,
      ignored: task.ignore ? await git('ls-files', '--others', '--ignored', '--exclude-standard') : '',
      state: [
        branch,
        status,
        stash,
        head,
        await git('diff', '--cached'),
        await git('diff'),
        await git('ls-files', '-u'),
      ].join('\n'),
    }
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}
export async function runGit(task, code, check) {
  const commands = parse(task.files ? code.Git : code),
    out = await simulate(commands, task, code)
  const rows = []
  if (check) {
    const target = parse(task.solution),
      expected = await simulate(target, task, task.answers)
    rows.push({ label: 'Стан гілки, індексу, коміту та робочої папки', ok: out.state === expected.state })
    const last = target.at(-1).join(' ')
    if (['read', 'log'].includes(task.mode))
      rows.push({
        label: 'Потрібний перегляд Git',
        ok: commands.some(
          (x) =>
            x.join(' ').replace('status -s', 'status --short').replace('diff --staged', 'diff --cached') ===
            last,
        ),
      })
    if (task.ignore)
      rows.push({
        label: 'Проігноровані файли',
        ok: out.ignored === expected.ignored,
        got: out.ignored || 'немає',
        want: expected.ignored,
      })
    if (task.diverged) {
      for (const action of target.filter(([verb]) => ['rebase', 'cherry-pick', 'merge'].includes(verb))) {
        rows.push({
          label: 'git ' + action.join(' '),
          ok: commands.some((args) => isDeepStrictEqual(args, action)),
        })
      }
    }
    if (task.mode === 'pop' || task.mode === 'restore')
      rows.push({
        label: 'Послідовність підготовки й відновлення',
        ok:
          commands.some((x) => x[0] === (task.mode === 'pop' ? 'stash' : 'add')) &&
          commands.some((x) => x.join(' ') === last),
      })
  }
  return { logs: out.logs, rows, ok: check && rows.every((r) => r.ok) }
}
