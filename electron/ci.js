import { parse } from 'yaml'
import { isDeepStrictEqual } from 'node:util'
function difference(a, b, path = '') {
  if (isDeepStrictEqual(a, b)) return null
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const row = difference(a[k], b[k], path + (Array.isArray(a) ? '[' + k + ']' : '.' + k))
      if (row) return row
    }
  }
  return {
    label: path,
    want: JSON.stringify(b) ?? 'прибери зайвий ключ',
    got: JSON.stringify(a) ?? 'немає значення',
    ok: false,
  }
}
export function runCI(task, code, check) {
  let doc
  try {
    doc = parse(code, { maxAliasCount: 0, strict: true })
  } catch (e) {
    throw Error('Перевір синтаксис YAML та відступи.\n' + e.message)
  }
  const job = doc?.jobs?.e2e
  if (!job || !Array.isArray(job.steps)) throw Error('Очікую jobs → e2e → steps. Перевір рівні відступів.')
  const logs = [
    'Локальний план · команди не виконуються',
    ...(Array.isArray(doc.on?.schedule)
      ? doc.on.schedule.map((entry) => 'Розклад · ' + String(entry?.cron || 'немає cron'))
      : []),
    ...Object.entries(doc.jobs).map(
      ([id, j]) =>
        id +
        ' · ' +
        String(j?.['runs-on'] || 'Виконавця не задано') +
        (j?.needs ? ' · після ' + [j.needs].flat().join(', ') : ''),
    ),
    'Кроки e2e',
    ...job.steps.map((x, i) => i + 1 + '. ' + (x?.uses || x?.run || 'Крок без команди')),
  ]
  const rows = []
  if (check) {
    const expected = parse(task.solution)
    for (const key of new Set([...Object.keys(expected), ...Object.keys(doc)]))
      rows.push(difference(doc[key], expected[key], key) || { label: key, ok: true })
  }
  return { logs, rows }
}
