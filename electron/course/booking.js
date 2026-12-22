import { step, test } from './studio.js'
const key = (name) => ({ method: 'keyboard', arg: name, explain: 'page.keyboard.press · ' + name })
const button = (name) => 'page.getByRole("button", { name: "' + name + '" })'
const tab = (name) => 'page.getByRole("tab", { name: "' + name + '" })'
const item = (name) => 'page.getByRole("menuitem", { name: "' + name + '" })'
export const bookingLesson = {
  site: 'booking',
  title: 'Клавіатура та доступність',
  art: 'target',
  caption: 'Пройди сторінку без миші й перевір фокус, меню та опис помилки.',
  intro:
    'Частина людей працює лише з клавіатурою або зі скринрідером. На сторінці бронювання переговорної є вкладки, форма і меню. Тест має підтвердити, що фокус рухається передбачувано, а стан елементів зрозумілий без кольору.',
  example: `const topic = page.getByLabel("Тема");
await topic.focus();
await page.keyboard.press("Tab");
await expect(topic).not.toBeFocused();`,
  steps: [
    'page.keyboard.press надсилає клавішу елементу, який зараз у фокусі. locator.press спершу переводить фокус на свій елемент. Для перевірки порядку обходу потрібен перший варіант.',
    'Назви клавіш пиши як у браузері — Tab, Enter, Escape, ArrowDown, ArrowRight. Поєднання записують через плюс, наприклад Shift+Tab.',
    'У групі вкладок або меню працюють стрілки. Tab переходить до наступної частини сторінки. aria-selected повідомляє вибрану вкладку, aria-expanded — чи відкрите меню.',
    'toHaveAccessibleName перевіряє назву, яку отримає скринрідер. toHaveAccessibleDescription читає пов’язане пояснення, наприклад текст помилки під полем.',
  ],
  pitfall:
    'Не шукай приховане меню через getByRole для перевірки його стану. Прихований елемент не має ролі у дереві доступності, тож пошук нічого не знайде. Перевір aria-expanded на кнопці.',
  tasks: [
    test(
      'Порядок обходу',
      'Переведи фокус на поле «Тема» через focus. Натисни Tab через page.keyboard.press і перевір, що у фокусі кнопка «Забронювати».',
      'Після focus не вказуй локатор для Tab. Клавіша має піти туди, де зараз фокус.',
      'await page.getByLabel("Тема").focus();\nawait page.keyboard.press("Tab");\nawait expect(' +
        button('Забронювати') +
        ').toBeFocused();',
      [step('focus', 'topic'), key('Tab'), step('toBeFocused', 'book')],
    ),
    test(
      'Вкладки зі стрілками',
      'На вкладці «Сьогодні» натисни ArrowRight через locator.press. Перевір, що вкладка «Завтра» отримала фокус, а її атрибут aria-selected дорівнює "true".',
      'Вкладки мають роль tab. Фокус і вибір — дві різні ознаки, тому потрібні дві перевірки.',
      'await ' +
        tab('Сьогодні') +
        '.press("ArrowRight");\nconst next = ' +
        tab('Завтра') +
        ';\nawait expect(next).toBeFocused();\nawait expect(next).toHaveAttribute("aria-selected", "true");',
      [
        step('press', 'today', 'ArrowRight'),
        step('toBeFocused', 'tomorrow'),
        step('toHaveAttribute', 'tomorrow', 'aria-selected'),
      ],
    ),
    test(
      'Меню з клавіатури',
      'На кнопці «Дії» натисни Enter. Перевір фокус на пункті «Копіювати». Натисни ArrowDown через page.keyboard.press і перевір фокус на «Скасувати бронь».',
      'Пункти меню мають роль menuitem. Перша перевірка підтверджує, що меню вже відкрите і готове прийняти стрілку.',
      'await ' +
        button('Дії') +
        '.press("Enter");\nawait expect(' +
        item('Копіювати') +
        ').toBeFocused();\nawait page.keyboard.press("ArrowDown");\nawait expect(' +
        item('Скасувати бронь') +
        ').toBeFocused();',
      [
        step('press', 'actions', 'Enter'),
        step('toBeFocused', 'copy'),
        key('ArrowDown'),
        step('toBeFocused', 'cancel'),
      ],
    ),
    test(
      'Escape повертає фокус',
      'Відкрий меню кліком на «Дії» й перевір фокус на «Копіювати». Натисни Escape через page.keyboard.press. Перевір, що aria-expanded кнопки «Дії» дорівнює "false" і вона знову у фокусі.',
      'Якщо після закриття фокус загубиться, людині доведеться проходити сторінку з початку. Саме це й перевіряє останній рядок.',
      'const actions = ' +
        button('Дії') +
        ';\nawait actions.click();\nawait expect(' +
        item('Копіювати') +
        ').toBeFocused();\nawait page.keyboard.press("Escape");\nawait expect(actions).toHaveAttribute("aria-expanded", "false");\nawait expect(actions).toBeFocused();',
      [
        step('click', 'actions'),
        step('toBeFocused', 'copy'),
        key('Escape'),
        step('toHaveAttribute', 'actions', 'aria-expanded'),
        step('toBeFocused', 'actions'),
      ],
    ),
    test(
      'Пояснення помилки',
      'Натисни «Забронювати» з порожньою темою. Перевір, що поле «Тема» отримало фокус, а його опис через toHaveAccessibleDescription дорівнює «Вкажи тему зустрічі».',
      'Видимий червоний текст ще не означає, що його почують. Опис з’являється лише тоді, коли поле пов’язане з повідомленням через aria-describedby.',
      'await ' +
        button('Забронювати') +
        '.click();\nconst topic = page.getByLabel("Тема");\nawait expect(topic).toBeFocused();\nawait expect(topic).toHaveAccessibleDescription("Вкажи тему зустрічі");',
      [
        step('click', 'book'),
        step('toBeFocused', 'topic'),
        step('toHaveAccessibleDescription', 'topic', 'Вкажи тему зустрічі'),
      ],
    ),
    test(
      'Бронювання без миші',
      'На вкладці «Сьогодні» натисни ArrowRight. Заповни «Тема» текстом «Ретро» і натисни Enter у цьому полі. Перевір статус «Заброньовано: Ретро · Завтра».',
      'Увесь сценарій проходить без click. Статус підтверджує одразу і вибраний день, і тему.',
      'await ' +
        tab('Сьогодні') +
        '.press("ArrowRight");\nconst topic = page.getByLabel("Тема");\nawait topic.fill("Ретро");\nawait topic.press("Enter");\nawait expect(page.getByRole("status")).toHaveText("Заброньовано: Ретро · Завтра");',
      [
        step('press', 'today', 'ArrowRight'),
        step('fill', 'topic', 'Ретро'),
        step('press', 'topic', 'Enter'),
        step('toHaveText', 'status', 'Заброньовано: Ретро · Завтра'),
      ],
    ),
  ],
}
