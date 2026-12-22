import { test } from './studio.js'
const api = (method, url, status, title) => ({
  method,
  url,
  status,
  title,
  explain: method.toUpperCase() + ' ' + url + ' → ' + status,
})
const value = (method, want, options = {}) => ({
  method,
  want,
  ...options,
  explain:
    (options.poll ? 'expect.poll · ' : '') +
    (options.neg ? 'not.' : '') +
    method +
    ' · ' +
    JSON.stringify(want),
})
const start = api('post', '/exports', 202)
const read = api('get', '/exports/1', 200)
const both = 'page, request'
const begin = 'const { id } = await (await request.post("/exports", { data: {} })).json();\n'
const helper = test(
  'Очікування в окремій функції',
  'У файлі api.ts допиши waitForExport. Через expect.poll дочекайся стану "ready" для переданого id. У тесті запусти вивантаження, виклич waitForExport, потім прочитай його ще раз і перевір, що rows дорівнює 1.',
  'Винеси лише очікування. Перевірка змісту звіту залишається в тесті, тож за назвою тесту зрозуміло, що саме зламалося.',
  begin +
    'await waitForExport(request, id);\nconst report = await (await request.get("/exports/" + id)).json();\nexpect(report.rows).toBe(1);',
  [start, read, value('toBe', 'ready', { poll: true }), read, value('toBe', 1)],
  both,
)
const helperFile = (body) =>
  `import { expect } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";

export async function waitForExport(request: APIRequestContext, id: number) {
  ${body}
}`
const withImport = (text) =>
  text.replace('"@playwright/test";\n', '"@playwright/test";\nimport { waitForExport } from "./api";\n')
helper.files = {
  'api.ts': helperFile('/* TODO */'),
  'test.spec.ts': withImport(helper.files['test.spec.ts']),
}
helper.answers = {
  'api.ts': helperFile(`await expect.poll(async () => {
    const response = await request.get("/exports/" + id);
    return (await response.json()).state;
  }).toBe("ready");`),
  'test.spec.ts': withImport(helper.answers['test.spec.ts']),
}
helper.solution = Object.values(helper.answers).join('\n\n')

export const pollingLesson = {
  site: 'desk',
  title: 'Фонові операції та повторні перевірки',
  art: 'loop',
  caption: 'Дочекайся готовності звіту через expect.poll і toPass.',
  intro:
    'Сервер не завжди встигає виконати роботу за один запит. Desk готує вивантаження у фоні. POST /exports одразу відповідає 202 і повертає id. GET /exports/{id} показує стан, який змінюється від queued до running і ready. Поле rows містить кількість заявок, доки звіт не готовий, там null.',
  example: `await expect.poll(async () => {
  const response = await request.get("/exports/1");
  return (await response.json()).state;
}).toBe("ready");`,
  steps: [
    'Код 202 означає, що запит прийнято, а роботу ще не завершено. Збережи id з відповіді, щоб далі питати саме про своє вивантаження.',
    'expect.poll отримує функцію. Playwright викликає її знову, доки повернене значення не пройде перевірку. Типові паузи — 100, 250, 500, далі 1000 мілісекунд. Загальний ліміт за замовчуванням дорівнює 5 секундам, його можна змінити через timeout.',
    'await expect(async () => { … }).toPass() повторює цілий блок. Це зручно, коли разом мають виконатися кілька умов. У повному Playwright toPass не має власного ліміту часу, тому передавай timeout. У тренажері будь-яке очікування обмежене 8 секундами.',
    'Локатори такого обгортання не потребують. toHaveText і toBeVisible самі чекають на зміну сторінки. poll і toPass потрібні для значень з API, бази чи файлу.',
  ],
  pitfall:
    'Не став у блок повторення дію, яка створює дані. Кожна спроба toPass виконала б POST ще раз. Повторюй лише читання.',
  tasks: [
    test(
      'Дочекайся готовності',
      'Запусти вивантаження через POST /exports з порожнім об’єктом data. Перевір код 202 і збережи id. Через expect.poll читай GET /exports/{id}, доки state не стане "ready".',
      'Функція для poll має повернути саме рядок state. Не забудь await перед expect.poll, інакше тест завершиться раніше за очікування.',
      `const started = await request.post("/exports", { data: {} });
expect(started.status()).toBe(202);
const { id } = await started.json();
await expect.poll(async () => {
  const response = await request.get("/exports/" + id);
  return (await response.json()).state;
}).toBe("ready");`,
      [start, value('toBe', 202), read, value('toBe', 'ready', { poll: true })],
      both,
    ),
    test(
      'Кілька умов разом',
      'Запусти вивантаження. Через toPass повторюй блок, у якому GET /exports/{id} повертає код 200, а тіло через toMatchObject містить state "ready" і rows 1.',
      'Виклич POST до блоку. Усередині стрілки лиши GET і дві перевірки. toPass викликають на результаті expect від цієї функції.',
      begin +
        `await expect(async () => {
  const response = await request.get("/exports/" + id);
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ state: "ready", rows: 1 });
}).toPass({ timeout: 5000 });`,
      [
        start,
        read,
        value('toBe', 200),
        value('toMatchObject', { state: 'ready', rows: 1 }),
        { method: 'toPass', explain: 'Блок пройшов через toPass' },
      ],
      both,
    ),
    test(
      'Звіт бачить нову заявку',
      'Створи заявку «Друк» через POST /issues. Потім запусти вивантаження і через expect.poll дочекайся, доки поле rows дорівнюватиме 2.',
      'Порядок важливий. Вивантаження рахує заявки в момент запуску. До готовності rows дорівнює null, тому перші спроби очікувано не пройдуть.',
      'await request.post("/issues", { data: { title: "Друк" } });\n' +
        begin +
        `await expect.poll(async () => {
  const response = await request.get("/exports/" + id);
  return (await response.json()).rows;
}).toBe(2);`,
      [api('post', '/issues', 201, 'Друк'), start, read, value('toBe', 2, { poll: true })],
      both,
    ),
    test(
      'Вийти з черги',
      'Запусти вивантаження. Через expect.poll із запереченням .not дочекайся, доки state перестане дорівнювати "queued".',
      'Заперечення стоїть перед назвою перевірки. Така умова підтверджує, що обробка почалась, але нічого не каже про її завершення.',
      begin +
        `await expect.poll(async () => {
  const response = await request.get("/exports/" + id);
  return (await response.json()).state;
}).not.toBe("queued");`,
      [start, read, value('toBe', 'queued', { poll: true, neg: true })],
      both,
    ),
    helper,
  ],
}
