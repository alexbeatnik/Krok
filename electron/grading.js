import { isDeepStrictEqual } from 'node:util'
export function checkPlan(plan, trace) {
  let pos = 0
  const rows = plan.map((step) => {
    const i = trace.findIndex(
      (a, i) =>
        i >= pos &&
        a.method === step.method &&
        a.neg === step.neg &&
        isDeepStrictEqual(a.args, step.args) &&
        (step.id === 'rows' || step.id === 'buys'
          ? a.ids.length > 0 && a.ids.every((x) => x.startsWith(step.id === 'rows' ? 'row' : 'buy'))
          : a.ids.length === 1 && a.ids[0] === step.id),
    )
    if (i !== -1) pos = i + 1
    return { label: step.explain, ok: i !== -1 }
  })
  return rows
}
export function projectRows(task, trace, code, items) {
  let pos = 0
  const rows = task.verify.map((v) => {
    if (v.clean) return { label: v.explain, ok: items.length === 1 && items[0].id === 1 && !items[0].done }
    const index = trace.findIndex(
      (a, i) =>
        i >= pos &&
        a.method === v.method &&
        (!v.soft || a.soft) &&
        (!v.poll || a.poll) &&
        !!v.neg === !!a.neg &&
        (v.want === undefined || isDeepStrictEqual(v.want, a.want)) &&
        (!v.phase || a.phase === v.phase) &&
        (!v.mode || v.mode === a.mode) &&
        (!v.id || a.ids?.includes(v.id)) &&
        (!v.selector || a.path?.some(([key]) => key === v.selector)) &&
        (v.arg === undefined || isDeepStrictEqual(v.arg, a.args?.[0])) &&
        (v.expected === undefined || isDeepStrictEqual(a.actual, v.expected)) &&
        (!v.url || (v.url === a.url && v.status === a.result.status)) &&
        (!v.title || a.data?.title === v.title),
    )
    if (index !== -1) pos = index + 1
    return { label: v.explain, ok: index !== -1 }
  })
  for (const file of Object.keys(code))
    rows.push({
      label: file + ' · заповнені пропуски',
      ok: !code[file].includes('/* TODO */') && code[file].trim().length > 0,
    })
  return rows
}
