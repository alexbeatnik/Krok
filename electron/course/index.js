import './advanced.js'
import { ciLessons } from './ci.js'
import { sqlLessons } from './sql.js'
import { gitLessons } from './git.js'
import './projects.js'
import { tsLessons } from './ts.js'
import { pwLessons } from './pw.js'
export const courses = { ts: tsLessons, pw: pwLessons, git: gitLessons, sql: sqlLessons, ci: ciLessons }
export const tasks = new Map()
for (const [track, lessons] of Object.entries(courses))
  lessons.forEach((l, i) => {
    l.track = track
    l.index = i
    l.id = track + '-' + (i + 1)
    l.tasks.forEach((t, j) => {
      t.id = l.id + '-' + (j + 1)
      t.site = l.site
      t.track = track
      t.index = j
      t.lesson = i
      tasks.set(t.id, t)
    })
  })
