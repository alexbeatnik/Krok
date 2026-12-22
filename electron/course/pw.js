import { studioLesson } from './studio.js'
import { basicLessons } from './basics.js'
import { projectLessons } from './projects.js'
import { ordersLesson } from './orders.js'
import { pollingLesson } from './polling.js'
import { bookingLesson } from './booking.js'

// Keep lesson numbering stable for existing progress and drafts.
export function buildPwCourse() {
  return [
    ...structuredClone(basicLessons),
    ...structuredClone(projectLessons),
    ordersLesson(),
    structuredClone(studioLesson),
    structuredClone(pollingLesson),
    structuredClone(bookingLesson),
  ]
}
export const pwLessons = buildPwCourse()
