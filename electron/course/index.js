import { promiseLessons } from './async.js'
import { dataLessons } from './data.js'
import { advancedLessons } from './advanced.js'
import { ciLessons } from './ci.js'
import { sqlLessons } from './sql.js'
import { gitLessons } from './git.js'
import { tsLessons } from './ts.js'
import { pwLessons } from './pw.js'
// Inserting lessons in the learning path must not change existing storage keys.
const typescript = [...tsLessons, ...advancedLessons].map((lesson, i) => ({ ...lesson, stableNumber: i + 1 }))
typescript.splice(21, 0, ...promiseLessons)
typescript.push(...dataLessons)
export const courses = { ts: typescript, pw: pwLessons, git: gitLessons, sql: sqlLessons, ci: ciLessons }
export const tasks = new Map()
for (const [track, lessons] of Object.entries(courses))
  lessons.forEach((l, i) => {
    l.track = track
    l.index = i
    l.id = track + '-' + (l.stableNumber ?? i + 1)
    l.tasks.forEach((t, j) => {
      t.id = l.id + '-' + (j + 1)
      t.site = l.site
      t.track = track
      t.index = j
      t.lesson = i
      if (tasks.has(t.id)) throw Error('Повторний ID вправи ' + t.id)
      tasks.set(t.id, t)
    })
  })
