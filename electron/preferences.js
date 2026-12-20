export const dailyGoals = [1, 2, 3, 5, 8, 10]
export const speeds = [
  [750, 'Повільно'],
  [350, 'Звичайно'],
  [0, 'Миттєво'],
]
export const defaultSpeed = 350
export const validSpeed = (value) => speeds.some(([ms]) => value === ms)
