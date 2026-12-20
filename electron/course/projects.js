/**
 * @typedef {object} VerificationStep
 * @property {string} method
 * @property {string} explain
 * @property {string} [id]
 * @property {unknown} [arg]
 * @property {string} [url]
 * @property {number} [status]
 * @property {string} [phase]
 * @property {string} [title]
 * @property {string} [mode]
 * @property {unknown} [expected]
 */
export const projectLessons = []
let lesson
function chapter(site, title, caption, art, intro, example, steps, pitfall) {
  lesson = { site, title, caption, art, intro, example, steps, pitfall, tasks: [] }
  projectLessons.push(lesson)
}
// A marked section is editable starter work. Solutions replace all portions together.
const gap = (code) => '«' + code + '»'
const block = (code) => code.replaceAll('\n', '\n  ')
const base = 'import { test, expect } from "@playwright/test";\n'
const spec = (imp, title, body, hooks = '') =>
  base +
  imp +
  '\n\n' +
  hooks +
  'test("' +
  title +
  '", async ({ page, request }) => {\n  ' +
  block(body) +
  '\n});'
function project(title, goal, why, files, verify) {
  const split = (answer) =>
    Object.fromEntries(
      Object.entries(files).map(([key, text]) => [
        key,
        text.replace(/«([\s\S]*?)»/g, (_, code) => (answer ? code : '/* TODO */')),
      ]),
    )
  lesson.tasks.push({
    title,
    goal,
    why,
    files: split(false),
    answers: split(true),
    verify,
    starter: '',
    solution: Object.values(split(true)).join('\n\n'),
  })
}
const action = (method, id, arg) => ({
  method,
  id,
  arg,
  explain: method + ' · ' + id + (arg !== undefined ? ' → ' + arg : ''),
})
const check = (expected, method = 'toBe') => ({
  method,
  expected,
  explain: method + '(' + JSON.stringify(expected) + ')',
})
const api = (method, url, status, phase = 'test', title) => ({
  method,
  url,
  status,
  phase,
  title,
  explain: phase + ' · ' + method.toUpperCase() + ' ' + url + ' → ' + status + (title ? ' · ' + title : ''),
})
const event = (method, mode) => ({ method, mode, explain: method + (mode ? ' · ' + mode : '') })
const read = (id, status = 200, phase) => api('get', '/issues/' + id, status, phase)
const create = (name, phase) => api('post', '/issues', 201, phase, name)
const remove = (id, phase) => api('delete', '/issues/' + id, 204, phase)
const reload = event('reload')
const heading = action('toBeVisible', 'title')
const closed = (title) => action('toHaveText', 'status', 'Закрито: ' + title)
const imports = 'import type { Page } from "@playwright/test";\n'
const status = 'await expect(page.getByRole("status")).toHaveText('
const click = 'await page.getByRole("button", { name: "Закрити" }).click();'
chapter(
  'shop',
  'Page Object і контроли',
  'Пиши класи сторінок та шукай контроли в межах компонента.',
  'browser',
  'Тепер ти працюєш у кількох файлах. Відкрий кожну вкладку з TODO. У Shop.ts опиши взаємодію зі сторінкою. У test.spec.ts створи об’єкт і виклич метод. Усі вкладки компілюються разом. Розв’язок можна переглянути для кожного файлу.',
  'import type { Page } from "@playwright/test";\nexport class Menu {\n  constructor(readonly page: Page) {}\n  row(name: string) {\n    return this.page.getByRole("listitem")\n      .filter({ hasText: name });\n  }\n}',
  [
    'Клас описує, які дані й дії має об’єкт. new Menu(page) створює екземпляр. constructor виконується один раз. readonly page у параметрі конструктора зберігає посилання в this.page.',
    'import type дає тип Page для компілятора. export робить клас видимим з іншого модуля. Імпорт { Menu } з "./Menu" шукає сусідній файл Menu.ts.',
    'Контрол — елемент керування. У меню кілька однакових кнопок. Спочатку знайди рядок за назвою товару через filter, а тоді шукай кнопку всередині рядка.',
    'Методи сторінки називай за наміром користувача, наприклад addDrink. Бізнес-очікування лишай у тесті, щоб з назви й перевірки було видно мету.',
  ],
  'Якщо в методі пропустити this, пошук піде в локальних змінних. Методи, що викликають click або fill через await, оголошуй асинхронними.',
)
function shop(title, goal, why, method, body, checks) {
  project(
    title,
    goal,
    why,
    {
      'Shop.ts':
        imports +
        '\nexport class Shop {\n  constructor(readonly page: Page) {}\n\n  ' +
        block(method) +
        '\n}',
      'test.spec.ts': spec(
        'import { Shop } from "./Shop";',
        title,
        'const shop = new Shop(page);\n' + gap(body),
      ),
    },
    checks,
  )
}
shop(
  'Об’єкт сторінки',
  'У Shop.ts поверни локатор заголовка з heading(). У тесті перевір видимість через shop.heading().',
  'Метод повертає локатор без await. Очікування виконує тест.',
  'heading() {\n  ' + gap('return this.page.getByRole("heading");') + '\n}',
  'await expect(shop.heading()).toBeVisible();',
  [heading],
)
shop(
  'Пошук за підписом',
  'Створи метод search для введення тексту в поле «Пошук». Знайди його через getByLabel. У тесті введи «Какао» і перевір значення.',
  'Поле має aria-label «Пошук». Для перевірки можна знайти його через підказку «Знайти напій».',
  'async search(text: string) {\n  ' + gap('await this.page.getByLabel("Пошук").fill(text);') + '\n}',
  'await shop.search("Какао");\nawait expect(page.getByPlaceholder("Знайти напій")).toHaveValue("Какао");',
  [
    { ...action('fill', 'search', 'Какао'), selector: 'getByLabel' },
    action('toHaveValue', 'search', 'Какао'),
  ],
)
shop(
  'Пошук у рядку',
  'Поверни рядок меню за назвою через filter з hasText. Знайди в рядку «Лате» кнопку й натисни її. Перевір «70 ₴».',
  'Обмеж пошук до одного listitem перед getByRole("button"). Сума має test id sum.',
  'row(name: string) {\n  ' +
    gap('return this.page.getByRole("listitem").filter({ hasText: name });') +
    '\n}',
  'await shop.row("Лате").getByRole("button").click();\nawait expect(page.getByTestId("sum")).toHaveText("70 ₴");',
  [{ ...action('click', 'buy0'), selector: 'filter' }, action('toHaveText', 'sum', '70 ₴')],
)
shop(
  'Параметр методу',
  'Реалізуй add з пошуком кнопки за title «Додати » та назвою. Додай Какао і Лате, потім перевір «130 ₴».',
  'З’єднай сталий початок рядка з name. В обох викликах працює та сама реалізація.',
  'async add(name: string) {\n  ' + gap('await this.page.getByTitle("Додати " + name).click();') + '\n}',
  'await shop.add("Какао");\nawait shop.add("Лате");\nawait expect(page.getByTestId("sum")).toHaveText("130 ₴");',
  [
    { ...action('click', 'buy2'), selector: 'getByTitle' },
    action('click', 'buy0'),
    action('toHaveText', 'sum', '130 ₴'),
  ],
)
shop(
  'Стабільний test id',
  'Напиши buy для кнопок з test id buy-0, buy-1, buy-2. Купи Еспресо двічі через цикл і перевір суму 90 ₴.',
  'Ідентифікатор утворюється з префікса та індексу. Цикл з двох ітерацій зменшує дублювання.',
  'async buy(index: number) {\n  ' + gap('await this.page.getByTestId("buy-" + index).click();') + '\n}',
  'for (let i = 0; i < 2; i++) await shop.buy(1);\nawait expect(page.getByTestId("sum")).toHaveText("90 ₴");',
  [
    { ...action('click', 'buy1'), selector: 'getByTestId' },
    action('click', 'buy1'),
    action('toHaveText', 'sum', '90 ₴'),
  ],
)
shop(
  'Бізнес-дія',
  'Реалізуй order з двома кліками. Додай Лате через buy-0, натисни «Замовити». У тесті виклич метод і перевір статус «Замовлення прийнято».',
  'Об’єднай деталі інтерфейсу в методі. Тест має чекати на результат, який бачить покупець.',
  'async order() {\n  ' +
    gap(
      'await this.page.getByTestId("buy-0").click();\n  await this.page.getByRole("button", { name: "Замовити" }).click();',
    ) +
    '\n}',
  'await shop.order();\n' + status + '"Замовлення прийнято");',
  [action('click', 'buy0'), action('click', 'order'), action('toHaveText', 'status', 'Замовлення прийнято')],
)
chapter(
  'profile',
  'Патерни та тестові дані',
  'Поєднай Page Component, фабрики даних і параметризовані тести.',
  'layers',
  'Патерн — спосіб вирішення повторюваної проблеми. Фабрика створює приклад даних. Об’єкт компонента працює з частиною сторінки. Тест обирає дані, керує сценарієм і перевіряє результат.',
  'type User = { name: string; email: string };\nfunction makeUser(patch: Partial<User> = {}): User {\n  return { name: "Ян", email: "qa@test.ua", ...patch };\n}\nconst user = makeUser({ name: "Лев" });',
  [
    'Partial<User> робить усі ключі необов’язковими на вході. Порожній об’єкт після = використовується, якщо аргумент не передали.',
    'Останній spread ...patch замінює тільки передані поля. Повертай новий об’єкт для кожного виклику, щоб випадкова зміна не перейшла в інший тест.',
    'Компонент форми має знати її поля. Специфікація знає сценарій. Окремий модуль даних не повинен знати про браузер.',
    'test.step групує дії під назвою в журналі. Якщо крок асинхронний, чекай на його завершення перед перевіркою.',
  ],
  'Абстракція корисна, коли робить намір зрозумілішим. Один клас на всі екрани швидко стає важким для підтримки.',
)
const formClass =
  imports +
  'import type { User } from "./data";\nexport class Form {\n  constructor(readonly page: Page) {}\n  async fill(user: User) {\n    await this.page.getByLabel("Ім’я").fill(user.name);\n    await this.page.getByLabel("Пошта").fill(user.email);\n  }\n  async submit() {\n    await this.page.getByRole("button", { name: "Зберегти" }).click();\n  }\n}'
for (const [i, [title, goal, user, mail, expected]] of [
  [
    'Фабрика',
    'Сформуй значення за замовчуванням і використай makeUser() без аргументів.',
    'Ян',
    'qa@test.ua',
    'Збережено: Ян',
  ],
  [
    'Часткове оновлення',
    'Передай у фабрику тільки ім’я «Лев». Пошта має залишитися стандартною.',
    'Лев',
    'qa@test.ua',
    'Збережено: Лев',
  ],
  [
    'Негативний сценарій',
    'Перевизнач пошту на «wrong», щоб форма відхилила дані.',
    'Ян',
    'wrong',
    'Перевір пошту',
  ],
  [
    'Порожнє ім’я',
    'Перевизнач ім’я на порожній рядок. Перевір обов’язковість поля.',
    '',
    'qa@test.ua',
    'Вкажи ім’я',
  ],
  [
    'Компонент форми',
    'У Form.ts допиши submit через getByRole. У тесті передай «Анна» й anna@test.ua.',
    'Анна',
    'anna@test.ua',
    'Збережено: Анна',
  ],
  [
    'Групування кроків',
    'Передай «Макс» і max@test.ua. Обгорни заповнення та надсилання у test.step.',
    'Макс',
    'max@test.ua',
    'Збережено: Макс',
  ],
].entries()) {
  const fields = [
    user !== 'Ян' ? 'name: "' + user + '"' : '',
    mail !== 'qa@test.ua' ? 'email: "' + mail + '"' : '',
  ].filter(Boolean)
  const call = 'const user = makeUser(' + (fields.length ? '{ ' + fields.join(', ') + ' }' : '') + ');'
  const submit = 'await form.fill(user);\nawait form.submit();'
  const body =
    call +
    '\n' +
    (i === 5 ? 'await test.step("Профіль", async () => {\n  ' + block(submit) + '\n});' : submit) +
    '\n' +
    status +
    JSON.stringify(expected) +
    ');'
  const data =
    'export type User = { name: string; email: string };\nexport function makeUser(patch: Partial<User> = {}): User {\n  return { name: "Ян", email: "qa@test.ua", ' +
    (i < 4 ? gap('...patch') : '...patch') +
    ' };\n}'
  project(
    title,
    goal + ' Заповни форму, надішли її і перевір статус «' + expected + '». Базові дані — Ян і qa@test.ua.',
    'Використай makeUser, потім методи fill та submit екземпляра form. Прочитай статус через getByRole("status"). ' +
      (i === 5
        ? 'Синтаксис кроку — await test.step("Профіль", async () => { … }).'
        : 'У data.ts розгорни patch після стандартних полів.'),
    {
      'test.spec.ts': spec(
        'import { Form } from "./Form";\nimport { makeUser } from "./data";',
        title,
        'const form = new Form(page);\n' + gap(body),
      ),
      'Form.ts': i === 4 ? formClass.replace(/await this.page.getByRole.*;/, gap) : formClass,
      'data.ts': data,
    },
    [
      action('fill', 'name', user),
      action('fill', 'email', mail),
      action('click', 'save'),
      action('toHaveText', 'status', expected),
    ],
  )
}
const clientImport = 'import type { APIRequestContext } from "@playwright/test";\n'
const contract =
  'Кожен запуск починається з однієї заявки { id: 1, title: "Демо", done: false }. GET /issues повертає масив, GET /issues/1 — об’єкт. POST /issues з data: { title } створює заявку. PATCH /issues/{id} приймає { done: true }. DELETE /issues/{id} повертає 204 без тіла.'
chapter(
  'desk',
  'API та HTTP',
  'Створи API-клієнт і перевір статуси, JSON та помилкові запити.',
  'function',
  'Браузер показує стан, а API дає програмний доступ до тих самих даних. У тебе є справжній локальний HTTP-сервер Desk і об’єкт request від Playwright. ' +
    contract,
  'const res = await request.get("/issues/1");\nexpect(res.status()).toBe(200);\nconst issue = await res.json();\nexpect(issue.title).toBe("Демо");',
  [
    'Метод та шлях визначають дію й ресурс. Заголовки описують формат. Об’єкт у data Playwright серіалізує в JSON. request одержує відповідь без кліку в браузері.',
    'status() читається одразу. json() читається через await. 200 означає успіх із результатом, 201 — створення, 204 — успіх без тіла.',
    '404 означає відсутній ресурс, 409 — конфлікт з наявним записом, 422 — неправильні дані. Сам по собі запит із кодом 404 може успішно завершитися. Перевіряй код явно.',
    'API-клієнт ховає шляхи та форму запитів. Тест відповідає за очікування. Виклич page.reload(), щоб оновити список у браузері після прямої зміни на сервері.',
  ],
  'Приведення типу через as не перевіряє JSON під час виконання. Для критичних полів додай перевірки значень або схеми.',
)
function apiTask(title, goal, why, signature, impl, body, verify) {
  project(
    title,
    goal,
    why,
    {
      'api.ts':
        clientImport +
        'export async function send(request: APIRequestContext' +
        signature +
        ') {\n  ' +
        gap('return ' + impl + ';') +
        '\n}',
      'test.spec.ts': spec('import { send } from "./api";', title, gap(body)),
    },
    verify,
  )
}
apiTask(
  'Отримай заявку',
  'У send виконай GET /issues/1 за параметром id. У тесті перевір статус 200 та title «Демо».',
  'Передай request та 1 у send. Дочекайся json(), потім перевір title через toBe.',
  ', id: number',
  'request.get("/issues/" + id)',
  'const r = await send(request, 1);\nexpect(r.status()).toBe(200);\nexpect((await r.json()).title).toBe("Демо");',
  [read(1), check(200), check('Демо')],
)
apiTask(
  'Немає ресурсу',
  'Виконай GET /issues/99 та перевір статус 404 і поле error зі значенням "not found".',
  'Негативний тест має підтвердити конкретну причину відмови.',
  ', id: number',
  'request.get("/issues/" + id)',
  'const r = await send(request, 99);\nexpect(r.status()).toBe(404);\nexpect((await r.json()).error).toBe("not found");',
  [read(99, 404), check(404), check('not found')],
)
apiTask(
  'Створення через POST',
  'Створи заявку «Друк», перевір 201 та done рівне false. Онови сторінку.',
  'Передай назву в data. Оновлення браузера окреме від HTTP-запиту.',
  ', title: string',
  'request.post("/issues", { data: { title } })',
  'const r = await send(request, "Друк");\nexpect(r.status()).toBe(201);\nexpect((await r.json()).done).toBe(false);\nawait page.reload();',
  [create('Друк'), check(201), check(false), reload],
)
apiTask(
  'Неправильні дані',
  'Надішли POST з порожнім title. Перевір 422 та error "title required".',
  'Відсутність назви перевіряє сервер. Передай порожній рядок як значення поля.',
  ', title: string',
  'request.post("/issues", { data: { title } })',
  'const r = await send(request, "");\nexpect(r.status()).toBe(422);\nexpect((await r.json()).error).toBe("title required");',
  [api('post', '/issues', 422), check(422), check('title required')],
)
apiTask(
  'Зміна через PATCH',
  'Познач заявку 1 виконаною через PATCH. Перевір 200 та поле done = true, онови сторінку.',
  'Надішли тільки змінюване поле в data. У відповіді отримаєш оновлений об’єкт.',
  ', id: number',
  'request.patch("/issues/" + id, { data: { done: true } })',
  'const r = await send(request, 1);\nexpect(r.status()).toBe(200);\nexpect((await r.json()).done).toBe(true);\nawait page.reload();',
  [api('patch', '/issues/1', 200), check(200), check(true), reload],
)
apiTask(
  'Видалення',
  'Видали запис 1, перевір 204. Повторно прочитай його через request.get і перевір 404. Онови сторінку.',
  'Відповідь 204 не містить JSON. Перевір наслідок через окремий GET.',
  ', id: number',
  'request.delete("/issues/" + id)',
  'expect((await send(request, 1)).status()).toBe(204);\nconst r = await request.get("/issues/1");\nexpect(r.status()).toBe(404);\nawait page.reload();',
  [remove(1), check(204), read(1, 404), check(404), reload],
)
chapter(
  'desk',
  'Передумови та очищення',
  'Зв’яжи beforeEach, перевірки в UI, постумови й afterEach.',
  'check',
  'Передумова робить сценарій можливим. Постумова описує стан після дії. Очищення прибирає тестові дані навіть після помилки. Не змішуй перевірку бізнес-результату з видаленням слідів тесту. ' +
    contract,
  'let id: number;\ntest.beforeEach(async ({ request }) => {\n  const r = await request.post("/issues", { data: { title: "Нова" } });\n  id = (await r.json()).id;\n});\ntest.afterEach(async ({ request }) => {\n  if (id) await request.delete("/issues/" + id);\n});',
  [
    'Спочатку виконується beforeEach. Підготуй дані через API та запам’ятай повернений id. Якщо його вгадувати, тест зламається на іншій базі.',
    'Сценарій test працює через UI. Після POST браузер усе ще показує старі дані, тому виконай await page.reload(). Для конкретної заявки доступний test id issue- плюс її id.',
    'Постумову перевір іншим шляхом. Після кліку в браузері перевір збереження через GET і поле done. Дочекайся статусу «Закрито: Назва» перед читанням.',
    'Після тіла тесту виконується afterEach. Прибирай тільки записи свого тесту та перевіряй 204. Якщо підготовка впала, id може бути відсутнім.',
  ],
  'Коли після DELETE у браузері ще видно заявку, розрізняй збережений стан і останнє відображення. UI оновлюється через page.reload().',
)
const helpers =
  clientImport +
  `
export async function seed(request: APIRequestContext, title: string) {
  const res = await request.post("/issues", { data: { title } });
  if (res.status() !== 201) throw new Error("Помилка створення");
  return (await res.json()).id as number;
}
export async function clean(request: APIRequestContext, id: number) {
  return request.delete("/issues/" + id);
}`
const pom =
  imports +
  `
export class Desk {
  constructor(readonly page: Page) {}
  row(id: number) {
    return this.page.getByTestId("issue-" + id);
  }
  async close(id: number) {
    await this.row(id).getByRole("button").click();
  }
}`
for (const [i, [title, desc]] of [
  ['Підготовка даних', 'У тесті прочитай нову заявку через GET і перевір її title.'],
  ['Видимість запису', 'Онови сторінку та перевір видимість рядка через desk.row(id).'],
  ['Захист від дубля', 'У тесті повтори POST з тією самою назвою та перевір конфлікт 409.'],
  [
    'Перевірка збереження',
    'Онови сторінку, закрий заявку через desk.close(id), перевір статус у браузері. Через GET перевір done = true.',
  ],
  [
    'Після очищення',
    'Перевір видимість рядка після оновлення. В afterEach після видалення додатково підтвердь через GET статус 404.',
  ],
  [
    'Комбінований сценарій',
    'Допиши метод close об’єкта Desk. Онови UI, закрий заявку, перевір текст статусу, через GET перевір done = true. Після видалення перевір ще й 404.',
  ],
].entries()) {
  const name = 'Реліз',
    get = 'const r = await request.get("/issues/" + id);'
  const hooks =
    'let id: number;\n\ntest.beforeEach(async ({ request }) => {\n  ' +
    gap('id = await seed(request, "Реліз");') +
    '\n});\n\ntest.afterEach(async ({ request }) => {\n  if (!id) return;\n  ' +
    gap(
      'const deleted = await clean(request, id);\n  expect(deleted.status()).toBe(204);' +
        (i >= 4 ? '\n  ' + get + '\n  expect(r.status()).toBe(404);' : ''),
    ) +
    '\n});\n\n'
  let body
  /** @type {VerificationStep[]} */
  let verify
  if (i === 0) {
    body = get + '\nexpect((await r.json()).title).toBe("Реліз");'
    verify = [read(2), check(name)]
  } else if (i === 2) {
    body =
      'const r = await request.post("/issues", { data: { title: "Реліз" } });\nexpect(r.status()).toBe(409);'
    verify = [api('post', '/issues', 409), check(409)]
  } else {
    body = 'await page.reload();\nconst desk = new Desk(page);\n'
    verify = [reload]
    if (i === 1 || i === 4) {
      body += 'await expect(desk.row(id)).toBeVisible();'
      verify.push(action('toBeVisible', 'row2'))
    } else {
      body +=
        'await desk.close(id);\n' +
        status +
        '"Закрито: Реліз");\n' +
        get +
        '\nexpect((await r.json()).done).toBe(true);'
      verify.push(action('click', 'done2'), closed(name), read(2), check(true))
    }
  }
  project(
    title,
    'В beforeEach створи «Реліз» через seed. ' +
      desc +
      ' В afterEach видали створену заявку через clean і перевір 204.',
    'Відкрий api.ts для сигнатур seed та clean. Збережи id у змінній модуля. ' +
      (i >= 3 ? 'Після закриття очікуй «Закрито: Реліз» за роллю status. ' : '') +
      'Для GET використай "/issues/" + id.',
    {
      'test.spec.ts': spec(
        'import { seed, clean } from "./api";\nimport { Desk } from "./Desk";',
        title,
        gap(body),
        hooks,
      ),
      'api.ts': helpers,
      'Desk.ts':
        i === 5
          ? pom.replace(
              'await this.row(id).getByRole("button").click();',
              gap('await this.row(id).getByRole("button").click();'),
            )
          : pom,
    },
    [
      create(name, 'beforeEach'),
      ...verify,
      remove(2, 'afterEach'),
      { ...check(204), phase: 'afterEach' },
      ...(i >= 4 ? [read(2, 404, 'afterEach'), { ...check(404), phase: 'afterEach' }] : []),
      { clean: true, explain: 'Залишилася тільки початкова заявка' },
    ],
  )
}
chapter(
  'desk',
  'Моки та маршрути',
  'Підміняй відповіді й відтворюй відмови мережі у браузері.',
  'fork',
  'Мок повертає керовану відповідь замість реального сервера. Тут кнопка «Закрити» надсилає PATCH на /issues/1. Установи маршрут до кліку. У тренажері підтримуються статичні правила для локальних заявок. Динамічну зміну через route.fetch розібрано в довіднику.',
  'await page.route("**/issues/1", route =>\n  route.fulfill({ status: 503, json: { error: "busy" } })\n);\nawait page.getByRole("button").click();',
  [
    'Маска **/issues/1 покриває повну адресу з будь-яким початком. Для будь-якої однієї заявки можна використати **/issues/*.',
    'fulfill створює відповідь. Для статусу 200 навчальна сторінка читає поле title. Для 4xx або 5xx вона показує «Помилка » та код.',
    'abort імітує збій з’єднання без HTTP-відповіді. continue пропускає запит до сервера. unroute видаляє правило. Кожний запуск починається без маршрутів.',
    'page.route впливає на трафік сторінки. Окремий request.get бачить справжній сервер, тому ним можна перевірити відсутність побічних змін.',
  ],
  'Мок перевіряє реакцію клієнта. Для впевненості в інтеграції додай окремий сценарій із реальним сервером.',
)
for (const [i, [title, goal, mode, msg, code]] of [
  ['Успішний мок', 'Поверни 200 з title «Макет».', 'fulfill', 'Закрито: Макет', 200],
  ['Заборонено', 'Імітуй HTTP 403.', 'fulfill', 'Помилка 403', 403],
  [
    'Несправний сервіс',
    'Імітуй HTTP 503. Додатково перевір GET /issues/1 та done = false.',
    'fulfill',
    'Помилка 503',
    503,
  ],
  ['Обрив мережі', 'Перерви запит без відповіді.', 'abort', 'Немає зв’язку'],
  [
    'Пропуск запиту',
    'Передай запит серверу через continue. Перевір GET /issues/1 та done = true.',
    'continue',
    'Закрито: Демо',
  ],
  ['Зняття мока', 'Підготуй мок 503 і зніми його через unroute до кліку.', 'fulfill', 'Закрито: Демо', 503],
].entries()) {
  const mock =
    'await page.route("**/issues/1", route => route.' +
    mode +
    '(' +
    (code ? '{ status: ' + code + ', json: { title: "Макет" } }' : '') +
    '));'
  /** @type {VerificationStep[]} */
  const verify = [
    event('route', mode),
    ...(i === 5 ? [event('unroute')] : []),
    action('click', 'done1'),
    closed('Демо'),
  ]
  verify.at(-1).arg = msg
  verify.at(-1).explain = 'Статус · ' + msg
  let extra = ''
  if (i === 2 || i === 4) {
    extra =
      '\nconst r = await request.get("/issues/1");\nexpect((await r.json()).done).toBe(' +
      String(i === 4) +
      ');'
    verify.push(read(1), check(i === 4))
  }
  project(
    title,
    goal + ' Натисни «Закрити» та перевір текст статусу «' + msg + '».',
    'У mocks.ts опиши правило. У тесті спершу виклич setup(page), потім натисни кнопку й дочекайся потрібного тексту.',
    {
      'mocks.ts': imports + 'export async function setup(page: Page) {\n  ' + gap(mock) + '\n}',
      'test.spec.ts': spec(
        'import { setup } from "./mocks";',
        title,
        gap(
          'await setup(page);\n' +
            (i === 5 ? 'await page.unroute("**/issues/1");\n' : '') +
            click +
            '\n' +
            status +
            JSON.stringify(msg) +
            ');' +
            extra,
        ),
      ),
    },
    verify,
  )
}
chapter(
  'desk',
  'Очікування подій',
  'Лови запити та відповіді до кліку й відрізняй мережу від UI.',
  'loop',
  'Клік може дати відповідь дуже швидко. Якщо встановити слухача після кліку, подія вже могла минути. Створи обіцянку до дії, а результат отримай після. Саме так працюють waitForRequest та waitForResponse.',
  'const pending = page.waitForResponse("**/issues/1");\nawait page.getByRole("button").click();\nconst res = await pending;\nexpect(res.status()).toBe(200);',
  [
    'На першому рядку немає await. Очікування починається, виконання продовжується. Якби ми одразу чекали на результат, до кліку програма не дійшла б.',
    'waitForRequest фіксує вихідний запит. У нього є method() та url(). waitForResponse повертає відповідь, з якої читають status() і await json().',
    'HTTP 200 ще не доводить, що інтерфейс оновився. Додай окреме очікування для ролі status. Для кількох незалежних слухачів підготуй обидва до однієї дії.',
    'У браузерній вкладці тренажера доступні маски **/issues/1 і **/issues/*. Для складних предикатів та Promise.all дивись розділ про мережу в довіднику.',
  ],
  'Коли потрібна подія від конкретної дії, встановлюй очікування перед її запуском. Не замінюй цей порядок довільною затримкою.',
)
for (const [i, [title, goal]] of [
  ['Метод запиту', 'Підготуй waitForRequest. Після кліку перевір, що метод дорівнює "PATCH".'],
  ['Статус відповіді', 'Підготуй waitForResponse. Після кліку перевір статус 200.'],
  ['Тіло відповіді', 'Дочекайся відповіді та перевір поле done з JSON. Очікується true.'],
  ['Від мережі до екрана', 'Перевір 200 і статус «Закрито: Демо» на сторінці.'],
  [
    'Мережевий збій сервісу',
    'Підміни відповідь через fulfill на 503, дочекайся її, перевір код 503 і текст «Помилка 503».',
  ],
  [
    'Два слухачі',
    'Підготуй обидва очікування. Перевір метод PATCH, потім код 200, поле done = true та повідомлення «Закрито: Демо».',
  ],
].entries()) {
  const req = i === 0 || i === 5,
    res = i !== 0,
    code = i === 4 ? 503 : 200
  const lines = [],
    verify = []
  if (i === 4) {
    lines.push('await page.route("**/issues/1", r => r.fulfill({ status: 503, json: {} }));')
    verify.push(event('route', 'fulfill'))
  }
  if (req) {
    lines.push('const sent = page.waitForRequest("**/issues/1");')
    verify.push(event('waitForRequest'))
  }
  if (res) {
    lines.push('const received = page.waitForResponse("**/issues/1");')
    verify.push(event('waitForResponse'))
  }
  lines.push('await new Desk(page).close(1);')
  verify.push(action('click', 'done1'))
  if (req) {
    lines.push('expect((await sent).method()).toBe("PATCH");')
    verify.push(event('event'), check('PATCH'))
  }
  if (res) {
    lines.push('const response = await received;')
    verify.push(event('event'))
    if (i !== 2) {
      lines.push('expect(response.status()).toBe(' + code + ');')
      verify.push(check(code))
    }
    if (i === 2 || i === 5) {
      lines.push('expect((await response.json()).done).toBe(true);')
      verify.push(check(true))
    }
  }
  if (i >= 3) {
    const msg = i === 4 ? 'Помилка 503' : 'Закрито: Демо'
    lines.push(status + JSON.stringify(msg) + ');')
    verify.push(action('toHaveText', 'status', msg))
  }
  project(
    title,
    goal + ' Закрий заявку 1 через об’єкт Desk.',
    'У Desk.ts допиши пошук рядка за test id issue- та номером. У test.spec.ts створи слухачів, виклич await new Desk(page).close(1), потім отримай результат кожного слухача.',
    {
      'test.spec.ts': spec('import { Desk } from "./Desk";', title, gap(lines.join('\n'))),
      'Desk.ts': pom.replace(
        'return this.page.getByTestId("issue-" + id);',
        gap('return this.page.getByTestId("issue-" + id);'),
      ),
    },
    verify,
  )
}
chapter(
  'desk',
  'Фінальний проєкт CRUD',
  'Об’єднай HTTP-клієнт, Page Object, перевірку стану та очищення.',
  'check',
  'CRUD — створення, читання, зміна та видалення. Мета цього проєкту — перевірити життєвий цикл однієї заявки через два інтерфейси. ' +
    contract,
  'const created = await request.post("/issues", { data: { title: "Нова" } });\nexpect(created.status()).toBe(201);\nconst { id } = await created.json();\nconst saved = await request.get("/issues/" + id);\nexpect((await saved.json()).done).toBe(false);',
  [
    'У api.ts опиши клієнт для звернення за id. Desk.ts відповідає за рядок і кнопку у браузері. test.spec.ts задає порядок дій і критерії. У кожному файлі заміни всі TODO.',
    'У beforeEach створи запис і збережи повернений id. Потім прочитай його через API і перевір початковий стан.',
    'Онови браузер, знайди запис за id. Закрий його через кнопку та дочекайся напису «Закрито: Реліз». Перечитай запис на сервері, щоб виявити ситуацію, коли змінився тільки екран.',
    'У afterEach видали саме створений запис і перевір список. Масив початкових записів містить лише Демо. Зістав масив ідентифікаторів через toEqual.',
  ],
  'Значення 2 є випадковою властивістю маленького набору даних. Завжди бери ідентифікатор з відповіді POST.',
)
const crudApi =
  clientImport +
  `export class Issues {
  constructor(readonly request: APIRequestContext) {}
  async read(id: number) {
    «const r = await this.request.get("/issues/" + id);
    return r.json();»
  }
}`
const crudHooks = `let id: number;
test.beforeEach(async ({request}) => {
  «const r = await request.post("/issues", { data: { title: "Реліз" } });
  expect(r.status()).toBe(201);
  id = (await r.json()).id;»
});
test.afterEach(async ({request, page}) => {
  if (!id) return;
  «const r = await request.delete("/issues/" + id);
  expect(r.status()).toBe(204);
  const list = await (await request.get("/issues")).json();
  expect(list.map((x: {id:number}) => x.id)).toEqual([1]);
  await page.reload();»
});\n\n`
project(
  'Життєвий цикл заявки',
  'Створи «Реліз» у beforeEach і перевір 201. У тесті прочитай через Issues.read, перевір done = false, онови UI і перевір видимість рядка. Закрий заявку через Desk, звір статус «Закрито: Реліз» та повторним GET перевір done = true. В afterEach видали запис, перевір 204, список id [1] і онови UI.',
  'Зміни всі три вкладки. read повертає JSON. Для порівняння масивів використовуй toEqual. Окремо запусти тест із неправильною постумовою і переконайся в журналі, що очищення все одно відбулося.',
  {
    'test.spec.ts': spec(
      'import { Issues } from "./api";\nimport { Desk } from "./Desk";',
      'CRUD',
      gap(`const api = new Issues(request);
const desk = new Desk(page);
expect((await api.read(id)).done).toBe(false);
await page.reload();
await expect(desk.row(id)).toBeVisible();
await desk.close(id);
await expect(page.getByRole("status")).toHaveText("Закрито: Реліз");
expect((await api.read(id)).done).toBe(true);`),
      crudHooks,
    ),
    'api.ts': crudApi,
    'Desk.ts': pom.replace(
      'await this.row(id).getByRole("button").click();',
      gap('await this.row(id).getByRole("button").click();'),
    ),
  },
  [
    create('Реліз', 'beforeEach'),
    { ...check(201), phase: 'beforeEach' },
    read(2),
    check(false),
    reload,
    action('toBeVisible', 'row2'),
    action('click', 'done2'),
    closed('Реліз'),
    read(2),
    check(true),
    remove(2, 'afterEach'),
    { ...check(204), phase: 'afterEach' },
    api('get', '/issues', 200, 'afterEach'),
    { method: 'toEqual', phase: 'afterEach', expected: [1], explain: 'Список id після видалення · [1]' },
    reload,
    { clean: true, explain: 'Після тесту відновлено вихідний стан' },
  ],
)
chapter(
  'desk',
  'Навігація та групи тестів',
  'Пиши зрозумілі назви, групуй сценарії й перевіряй адресу.',
  'browser',
  'У повному проєкті baseURL задає адресу стенда. Відносний шлях /board відкриває дошку Desk. У тренажері доступні /, /board та /tickets. У кожному сценарії зручно виділяти три частини AAA.',
  'test.describe("Desk", () => {\n  test("показує дошку після переходу", async ({ page }) => {\n    await page.goto("/board");\n    await expect(page).toHaveTitle("Desk");\n  });\n});',
  [
    'Arrange — підготуй початкові дані. Act — виконай дію, поведінку якої досліджуєш. Assert — перевір результат, який матиме значення для користувача.',
    'test.describe створює групу споріднених сценаріїв. Назва тесту має пояснити умову й очікувану поведінку. Цей текст видно у звіті, коли тест упав.',
    'page.goto відкриває шлях. toHaveURL перевіряє кінцеву адресу після переходів. toHaveTitle читає title документа у вкладці, який може відрізнятися від заголовка h1.',
    'У параметризованих перевірках цикл реєструє окремий test для кожного набору даних. У тренажері тести в межах однієї вправи ділять сторінку. Стандартний Playwright Test створює окремий контекст на кожен тест.',
  ],
  'waitForLoadState("load") очікує подію документа. Дані застосунку можуть ще завантажуватись. Перевір потрібний елемент або результат запиту.',
)
const nav = (method, arg) => ({ method, arg, explain: method + ' · ' + arg })
const stepTo = (path) => nav('goto', path)
const pageTitle = (s) => nav('toHaveTitle', s)
function single(title, goal, why, body, verify) {
  project(title, goal, why, { 'test.spec.ts': spec('', title, gap(body)) }, verify)
}
single(
  'Адреса дошки',
  'Перейди на /board і перевір цю адресу через toHaveURL.',
  'Передай page у expect без локатора, бо URL стосується всієї сторінки.',
  'await page.goto("/board");\nawait expect(page).toHaveURL("/board");',
  [stepTo('/board'), nav('toHaveURL', '/board')],
)
single(
  'Готовність документа',
  'Відкрий /tickets, дочекайся domcontentloaded та перевір назву вкладки «Заявки».',
  'Використай waitForLoadState після переходу. У toHaveTitle передай текст вкладки.',
  'await page.goto("/tickets");\nawait page.waitForLoadState("domcontentloaded");\nawait expect(page).toHaveTitle("Заявки");',
  [stepTo('/tickets'), nav('waitForLoadState', 'domcontentloaded'), pageTitle('Заявки')],
)
single(
  'Два переходи',
  'Відкрий /board, потім /tickets. Дочекайся кінцевої адреси через waitForURL й перевір заголовок вкладки «Заявки».',
  'У цьому сценарії адреса вже встановлена, тому waitForURL завершується одразу після перевірки збігу.',
  'await page.goto("/board");\nawait page.goto("/tickets");\nawait page.waitForURL("/tickets");\nawait expect(page).toHaveTitle("Заявки");',
  [stepTo('/board'), stepTo('/tickets'), nav('waitForURL', '/tickets'), pageTitle('Заявки')],
)
project(
  'Параметризація',
  'У групі Desk створи цикл for…of, що оголошує окремий test з описовою назвою для кожного прикладу. Виклич goto та перевір title.',
  'Використай деструктуризацію { path, title }. Назва кожного тесту має включати шлях, інакше вийдуть дублікати.',
  {
    'test.spec.ts':
      base +
      `const cases = [
  { path: "/board", title: "Desk" },
  { path: "/tickets", title: "Заявки" }
];

test.describe("Desk", () => {
  «for (const { path, title } of cases) {
    test("показує правильний заголовок для " + path, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(title);
    });
  }»
});`,
  },
  [stepTo('/board'), pageTitle('Desk'), stepTo('/tickets'), pageTitle('Заявки')],
)
chapter(
  'desk',
  'Перевірки даних',
  'Зіставляй об’єкти й масиви та збирай помилки через expect.soft.',
  'check',
  'Для сирих значень важливо обрати правильний рівень порівняння. Метод toBe перевіряє просте значення або тотожність об’єкта. Для двох об’єктів однакової форми потрібна структурна перевірка.',
  'const data = await (await request.get("/issues")).json();\nexpect(data).toHaveLength(1);\nexpect(data[0]).toMatchObject({ done: false });',
  [
    'toEqual перевіряє структуру даних, включно з порядком масиву. toMatchObject дає змогу вказати тільки суттєві поля.',
    'toContain для масиву примітивів перевіряє наявність конкретного значення. Для звичайного масиву довжину перевіряй через toHaveLength, а для локатора списку — toHaveCount.',
    'М’яка перевірка expect.soft фіксує помилку й дозволяє виконати наступні перевірки. Підсумок невдалий, якщо є хоча б одна помилка.',
  ],
  'Спочатку жорстко перевір, що отримано правильну структуру даних. Потім можна незалежно перевіряти поля м’якими перевірками.',
)
const array = 'const list = await (await request.get("/issues")).json();\n'
const listApi = api('get', '/issues', 200)
const match = (method, want, soft = false) => ({
  method,
  want,
  soft,
  explain: (soft ? 'soft · ' : '') + method + ' · ' + JSON.stringify(want),
})
single(
  'Розмір відповіді',
  'Прочитай /issues та перевір довжину 1 через toHaveLength.',
  'Дочекайся GET, потім await json(). Синхронне порівняння вже отриманих даних не потребує await.',
  array + 'expect(list).toHaveLength(1);',
  [listApi, match('toHaveLength', 1)],
)
single(
  'Частковий збіг',
  'Прочитай /issues/1. Через toMatchObject перевір тільки поля title «Демо» і done = false.',
  'Об’єкт має ще поле id. Часткове порівняння дозволяє не включати його в очікування.',
  'const issue = await (await request.get("/issues/1")).json();\nexpect(issue).toMatchObject({ title: "Демо", done: false });',
  [read(1), match('toMatchObject', { title: 'Демо', done: false })],
)
single(
  'Елемент масиву',
  'Прочитай список, утвори масив назв та перевір через toContain наявність «Демо».',
  'У map вкажи тип параметра {title: string}, бо JSON не має відомого типу.',
  array + 'const names = list.map((x: {title:string}) => x.title);\nexpect(names).toContain("Демо");',
  [listApi, match('toContain', 'Демо')],
)
single(
  'М’які перевірки',
  'Прочитай заявку 1. Перевір окремо title «Демо» і done = false через expect.soft і toBe.',
  'Заміни перше очікуване значення неправильним і запусти код. У журналі буде видно, що друга перевірка все одно відбулася.',
  'const issue = await (await request.get("/issues/1")).json();\nexpect.soft(issue.title).toBe("Демо");\nexpect.soft(issue.done).toBe(false);',
  [read(1), match('toBe', 'Демо', true), match('toBe', false, true)],
)
chapter(
  'desk',
  'Фікстури та перехоплення',
  'Ін’єктуй залежності, виконуй teardown і змінюй реальну відповідь.',
  'layers',
  'Фікстура постачає тесту готову залежність і керує її життєвим циклом. Функція use передає значення тесту. Код після await use працює, коли тест віддав ресурс. У тренажері відтворено тестові фікстури через extend у порядку оголошення. Повний механізм Playwright також підтримує ліниві залежності й область worker.',
  'import { test as base } from "@playwright/test";\nexport const test = base.extend<{ desk: Desk }>({\n  desk: async ({ page }, use) => {\n    await use(new Desk(page));\n  }\n});',
  [
    'Перейменуй вбудований test на base. extend повертає новий test з описаними властивостями. Імпортуй його з власного файла фікстур.',
    'До use створи ресурс. Для надійного очищення огорни await use(value) у try та видали ресурс у finally. Завдяки цьому при падінні перевірки дані теж прибираються.',
    'Для часткової підміни мережевої відповіді route.fetch() виконує справжній запит. Прочитай відповідь через json(), зміни окреме поле та поверни клієнту через route.fulfill({ response, json }).',
  ],
  'Після route.fetch сервер уже обробив запит. Якщо потрібна повна ізоляція від бекенду, повертай синтетичний результат без fetch.',
)
const fixture = 'import { test as base } from "@playwright/test";\n'
const useTest = 'import { expect } from "@playwright/test";\nimport { test } from "./fixtures";\n'
project(
  'Фікстура сторінки',
  'У fixtures.ts передай через use новий Desk(page). У тесті прийми desk замість page та перевір видимість першої заявки через row(1).',
  'Фікстура створює об’єкт один раз для цього тесту. Підключи test через ./fixtures. У Desk.ts перевір сигнатуру row.',
  {
    'fixtures.ts':
      fixture +
      'import { Desk } from "./Desk";\nexport const test = base.extend<{ desk: Desk }>({\n  desk: async ({ page }, use) => {\n    «await use(new Desk(page));»\n  }\n});',
    'Desk.ts': pom,
    'test.spec.ts':
      useTest +
      'test("показує початкову заявку", async ({ desk }) => {\n  «await expect(desk.row(1)).toBeVisible();»\n});',
  },
  [action('toBeVisible', 'row1')],
)
project(
  'Фікстура з очищенням',
  'Створи «Реліз» за допомогою seed у фікстурі. Передай issueId тесту й у finally виклич clean. У тесті онови UI та перевір видимість рядка за id через Desk.',
  'Відкрий усі чотири файли. Ідентифікатор приходить у тест як властивість контексту. Усередині finally доступне те саме значення, що й до use.',
  {
    'fixtures.ts':
      fixture +
      `import { seed, clean } from "./api";
export const test = base.extend<{ issueId: number }>({
  issueId: async ({ request }, use) => {
    «const id = await seed(request, "Реліз");
    try { await use(id); }
    finally { await clean(request, id); }»
  }
});`,
    'test.spec.ts':
      useTest +
      'import { Desk } from "./Desk";\ntest("показує створену заявку", async ({ page, issueId }) => {\n  «await page.reload();\n  await expect(new Desk(page).row(issueId)).toBeVisible();»\n});',
    'api.ts': helpers,
    'Desk.ts': pom,
  },
  [
    create('Реліз', 'fixture'),
    reload,
    action('toBeVisible', 'row2'),
    remove(2, 'teardown'),
    { clean: true, explain: 'Тестовий запис прибрано' },
  ],
)
single(
  'Модифікація через route.fetch',
  'Перехопи **/issues/1. Отримай справжню відповідь, заміни лише title на «Копія», поверни через fulfill. Закрий першу заявку, перевір «Закрито: Копія» в UI, а потім через GET перевір, що title на сервері «Демо».',
  'Виклич await route.fetch() у route. Передай отриману response і змінений json у fulfill. Окремий request читає справжні дані.',
  `await page.route("**/issues/1", async route => {
  const response = await route.fetch();
  const json = await response.json();
  json.title = "Копія";
  await route.fulfill({ response, json });
});
await page.getByRole("button").click();
await expect(page.getByRole("status")).toHaveText("Закрито: Копія");
const data = await (await request.get("/issues/1")).json();
expect(data.title).toBe("Демо");`,
  [event('route', 'fetch'), action('click', 'done1'), closed('Копія'), read(1), check('Демо')],
)
chapter(
  'shop',
  'Комбінації локаторів',
  'Уточнюй пошук через has, hasNot, and та or.',
  'target',
  'Починай з ролі й доступної назви. Для полів зручні підпис або placeholder. Далі спробуй видимий текст чи стабільний test id. До CSS та XPath переходь, коли кращого контракту немає. У тренажері дозволені прості CSS-селектори.',
  'const rows = page.getByRole("listitem");\nconst item = rows.filter({ has: page.getByText("Какао") });\nawait item.getByRole("button").click();',
  [
    'has перевіряє наявність вкладеного елемента. Внутрішній локатор обчислюється відносно кожного рядка окремо. hasNot виключає рядки, що містять збіг.',
    'and вимагає, щоб один і той самий елемент задовольнив обидва локатори. or збирає обидві групи збігів. Для кліку обидва варіанти разом можуть порушити строгість локатора.',
    'filter з hasText працює з текстом нащадків. Атрибут title кнопки текстом картки не є. Для нього використовуй getByTitle.',
  ],
  'Відрізняй перетин і вкладеність. Кнопка всередині рядка — це has. Кнопка з одночасними роллю та title — це and.',
)
const group = 'const rows = page.getByRole("listitem");\n'
const byButton = 'const buttons = page.getByRole("button");\n'
function locateTask(title, goal, why, body, method, id, arg, selector) {
  single(title, goal, why, body, [{ ...action(method, id, arg), selector }])
}
locateTask(
  'Пошук за нащадком',
  'Відфільтруй рядок через has з getByText("Какао") та натисни його кнопку.',
  'Застосуй filter до listitem. getByRole("button") викликай вже на відібраній групі.',
  group +
    'const row = rows.filter({ has: page.getByText("Какао") });\nawait row.getByRole("button").click();',
  'click',
  'buy2',
  undefined,
  'filter',
)
locateTask(
  'Рядок без Лате',
  'Виключи через hasNot рядок із текстом «Лате» та перевір, що лишилося два рядки.',
  'hasNot приймає локатор, який не повинен знаходитися всередині рядка.',
  group +
    'const others = rows.filter({ hasNot: page.getByText("Лате") });\nawait expect(others).toHaveCount(2);',
  'toHaveCount',
  'row1',
  2,
  'filter',
)
locateTask(
  'Перетин умов',
  'Серед кнопок знайди через and ту, що має title «Додати Еспресо», та натисни.',
  'Перетни групу за роллю з локатором getByTitle.',
  byButton + 'await buttons.and(page.getByTitle("Додати Еспресо")).click();',
  'click',
  'buy1',
  undefined,
  'and',
)
locateTask(
  'Об’єднання груп',
  'Об’єднай через or написи «Лате» й «Какао» та перевір, що їх два.',
  'or може повернути кілька збігів. Передай всю групу в toHaveCount.',
  'const latte = page.getByText("Лате");\nconst cocoa = page.getByText("Какао");\nawait expect(latte.or(cocoa)).toHaveCount(2);',
  'toHaveCount',
  'item0',
  2,
  'or',
)
locateTask(
  'Контрол за ознакою',
  'Через filter з has знайди рядок, де є кнопка з test id buy-1. Перевір через toContainText, що рядок містить «Еспресо».',
  'Використай вкладений getByTestId. Повний текст рядка включає ціну і кнопку.',
  group +
    'const row = rows.filter({ has: page.getByTestId("buy-1") });\nawait expect(row).toContainText("Еспресо");',
  'toContainText',
  'row1',
  'Еспресо',
  'filter',
)
locateTask(
  'Заперечення тексту',
  'Відкинь рядки з текстом «Какао» через hasNotText. Перевір кількість 2.',
  'На відміну від hasNot, умова hasNotText приймає рядок.',
  group + 'await expect(rows.filter({ hasNotText: "Какао" })).toHaveCount(2);',
  'toHaveCount',
  'row0',
  2,
  'filter',
)
chapter(
  undefined,
  'Налаштування Playwright',
  'Відредагуй playwright.config.ts і перевір значення його експорту.',
  'layers',
  'Playwright Test читає конфігурацію перед пошуком тестів. У цій лабораторії ти редагуєш справжній TypeScript-файл. Тренажер виконує його в ізоляції й перевіряє об’єкт export default. Для запуску браузерів з власними параметрами перенеси зміни у збережений проєкт.',
  'import { defineConfig } from "@playwright/test";\nexport default defineConfig({\n  testDir: "./tests",\n  timeout: 30_000,\n  expect: { timeout: 5_000 },\n  use: { baseURL: "http://localhost:4186" }\n});',
  [
    'testDir задає каталог пошуку тестів відносно файлу конфігурації. testDir, retries та timeout належать до кореня. Кома відокремлює сусідні поля.',
    'use містить параметри фікстур. З baseURL можна переходити через page.goto("/profile"). Початковий слеш відраховує шлях від кореня домену.',
    'timeout обмежує виконання тесту, expect.timeout задає час повторного очікування умови. Обидва значення задаються в мілісекундах.',
  ],
  'Цей тренажер перевіряє явні значення полів. Він не запускає команди з файлу та не підставляє стандартні значення повного runner.',
)
function configure(title, goal, why, properties) {
  const filename = 'playwright.config.ts'
  const make = (body) =>
    'import { defineConfig } from "@playwright/test";\n\nexport default defineConfig({\n  ' + body + '\n});\n'
  const solution = make(
    Object.entries(properties)
      .map(([key, v]) => key + ': ' + JSON.stringify(v, null, 2).replaceAll('\n', '\n  '))
      .join(',\n  '),
  )
  lesson.tasks.push({
    title,
    goal,
    why,
    files: { [filename]: make('/* TODO */') },
    answers: { [filename]: solution },
    solution,
    starter: '',
    tests: Object.entries(properties).map(([key, v]) => ['config.' + key, v]),
  })
}
configure(
  'Папка тестів',
  'Встанови testDir у "./specs".',
  'Цей шлях змінив би ділянку пошуку тестів. У прикладі, який експортується, залиш "./tests".',
  { testDir: './specs' },
)
configure(
  'Адреса стенда',
  'У use задай baseURL зі значенням http://127.0.0.1:4186.',
  'Передай вкладений об’єкт у поле use. Для локального сервера важливі і порт, і протокол.',
  { use: { baseURL: 'http://127.0.0.1:4186' } },
)
configure(
  'Бюджет часу',
  'Дай тесту 40 секунд, а перевірці expect — 7 секунд.',
  'Помнож секунди на тисячу. Перший timeout стоїть у корені, другий — усередині expect.',
  { timeout: 40000, expect: { timeout: 7000 } },
)
configure(
  'Повтор і воркери',
  'Вкажи два додаткові запуски через retries і один worker через workers.',
  'З retries 2 невдалий тест може виконатись тричі. Один виконавець спрощує розбір залежностей між тестами.',
  { retries: 2, workers: 1 },
)
chapter(
  undefined,
  'Проєкти та діагностика',
  'Поєднай браузери, trace, звіт і знімки після збою.',
  'browser',
  'Один файл тесту може працювати в кількох проєктах. Кожен проєкт отримує назву та власні параметри use. У звіті назва дозволяє відрізнити збій тільки у Firefox від загальної помилки.',
  'export default defineConfig({\n  reporter: "html", retries: 1,\n  use: { trace: "on-first-retry" },\n  projects: [\n    { name: "desktop", use: { browserName: "chromium" } }\n  ]\n});',
  [
    'projects — масив об’єктів. Поле name використовується у --project. browserName вибирає рушій, яким керуватиме Playwright.',
    'Запис trace на першому повторі потребує retries більше нуля. Режим retain-on-failure зберігає матеріали після невдалих запусків.',
    'Репортер html формує звіт. У збереженому проєкті відкрий його через npx playwright show-report. Знімок під час помилки фіксує стан, а toHaveScreenshot порівнює з еталоном.',
  ],
  'Якщо збій зникає на повторі, trace першого повтору може містити лише успіх. Для діагностики відтвори збій із --trace on.',
)
configure(
  'Звіт та скриншот',
  'Задай reporter "html" і в use зберігай screenshot тільки при падінні.',
  'Значення "only-on-failure" належить полю screenshot, а reporter є сусіднім до use.',
  { reporter: 'html', use: { screenshot: 'only-on-failure' } },
)
configure(
  'Траса повтору',
  'Увімкни один повтор і trace лише на першому повторі.',
  'У корені задай retries. В use вибери on-first-retry.',
  { retries: 1, use: { trace: 'on-first-retry' } },
)
configure(
  'Два рушії',
  'Створи projects з іменами chrome-ci та fox-ci в цьому порядку. У use кожного задай browserName відповідно chromium і firefox.',
  'Після першого об’єкта в масиві постав кому. Профіль chrome-ci використовує рушій Chromium.',
  {
    projects: [
      { name: 'chrome-ci', use: { browserName: 'chromium' } },
      { name: 'fox-ci', use: { browserName: 'firefox' } },
    ],
  },
)
configure(
  'Докази падіння',
  'Збережи trace та video у режимі retain-on-failure. Для screenshot вибери only-on-failure. Виводь звіт html.',
  'Усі три види запису розташовані всередині одного use. Звіт налаштуй у корені.',
  {
    reporter: 'html',
    use: { trace: 'retain-on-failure', video: 'retain-on-failure', screenshot: 'only-on-failure' },
  },
)
