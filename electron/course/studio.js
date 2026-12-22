const role = 'await page.getByRole("button", { name: "Увійти" }).click();'
const upload = 'await page.getByLabel("Список замовлень").setInputFiles("demo.csv");'
const pay = 'await page.getByRole("button", { name: "Сплатити" }).click();'
const capture = 'await expect(page.getByTestId("ticket")).toHaveScreenshot("paid.png");'
export const step = (method, id, arg) => ({
  method,
  id,
  arg,
  neg: false,
  explain: [method, id, arg].filter(Boolean).join(' · '),
})
/**
 * @param {string} title
 * @param {string} goal
 * @param {string} why
 * @param {string} body
 * @param {object[]} verify
 * @param {string} [fixtures] Names the test takes from its context.
 */
export const test = (title, goal, why, body, verify, fixtures = 'page') => {
  const build = (content) =>
    'import { test, expect } from "@playwright/test";\n\ntest("' +
    title +
    '", async ({ ' +
    fixtures +
    ' }) => {\n  ' +
    content.replaceAll('\n', '\n  ') +
    '\n});'
  const solution = build(body)
  return {
    title,
    goal,
    why,
    files: { 'test.spec.ts': build('/* TODO */') },
    answers: { 'test.spec.ts': solution },
    solution,
    starter: '',
    verify,
  }
}
export const studioLesson = {
  site: 'studio',
  title: 'Файли, сесії та знімки',
  art: 'browser',
  caption: 'Перевір вхід, обмін CSV і вигляд квитанції у кабінеті.',
  intro:
    'У кабінеті є тестовий профіль, список замовлень і картка оплати. Тут ти побачиш, коли тесту потрібен стан браузера, коли потрібно перехопити подію і коли варто порівнювати пікселі.',
  example: `const pending = page.waitForEvent("download");
await page.getByRole("link", {name: "Завантажити звіт"}).click();
const file = await pending;
expect(file.suggestedFilename()).toBe("report.csv");`,
  steps: [
    'Після входу застосунок пише роль у localStorage. У повному Playwright Test метод context.storageState() читає cookies і дані сховища. У цій лабораторії доступний лише навчальний запис role поточного сайту. Як перенести сесію в інший контекст, показано у довіднику.',
    'setInputFiles прив’язує файл до input type=file. У тренажері шлях demo.csv означає вбудований файл у пам’яті. Порожній масив [] очищає поле. Довільні файли комп’ютера недоступні.',
    'Зареєструй очікування download перед натисканням. Дочекайся його після кліку та перевір suggestedFilename(). У програмі завантаження перехоплюється без запису на диск.',
    'У картки є testId ticket. Для toHaveScreenshot("paid.png") тренажер порівнює її пікселі з видимим еталоном в одній сесії. У повному Playwright Test еталон зберігається окремо. Відкрий у довіднику «Візуальні перевірки» для роботи з такими файлами.',
  ],
  pitfall:
    'Файл стану входу може надати доступ до акаунта. Не додавай його до репозиторію і не завантажуй у звіти. Використовуй лише навчальні дані.',
  tasks: [
    test(
      'Стан після входу',
      'Натисни «Увійти». Прочитай await page.context().storageState(). У першому origin знайди в localStorage запис із name рівним role. Через toBe перевір значення "tester".',
      'Збережи результат у state. Скористайся state.origins[0].localStorage.find та перевір поле value знайденого запису.',
      [
        role,
        'const state = await page.context().storageState();',
        'const role = state.origins[0].localStorage.find(x => x.name === "role");',
        'expect(role?.value).toBe("tester");',
      ].join('\n'),
      [
        step('click', 'login'),
        { method: 'storageState', explain: 'Прочитано стан після входу' },
        { method: 'toBe', expected: 'tester', explain: 'Збережено роль tester' },
      ],
    ),
    test(
      'Імпорт CSV',
      'Передай demo.csv у поле «Список замовлень» і перевір статус «demo.csv · 2 записи» через toHaveText.',
      'Знайди поле через getByLabel. Файл читається асинхронно, тому далі використай перевірку з автоочікуванням.',
      upload + '\nawait expect(page.getByRole("status")).toHaveText("demo.csv · 2 записи");',
      [step('setInputFiles', 'upload', 'demo.csv'), step('toHaveText', 'status', 'demo.csv · 2 записи')],
    ),
    test(
      'Очисти вкладення',
      'Завантаж demo.csv, перевір статус «demo.csv · 2 записи», очисть поле через setInputFiles([]) і перевір «Без файлу».',
      'Перший статус гарантує, що читання файлу вже завершилося. Повторно використай той самий локатор для очищення.',
      [
        upload,
        'await expect(page.getByRole("status")).toHaveText("demo.csv · 2 записи");',
        'await page.getByLabel("Список замовлень").setInputFiles([]);',
        'await expect(page.getByRole("status")).toHaveText("Без файлу");',
      ].join('\n'),
      [
        step('setInputFiles', 'upload', 'demo.csv'),
        step('toHaveText', 'status', 'demo.csv · 2 записи'),
        step('setInputFiles', 'upload', []),
        step('toHaveText', 'status', 'Без файлу'),
      ],
    ),
    test(
      'Назва звіту',
      'Дочекайся download після кліку на посиланні «Завантажити звіт». Перевір запропоновану назву report.csv через toBe.',
      'Посилання має роль link. Не став await перед першим викликом waitForEvent. Збережи Promise і дочекайся його після кліку.',
      'const pending = page.waitForEvent("download");\nawait page.getByRole("link", { name: "Завантажити звіт" }).click();\nconst file = await pending;\nexpect(file.suggestedFilename()).toBe("report.csv");',
      [
        { method: 'waitForEvent', arg: 'download', explain: 'Подію зареєстровано до кліку' },
        step('click', 'download'),
        { method: 'download', explain: 'Отримано подію' },
        { method: 'toBe', expected: 'report.csv', explain: 'Назва report.csv' },
      ],
    ),
    test(
      'Вигляд квитанції',
      'Натисни «Сплатити». Для картки ticket виконай toHaveScreenshot з іменем paid.png.',
      'Знайди саме поточну картку через getByTestId. Якщо пропустити клік, на знімку залишаться інший фон та напис.',
      pay + '\n' + capture,
      [step('click', 'pay'), step('toHaveScreenshot', 'ticket', 'paid.png')],
    ),
  ],
}
