const names = {
  dragTo: 'Перетягни',
  click: 'Натисни',
  fill: 'Заповни поле',
  check: 'Познач',
  uncheck: 'Зніми позначку',
  selectOption: 'Вибери значення',
  press: 'Натисни клавішу',
  clear: 'Очисть поле',
  focus: 'Переведи фокус',
  hover: 'Наведи курсор',
  toBeVisible: 'Перевір видимість',
  toBeHidden: 'Перевір, що елемент прихований',
  toBeChecked: 'Перевір позначку',
  toBeEnabled: 'Перевір доступність',
  toBeDisabled: 'Перевір блокування',
  toBeFocused: 'Перевір фокус',
  toHaveText: 'Перевір повний текст',
  toContainText: 'Перевір фрагмент тексту',
  toHaveCount: 'Перевір кількість',
  toHaveAttribute: 'Перевір атрибут',
  toHaveValue: 'Перевір значення поля',
}
/**
 * @typedef {{site:string,title:string,caption:string,art:string,intro:string,example:string,steps:string[],pitfall:string,tasks: Array<{title:string, goal:string, why:string, plan:object[], starter:string, solution:string}>}} LocatorLesson
 * @param {Record<string,string>} loc
 */
export function locatorChapters(loc) {
  /** @type {LocatorLesson[]} */
  const lessons = []
  /** @type {LocatorLesson} */
  let lesson
  function chapter(site, title, caption, art, intro, example, steps, pitfall) {
    lesson = { site, title, caption, art, intro, example, steps, pitfall, tasks: [] }
    lessons.push(lesson)
  }
  function task(title, goal, why, ...specs) {
    const plan = specs.map(([id, m, ...args]) => {
      const neg = m.startsWith('!')
      const method = neg ? m.slice(1) : m
      if (!loc[id] || (method === 'dragTo' && !loc[args[0]]))
        throw Error('Невідомий локатор у вправі ' + title)
      const locator = 'page.' + loc[id]
      const target = method.startsWith('to') ? 'expect(' + locator + ')' + (neg ? '.not' : '') : locator
      const params =
        method === 'dragTo' ? 'page.' + loc[args[0]] : args.map((x) => JSON.stringify(x)).join(', ')
      const line = 'await ' + target + '.' + method + '(' + params + ');'
      return {
        id,
        method,
        args,
        neg,
        line,
        explain:
          (neg ? 'Заперечення · ' : '') +
          names[method] +
          ' · ' +
          locator +
          ' → ' +
          method +
          '(' +
          args.map((x) => JSON.stringify(x)).join(', ') +
          ')',
      }
    })
    lesson.tasks.push({
      title,
      goal,
      why,
      plan,
      starter: '// page — відкрита сторінка\n',
      solution: plan.map((x) => x.line).join('\n'),
    })
  }
  const click = (id) => [id, 'click'],
    fill = (id, s) => [id, 'fill', s],
    visible = (id) => [id, 'toBeVisible'],
    status = (s) => ['status', 'toHaveText', s],
    sum = (n) => ['sum', 'toHaveText', n + ' ₴'],
    value = (id, s) => [id, 'toHaveValue', s],
    count = (n) => ['rows', 'toHaveCount', n]
  return { lessons, chapter, task, click, fill, visible, status, sum, value, count }
}
