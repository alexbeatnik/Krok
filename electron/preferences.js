export const dailyGoals = [1, 2, 3, 5, 8, 10]
export const speeds = [
  [750, 'Повільно'],
  [350, 'Звичайно'],
  [0, 'Миттєво'],
]
export const defaultSpeed = 350
/** @param {unknown} value @returns {value is 0 | 350 | 750} */
export const validSpeed = (value) => speeds.some(([ms]) => value === ms)
