import { dailyGoals, defaultSpeed, validSpeed } from '../electron/preferences.js'
export function loadProgress(tasks, courses) {
  const defaults = {
    theme: 'light',
    track: 'ts',
    goal: 3,
    done: {},
    drafts: {},
    days: {},
    last: {},
    speed: defaultSpeed,
  }
  let raw
  try {
    raw = localStorage.getItem('krok1')
    if (!raw) return defaults
    const state = JSON.parse(raw)
    if (!state || typeof state !== 'object') throw Error('Некоректний формат')
    if (Object.hasOwn(courses, state.track)) defaults.track = state.track
    if (state.theme === 'dark') defaults.theme = 'dark'
    if (dailyGoals.includes(state.goal)) defaults.goal = state.goal
    if (validSpeed(state.speed)) defaults.speed = state.speed
    for (const [id, t] of tasks) {
      if (state.done?.[id]) defaults.done[id] = state.done[id]
      const draft = state.drafts?.[id],
        code = draft?.code
      if (
        t.files
          ? code && Object.keys(t.files).every((f) => typeof code[f] === 'string')
          : typeof code === 'string'
      )
        defaults.drafts[id] = t.files
          ? { ...draft, code: Object.fromEntries(Object.keys(t.files).map((f) => [f, code[f]])) }
          : draft
    }
    for (const [date, ids] of Object.entries(state.days || {}))
      if (/^\d{4}-\d\d-\d\d$/.test(date) && Array.isArray(ids))
        defaults.days[date] = ids.filter((id) => tasks.has(id))
    for (const track of Object.keys(courses))
      if (tasks.get(state.last?.[track])?.track === track) defaults.last[track] = state.last[track]
  } catch {
    try {
      if (raw) localStorage.setItem('krok-backup-' + Date.now(), raw)
    } catch {}
  }
  return defaults
}
