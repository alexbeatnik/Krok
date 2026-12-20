export const advancedLessons = []
let lesson
function unit(title, caption, art, example, intro, steps, pitfall) {
  lesson = { title, caption, art, intro, example, steps, pitfall, tasks: [] }
  advancedLessons.push(lesson)
}
function drill(title, goal, why, code, ...pairs) {
  const tests = []
  for (let i = 0; i < pairs.length; i += 2)
    tests.push(['solve(' + JSON.stringify(pairs[i]) + ')', pairs[i + 1]])
  const strip = (v, answer) => v.replace(/«([\s\S]*?)»/g, (_, x) => (answer ? x : '/* TODO */'))
  const multi = typeof code !== 'string'
  const build = (answer) =>
    multi
      ? Object.fromEntries(Object.entries(code).map(([f, v]) => [f, strip(v, answer)]))
      : strip(code, answer)
  const t = { title, goal, why, tests }
  if (multi) {
    t.files = build(false)
    t.answers = build(true)
    t.starter = ''
    t.solution = Object.values(t.answers).join('\n\n')
  } else {
    t.starter = build(false)
    t.solution = build(true)
  }
  lesson.tasks.push(t)
}
function solve(sig, body) {
  return 'function solve(' + sig + ') {\n  «' + body + '»\n}'
}
unit(
  'Іменовані типи й enum',
  'Опиши контракти даних через interface, type та enum.',
  'box',
  'interface User { id: number; name: string }\ntype Role = "admin" | "reader";\ninterface Member extends User { role: Role }\nconst user: Member = { id: 7, name: "Оля", role: "reader" };',
  'Іменований тип допомагає кільком функціям домовитися про формат даних. У цьому блоці заміни кожен коментар TODO власним кодом. Функція solve є точкою входу для перевірки.',
  [
    'interface описує форму об’єкта. Усередині фігурних дужок перелічуй поля з типами. extends додає до нової форми всі поля попередньої.',
    'Після type потрібен знак =. Праворуч може стояти об’єкт, об’єднання, кортеж чи інший тип.',
    'enum створює іменоване перерахування. У рядковому enum задавай значення явно, наприклад enum Mode { Test = "test" }. Під час виконання Mode.Test дає текст "test".',
  ],
  'Інтерфейс зникає після компіляції. Сам по собі він не перевірить JSON з мережі.',
)
drill(
  'Інтерфейс User',
  'Оголоси User з числовим id і текстовим name. Поверни ім’я.',
  'Спочатку оголоси форму за межами функції. Далі в її тілі доступне типізоване поле u.name.',
  '«interface User { id: number; name: string }»\nfunction solve(u: User) {\n  «return u.name;»\n}',
  { id: 1, name: 'Іра' },
  'Іра',
  { id: 2, name: 'Лев' },
  'Лев',
)
drill(
  'Роль через type',
  'Опиши Role як "admin" або "reader". Поверни true лише для адміністратора.',
  'У type об’єднай два рядкові літерали оператором |.',
  '«type Role = "admin" | "reader";»\nfunction solve(r: Role) { «return r === "admin";» }',
  'admin',
  true,
  'reader',
  false,
)
drill(
  'Розширення контракту',
  'Створи Account на основі Base з полем active типу boolean. Поверни id активного акаунта або 0.',
  'Успадкуй id через extends та оголоси лише нове поле.',
  'interface Base { id: number }\n«interface Account extends Base { active: boolean }»\nfunction solve(a: Account) { «return a.active ? a.id : 0;» }',
  { id: 8, active: true },
  8,
  { id: 5, active: false },
  0,
)
drill(
  'Статуси enum',
  'Створи enum Status з New = "new" і Done = "done". За true поверни Done, за false поверни New.',
  'Значення enum читаються через крапку. Рядкова форма зручна для протоколу API.',
  '«enum Status { New = "new", Done = "done" }»\nfunction solve(ok: boolean): Status {\n  «return ok ? Status.Done : Status.New;»\n}',
  true,
  'done',
  false,
  'new',
)
unit(
  'Класи та конструктор',
  'Створи об’єкт зі станом, методами та обмеженнями доступу.',
  'function',
  'class Counter {\n  private n = 0;\n  constructor(public readonly label: string) {}\n  add() { this.n++; }\n  value() { return this.n; }\n}\nconst counter = new Counter("Спроби");\ncounter.add();',
  'Клас задає спосіб створення об’єктів. Кожен екземпляр має окремий стан. У Page Object ми передаватимемо сторінку через конструктор і зберігатимемо її як this.page.',
  [
    'new виділяє екземпляр і викликає constructor з переданими аргументами. this в методі посилається на поточний об’єкт.',
    'public доступне зовні. private обмежує доступ у TypeScript самим класом. readonly забороняє перепризначення після ініціалізації.',
    'Скорочення constructor(readonly label: string) {} оголошує поле й одразу зберігає параметр. Метод add збільшує поле лише у цього екземпляра.',
    'class Child extends Parent успадковує властивості та методи. Якщо у дочірнього класу є власний конструктор, спершу виклич super з аргументами базового класу.',
  ],
  'Якщо передати метод окремо, він може втратити this. Викликай його через екземпляр або передай стрілку, що робить цей виклик.',
)
drill(
  'Перший екземпляр',
  'Додай конструктор з readonly name і поверни ім’я нового User.',
  'Запиши параметр як властивість у конструкторі. Створи об’єкт через new.',
  'class User {\n  «constructor(readonly name: string) {}»\n}\nfunction solve(name: string) { «return new User(name).name;» }',
  'Лев',
  'Лев',
  'Мія',
  'Мія',
)
drill(
  'Метод сторінки',
  'Напиши url(), що додає /login до base.',
  'Через this.base дістань значення, яке екземпляр зберіг під час створення.',
  'class Site {\n  constructor(public readonly base: string) {}\n  «url() { return this.base + "/login"; }»\n}\nfunction solve(base: string) { return new Site(base).url(); }',
  'https://site.test',
  'https://site.test/login',
  '/qa',
  '/qa/login',
)
drill(
  'Приватний лічильник',
  'Оголоси приватне числове поле n зі стартом 0. Напиши add(), який додає 1, та value(), який повертає n.',
  'Виклик c.add() змінює поле того самого c. Поле має бути доступним усередині обох методів.',
  'class Counter {\n  «private n = 0;\n  add() { this.n++; }\n  value() { return this.n; }»\n}\nfunction solve(k: number) {\n  const c = new Counter();\n  for(let i=0;i<k;i++) c.add();\n  return c.value();\n}',
  0,
  0,
  3,
  3,
  9,
  9,
)
drill(
  'Успадкування',
  'Успадкуй Base і додай метод path(), який повертає /issues/ та id.',
  'Якщо власного конструктора немає, виклик new Issue(4) передасть 4 конструктору Base.',
  'class Base { constructor(readonly id: number) {} }\n«class Issue extends Base {\n  path() { return "/issues/" + this.id; }\n}»\nfunction solve(id: number) { return new Issue(id).path(); }',
  1,
  '/issues/1',
  12,
  '/issues/12',
)
unit(
  'Деструктуризація',
  'Розпаковуй відповіді API, значення за замовчуванням і залишок.',
  'layers',
  'const user = { id: 2, name: "Ян" };\nconst { id: key, ...rest } = user;\nconst [first, ...tail] = [1, 2, 3];',
  'Деструктуризація оголошує локальні змінні за зразком структури. Саме тому у тесті Playwright запис async ({ page }) дістає поле page з об’єкта фікстур.',
  [
    'Фігурні дужки читають поля за іменами. Запис id: key дає полю id локальну назву key. Решта полів потрапить у rest.',
    'Квадратні дужки читають за позиціями. first отримає 1, tail отримає [2, 3]. Елемент із трьома крапками завжди останній.',
    'Значення за замовчуванням після = використовується, коли поле відсутнє або дорівнює undefined. Для null воно не застосовується.',
  ],
  'Двокрапка всередині зразка перейменовує поле. Тип параметра пиши після закритої дужки зразка.',
)
drill(
  'Перейменування',
  'Дістань поле id під локальним іменем issueId.',
  'Ліворуч від двокрапки напиши назву поля, праворуч — ім’я змінної.',
  'function solve(obj: {id: number}) {\n  «const { id: issueId } = obj;»\n  return issueId;\n}',
  { id: 3 },
  3,
  { id: 0 },
  0,
)
drill(
  'Роль за замовчуванням',
  'Дістань role, підстав "reader", якщо поля немає.',
  'Вкажи запасний рядок у зразку деструктуризації.',
  solve('u: {role?: string}', 'const { role = "reader" } = u;\n  return role;'),
  {},
  'reader',
  { role: 'admin' },
  'admin',
)
drill(
  'Залишок масиву',
  'Відокрем перше число від решти. Поверни масив решти.',
  'Змінну першого елемента можна пропустити, залишивши кому.',
  solve('items: number[]', 'const [, ...rest] = items;\n  return rest;'),
  [1, 2, 3],
  [2, 3],
  [],
  [],
  [8],
  [],
)
drill(
  'Публічні дані',
  'Відкинь поле token, поверни решту об’єкта.',
  'Дістань token першим, а новий об’єкт з рештою полів назви safe.',
  solve('u: {id: number; name: string; token: string}', 'const { token, ...safe } = u;\n  return safe;'),
  { id: 1, name: 'Ян', token: 'test' },
  { id: 1, name: 'Ян' },
  { id: 4, name: 'А', token: 'demo' },
  { id: 4, name: 'А' },
)
unit(
  'Модулі та імпорти',
  'Рознеси типи, функції та класи в окремі файли.',
  'box',
  '// math.ts\nexport function add(a: number, b: number) { return a + b; }\n\n// main.ts\nimport { add } from "./math";\nexport function solve(n: number) { return add(n, 1); }',
  'Кожна вкладка — окремий модуль. Заміни TODO в обох файлах. Компілятор перевіряє імпорти, типи аргументів та весь проєкт разом. Перевірка викликає експортовану solve з main.ts.',
  [
    'export відкриває ім’я іншим файлам. У фігурних дужках import перелічуй потрібні імена.',
    'Початок ./ означає сусідній файл. Тренажер підставляє розширення .ts. Шляхи й регістр назви мають збігатися.',
    'import type імпортує лише опис типу. Після компіляції він не створює значення. Для класу, який створюють через new, потрібен звичайний імпорт.',
  ],
  'У цьому тренажері доступні тільки файли вправи. В окремому проєкті правила розширень у шляхах залежать від moduleResolution і середовища виконання.',
)
drill(
  'Експорт функції',
  'У math.ts експортуй double(n: number), що подвоює n. Імпортуй функцію в main.ts.',
  'Після export function реалізуй множення. У сусідній вкладці імпортуй double у фігурних дужках.',
  {
    'math.ts': '«export function double(n: number) { return n * 2; }»',
    'main.ts': '«import { double } from "./math";»\nexport function solve(n: number) { return double(n); }',
  },
  3,
  6,
  -2,
  -4,
)
drill(
  'Тип з іншого файла',
  'Експортуй інтерфейс User з name типу string і завантаж через import type.',
  'Інтерфейс потрібен для перевірки параметра. У виконуваному коді його не буде.',
  {
    'model.ts': '«export interface User { name: string }»',
    'main.ts':
      '«import type { User } from "./model";»\nexport function solve(user: User) { return user.name; }',
  },
  { name: 'Іра' },
  'Іра',
  { name: 'Лев' },
  'Лев',
)
drill(
  'Локальна назва',
  'Експортуй поле path = "/api/" і перейменуй його на base під час імпорту.',
  'У списку імпортів ключове слово as дає символу локальне ім’я.',
  {
    'config.ts': '«export const path = "/api/";»',
    'main.ts':
      '«import { path as base } from "./config";»\nexport function solve(id: number) { return base + id; }',
  },
  4,
  '/api/4',
  10,
  '/api/10',
)
drill(
  'Клас у модулі',
  'Експортуй клас Page з readonly title у конструкторі й імпортуй його для створення екземпляра.',
  'Клас одночасно є типом та значенням, потрібним команді new.',
  {
    'Page.ts': '«export class Page {\n  constructor(readonly title: string) {}\n}»',
    'main.ts':
      '«import { Page } from "./Page";»\nexport function solve(s: string) { return new Page(s).title; }',
  },
  'Крок',
  'Крок',
  'Test',
  'Test',
)
unit(
  'Службові типи',
  'Складай моделі запитів через Partial, Pick, Omit та Record.',
  'function',
  'interface User { id: number; name: string }\ntype Patch = Partial<User>;\ntype Brief = Pick<User, "name">;\ntype Create = Omit<User, "id">;\ntype Totals = Record<string, number>;',
  'Готові узагальнені типи будують новий тип із наявного. Якщо API додасть поле, можна оновити одну базову модель, а потім перевірити похідні контракти.',
  [
    'Partial робить усі поля першого рівня необов’язковими. Зручно для PATCH.',
    'Pick залишає перелічені ключі, Omit прибирає їх. Кілька ключів передай як "id" | "name".',
    'Record<K, V> задає ключі K і значення V. Якщо K — об’єднання конкретних рядків, потрібен кожний ключ.',
  ],
  'Тип Omit сам не видаляє значення з об’єкта під час виконання. Для цього створюй новий об’єкт або застосовуй деструктуризацію.',
)
const model = 'interface User { id: number; name: string }\n'
drill(
  'Часткове оновлення',
  'Створи Patch через Partial. Онови { id: 1, name: "Ян" } переданими полями.',
  'Розгорни зміни останніми, щоб нові значення перекрили базові.',
  model + 'type Patch = «Partial<User>»;\n' + solve('p: Patch', 'return { id: 1, name: "Ян", ...p };'),
  { name: 'Софія' },
  { id: 1, name: 'Софія' },
  { id: 3 },
  { id: 3, name: 'Ян' },
)
drill(
  'Короткий профіль',
  'Через Pick опиши тип Brief тільки з іменем. Поверни name.',
  'Передай назву потрібного поля другим аргументом типу.',
  model + 'type Brief = «Pick<User, "name">»;\n' + solve('u: Brief', 'return u.name;'),
  { name: 'Марія' },
  'Марія',
  { name: 'Ян' },
  'Ян',
)
drill(
  'Створення профілю',
  'Виключи id через Omit. Додай id = 7 при створенні об’єкта.',
  'Для POST ідентифікатор часто генерує сервер. Доповни переданий об’єкт.',
  model + 'type Create = «Omit<User, "id">»;\n' + solve('u: Create', 'return { ...u, id: 7 };'),
  { name: 'Ян' },
  { name: 'Ян', id: 7 },
  { name: 'Макс' },
  { name: 'Макс', id: 7 },
)
drill(
  'Лічильники',
  'Опиши Stats через Record з числовими passed і failed. Поверни суму обох.',
  'Ключі передай як об’єднання двох рядкових літералів.',
  'type Stats = «Record<"passed" | "failed", number>»;\n' + solve('s: Stats', 'return s.passed + s.failed;'),
  { passed: 4, failed: 1 },
  5,
  { passed: 0, failed: 3 },
  3,
)
unit(
  'Map, Set та обхід об’єктів',
  'Прибирай дублікати, рахуй повтори й перебирай поля.',
  'list',
  'const seen = new Set(["a", "a", "b"]);\nconst counts = new Map<string, number>();\nfor (const key of seen) counts.set(key, 1);\nfor (const [k, v] of Object.entries({ ok: 2 })) console.log(k, v);',
  'Set залишає унікальні значення зі збереженням порядку першої появи. Map зберігає пари ключів і значень. Звичайний об’єкт зручний для JSON.',
  [
    'Set.add додає, has перевіряє наявність, size читає кількість. Масив можна отримати через [...set].',
    'Map.set записує значення, get повертає його або undefined. Для лічильника підставляй нуль перед додаванням одиниці.',
    'Object.keys дає масив власних перелічуваних рядкових ключів. Object.entries дає пари ключа й значення. for…in також обходить успадковані перелічувані ключі.',
  ],
  'Порівняння об’єктів у Set відбувається за посиланням. Якщо важливий id, збирай у Set саме id.',
)
drill(
  'Унікальні теги',
  'Залиш унікальні теги у початковому порядку.',
  'Створи Set з масиву та розгорни елементи назад у масив.',
  solve('tags: string[]', 'return [...new Set(tags)];'),
  ['a', 'b', 'a'],
  ['a', 'b'],
  [],
  [],
  ['ok', 'ok'],
  ['ok'],
)
drill(
  'Частоти',
  'Порахуй повтори слів через Map і поверни звичайний об’єкт.',
  'Прочитай попередню кількість через get, запиши нову через set. Object.fromEntries перетворює пари на об’єкт.',
  solve(
    'a: string[]',
    'const m = new Map<string, number>();\n  for (const x of a) m.set(x, (m.get(x) ?? 0) + 1);\n  return Object.fromEntries(m);',
  ),
  ['a', 'b', 'a'],
  { a: 2, b: 1 },
  [],
  {},
  ['b'],
  { b: 1 },
)
drill(
  'Ключі',
  'Поверни назви полів у порядку сортування рядків.',
  'Застосуй sort до масиву рядкових ключів.',
  solve('o: Record<string, number>', 'return Object.keys(o).sort();'),
  { b: 2, a: 1 },
  ['a', 'b'],
  {},
  [],
)
drill(
  'Заголовки',
  'Перетвори об’єкт заголовків на масив рядків виду "key=value".',
  'У map прийми пару [key, value] з Object.entries.',
  solve('o: Record<string, string>', 'return Object.entries(o).map(([k, v]) => k + "=" + v);'),
  { a: '1', b: '2' },
  ['a=1', 'b=2'],
  {},
  [],
)
drill(
  'Обхід for…in',
  'Додай усі власні числові значення об’єкта через for…in.',
  'У циклі k — ключ. Object.hasOwn відсіює успадковані властивості. Значення читається через o[k].',
  solve(
    'o: Record<string, number>',
    'let total = 0;\n  for (const k in o) if (Object.hasOwn(o, k)) total += o[k];\n  return total;',
  ),
  { a: 4, b: 2 },
  6,
  {},
  0,
  { a: -2 },
  -2,
)
unit(
  'JSON та перевірка типів',
  'Перевіряй unknown, звужуй типи й читай необов’язкові поля.',
  'target',
  'function hasId(x: unknown): x is { id: number } {\n  return typeof x === "object" && x !== null\n    && "id" in x && typeof x.id === "number";\n}\nconst raw: unknown = JSON.parse(\'{"id":1}\');\nif (hasId(raw)) console.log(raw.id);',
  'JSON передає дані як текст. JSON.parse перетворює рядок у значення, а JSON.stringify серіалізує значення. Після парсингу структура ще може бути іншою, ніж очікує клієнт.',
  [
    'unknown вимагає перевірки перед доступом до полів. typeof null теж дає "object", тому окремо виключи null.',
    'Оператор in перевіряє наявність поля. Предикат x is T повідомляє компілятору, що після true можна працювати з x як з T.',
    'Напис as T змінює уявлення компілятора. Дані при цьому не перевіряються й не перетворюються. Застосовуй після перевірки або для відомого контракту.',
    'Оператор ?. зупинить ланцюжок на null чи undefined. Оператор ?? підставить запасне значення тільки для цих двох випадків. Нуль, false і порожній рядок збережуться.',
  ],
  'Виклик await response.json() уже повертає дані. Якщо використав await response.text(), тоді застосуй JSON.parse один раз.',
)
drill(
  'Серіалізація',
  'Поверни компактний JSON для об’єкта { id: n }.',
  'Передай об’єкт як аргумент JSON.stringify.',
  solve('n: number', 'return JSON.stringify({ id: n });'),
  7,
  '{"id":7}',
  0,
  '{"id":0}',
)
drill(
  'Перевірка структури',
  'Допиши type guard hasId. Для об’єкта з числовим id поверни id, інакше null.',
  'Перевір тип об’єкта, відкинь null, потім перевір наявність і тип поля.',
  'function hasId(x: unknown): x is {id: number} {\n  «return typeof x === "object" && x !== null && "id" in x && typeof x.id === "number";»\n}\nfunction solve(x: unknown) { return hasId(x) ? x.id : null; }',
  { id: 8 },
  8,
  { id: '8' },
  null,
  null,
  null,
  {},
  null,
)
drill(
  'Довірений JSON',
  'Відомо, що текст містить об’єкт з полем name типу string. Розбери його, вкажи тип через as і поверни name.',
  'Після JSON.parse(s) напиши as з типом об’єкта. Для невідомого джерела використовуй попередню вправу.',
  solve('s: string', 'const data = JSON.parse(s) as {name: string};\n  return data.name;'),
  '{"name":"Анна"}',
  'Анна',
  '{"name":"Ян"}',
  'Ян',
)
drill(
  'Вкладена знижка',
  'Поверни ціну plan.price або 50 за її відсутності. Ціна 0 допустима.',
  'Зупини читання через ?. на необов’язковому plan, потім додай ?? 50.',
  solve('x: {plan?: {price?: number | null}}', 'return x.plan?.price ?? 50;'),
  {},
  50,
  { plan: { price: 0 } },
  0,
  { plan: { price: 7 } },
  7,
  { plan: { price: null } },
  50,
)
unit(
  'Регулярні вирази',
  'Перевіряй формат, знаходь номер замовлення й очищуй текст.',
  'text',
  'const code = "QA-204";\nconst pattern = /^QA-(\\d+)$/;\nconsole.log(pattern.test(code));\nconsole.log(code.match(pattern)?.[1]);',
  'Регулярний вираз — шаблон пошуку тексту. Його записують між двома косими рисками. У тестах це корисно для значень, де одна частина стала, а інша генерується під час запуску.',
  [
    '^ позначає початок рядка, $ кінець. Символи QA- зіставляються буквально. \\d означає цифру. Знак + вимагає одне або кілька повторень.',
    'test повертає boolean. match дає масив збігу або null. Елемент 0 — повний збіг, елемент 1 — перша група в дужках.',
    'Прапорець i ігнорує регістр. g обробляє всі збіги під час replace. Запис [^0-9] відповідає символу поза діапазоном цифр.',
  ],
  'Для перевірки всього рядка використовуй обидві межі. Шаблон без них може прийняти зайвий текст на початку або в кінці.',
)
drill(
  'Код тесту',
  'Перевір точний формат QA- і одна або більше цифр.',
  'Додай ^ та $, щоб випадковий префікс чи суфікс не пройшов.',
  solve('s: string', 'return /^QA-\\d+$/.test(s);'),
  'QA-12',
  true,
  'QA-',
  false,
  'qa-2',
  false,
  'xQA-1',
  false,
)
drill(
  'Номер заявки',
  'Поверни цифри після першого # як рядок або null.',
  'Захопи цифри у групу. Прочитай [1] через необов’язковий доступ.',
  solve('s: string', 'return s.match(/#(\\d+)/)?.[1] ?? null;'),
  'Issue #17 done',
  '17',
  'Немає',
  null,
  '#004',
  '004',
)
drill(
  'Нормалізація',
  'Прибери краї й заміни кожну групу пробільних символів на один пробіл.',
  'Після trim виклич replace з шаблоном \\s+ і прапорцем g.',
  solve('s: string', 'return s.trim().replace(/\\s+/g, " ");'),
  '  A   B   C ',
  'A B C',
  'Код\n\tтест',
  'Код тест',
)
drill(
  'Статус у журналі',
  'Перевір наявність окремого слова error незалежно від регістру.',
  'Межа слова позначається \\b. Додай i після останньої риски.',
  solve('s: string', 'return /\\berror\\b/i.test(s);'),
  'ERROR: test',
  true,
  'errors',
  false,
  'no Error!',
  true,
)
unit(
  'Час і дати',
  'Порівнюй моменти часу та переводь їх у UTC.',
  'loop',
  'const start = new Date("2026-01-02T02:00:00+02:00");\nconsole.log(start.toISOString());\nconsole.log(start.getTime());',
  'Date зберігає момент у мілісекундах від початку 1970 року в UTC. Одна мить має різні місцеві представлення. Для відтворюваного тесту передавай фіксовану дату з часовим поясом.',
  [
    'Суфікс Z вказує UTC. Зсув +02:00 означає місцевий час на дві години попереду UTC. У прикладі ISO-результат починається з 2026-01-02T00.',
    'getTime повертає число. Різниця двох таких чисел дає тривалість у мілісекундах. toISOString повертає рядок у UTC.',
    'Невалідний час поверне NaN з getTime. Перевір його перед форматуванням.',
  ],
  'Додавання 24 годин не завжди означає наступну місцеву опівніч через перехід на літній час. У вправах працюємо з UTC.',
)
drill(
  'ISO-формат',
  'Переведи дату з часовим зсувом у повний рядок ISO UTC.',
  'Створи Date з рядка та виклич toISOString().',
  solve('s: string', 'return new Date(s).toISOString();'),
  '2026-01-01T01:00:00+02:00',
  '2025-12-31T23:00:00.000Z',
  '2026-08-02T10:00:00Z',
  '2026-08-02T10:00:00.000Z',
)
drill(
  'Тривалість',
  'Для пари моментів у масиві знайди тривалість від першого до другого у секундах.',
  'Відніми мілісекунди початку від кінця і поділи на тисячу.',
  solve(
    'pair: [string,string]',
    'const [a, b] = pair;\n  return (new Date(b).getTime() - new Date(a).getTime()) / 1000;',
  ),
  ['2026-01-01T00:00Z', '2026-01-01T00:02Z'],
  120,
  ['2026-01-01T00:00Z', '2026-01-01T00:00Z'],
  0,
)
drill(
  'Чи відома дата',
  'Перевір, чи рядок можна розібрати як дату через Date.',
  'Невалідна дата дає NaN. Перевір це число через Number.isNaN і запереч результат.',
  solve('s: string', 'return !Number.isNaN(new Date(s).getTime());'),
  '2026-12-01',
  true,
  'oops',
  false,
  '',
  false,
)
drill(
  'День за UTC',
  'Виведи тільки дату YYYY-MM-DD за UTC.',
  'Візьми перші десять символів нормалізованого ISO-рядка.',
  solve('s: string', 'return new Date(s).toISOString().slice(0, 10);'),
  '2026-05-10T23:20:00-02:00',
  '2026-05-11',
  '2026-01-01T01:00:00Z',
  '2026-01-01',
)
unit(
  'Замикання та callback',
  'Зберігай стан між викликами й створюй функції з параметрами.',
  'function',
  'function above(min: number) {\n  return (x: number) => x > min;\n}\nconst pass = above(60);\nconsole.log([50, 70].filter(pass));',
  'Замикання — функція разом із доступом до змінних, що існували під час її створення. Навіть після повернення з above внутрішня стрілка пам’ятає min.',
  [
    'Виклик above(60) повертає функцію. Вона ще не бачила жодного бала. Її параметр x надійде пізніше.',
    'filter викличе pass для кожного значення. Кожного разу поріг 60 залишається доступним через замикання.',
    'Якщо зовнішня змінна оголошена через let, наступний виклик побачить актуальне значення. Два окремі виклики фабрики створюють два незалежні оточення.',
  ],
  'Передавай callback як функцію без дужок, коли інший метод має викликати її пізніше.',
)
drill(
  'Поріг',
  'Поверни функцію відбору чисел, більших за min.',
  'Зовнішня функція отримує поріг. Внутрішня приймає число й порівнює його з порогом.',
  'function above(min: number) { «return (x: number) => x > min;» }\nfunction solve(min: number) { return [1, 5, 9].filter(above(min)); }',
  5,
  [9],
  0,
  [1, 5, 9],
  9,
  [],
)
drill(
  'Лічильник викликів',
  'Створи функцію без параметрів, яка збільшує n та повертає нове значення.',
  'Розмісти n у параметрі фабрики. Стрілка змінює його через ++n.',
  'function counter(n: number) { «return () => ++n;» }\nfunction solve(n: number) { const next = counter(n); return [next(), next()]; }',
  0,
  [1, 2],
  5,
  [6, 7],
)
drill(
  'Префікс журналу',
  'Створи callback, який формує рядки вигляду "UI: start" і "UI: end" для заданого префікса.',
  'Стрілка в map бачить prefix завдяки зовнішній функції.',
  solve('prefix: string', 'return ["start", "end"].map(x => prefix + ": " + x);'),
  'UI',
  ['UI: start', 'UI: end'],
  'API',
  ['API: start', 'API: end'],
)
unit(
  'Помилки та повтори',
  'Розрізняй типи помилок, обмежуй повтори й збирай результати.',
  'check',
  'try {\n  throw new TypeError("Потрібне число");\n} catch (e) {\n  if (e instanceof Error) console.log(e.message);\n}',
  'throw може передати будь-яке значення. У строгому режимі TypeScript змінна catch має тип unknown. Перевір її перед доступом до полів. Помилка мережі та відповідь HTTP 404 вимагають різної реакції.',
  [
    'Error має name, message і часто stack. TypeError є спеціалізацією Error. Спочатку перевіряй найбільш конкретний тип через instanceof.',
    'Власний клас помилки може успадкувати Error та зберігати, наприклад, status. Перевір тип перед тим, як вирішувати, чи повторювати операцію.',
    'Promise.allSettled чекає на всі проміси й повертає статуси fulfilled з value або rejected з reason. Це дає змогу побачити всі збої.',
    'Для тимчасового мережевого збою обмежуй кількість спроб. У реальному клієнті враховуй паузу й можливість дублювання операції. Для невідомого результату POST не повторюй створення автоматично.',
  ],
  'Не приховуй довільні винятки у порожньому catch. Якщо не вмієш виправити помилку, передай її вище через throw.',
)
drill(
  'Повідомлення',
  'Поверни message для Error або рядок "інше" для будь-якого іншого винятку.',
  'Перевір e через instanceof Error. Тільки в цій гілці можна читати message.',
  'function solve(flag: boolean) {\n  try { throw flag ? new Error("offline") : 42; }\n  catch (e) { «return e instanceof Error ? e.message : "інше";» }\n}',
  true,
  'offline',
  false,
  'інше',
)
drill(
  'Конкретна помилка',
  'Розрізни TypeError і звичайний Error. Поверни "тип" або "збій".',
  'Спочатку перевір TypeError, адже він також є екземпляром Error.',
  'function solve(n: number) {\n  const e = n < 0 ? new TypeError() : new Error();\n  «return e instanceof TypeError ? "тип" : "збій";»\n}',
  -1,
  'тип',
  0,
  'збій',
)
drill(
  'Помилка HTTP',
  'Реалізуй власний клас HttpError на основі Error із публічним полем status.',
  'У конструкторі передай текст базовому класу через super. readonly status також створює поле екземпляра.',
  '«class HttpError extends Error {\n  constructor(readonly status: number) { super("HTTP " + status); }\n}»\nfunction solve(n: number) { const e = new HttpError(n); return [e.status, e.message]; }',
  404,
  [404, 'HTTP 404'],
  503,
  [503, 'HTTP 503'],
)
drill(
  'Усі результати',
  'Дочекайся кожної обіцянки через allSettled і поверни масив рядків status.',
  'Масив status збереже початковий порядок. Відмова однієї операції не перерве обробку інших.',
  'async function solve(a: boolean[]) {\n  const jobs = a.map(ok => ok ? Promise.resolve(1) : Promise.reject(new Error("offline")));\n  «const results = await Promise.allSettled(jobs);\n  return results.map(r => r.status);»\n}',
  [true, false],
  ['fulfilled', 'rejected'],
  [false],
  ['rejected'],
  [],
  [],
)
drill(
  'Повтор читання',
  'Викликай read до першого успіху, максимум тричі. Поверни отримане число або -1 після вичерпання спроб.',
  'Заверши функцію через return await read() всередині try. У catch обробляй лише очікувану помилку offline.',
  'async function solve(fails: number) {\n  let n = 0;\n  async function read() {\n    if (++n <= fails) throw new Error("offline");\n    return n;\n  }\n  «for (let i = 0; i < 3; i++) {\n    try { return await read(); }\n    catch (e) { if (!(e instanceof Error) || e.message !== "offline") throw e; }\n  }\n  return -1;»\n}',
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  -1,
  7,
  -1,
)
unit(
  'Звуження типів і варіанти відповіді',
  'Зістав форму API-відповіді з безпечною гілкою коду.',
  'fork',
  'type Result = {kind:"ok"; value:string} | {kind:"error"; code:number};\nfunction label(r: Result) {\n  if (r.kind === "error") return String(r.code);\n  return r.value;\n}',
  'Сервер може повернути дані або помилку. Якщо обидві форми мають поле kind із різними літеральними значеннями, TypeScript знає, які поля існують після перевірки kind. Таке об’єднання називають discriminated union.',
  [
    'typeof перевіряє значення під час виконання. У гілці typeof x === "string" компілятор дозволяє методи рядків. Після раннього return цей варіант зникає з решти функції.',
    'Оператор in шукає властивість в об’єкті. Перед ним перевір unknown на null і тип object. keyof натомість створює тип із назв ключів під час компіляції.',
    'У switch кожен case звужує тип за спільною ознакою. Після всіх return не лишається варіантів. Присвоєння до never виявить пропущений випадок, якщо API розширять.',
  ],
  'Типи зникають при запуску. Коли дані приходять ззовні, перевіряй їхню форму перед використанням.',
)
drill(
  'Раннє повернення',
  'Для числа поверни його текстове представлення, для рядка прибери крайні пробіли.',
  'Поверни String(x) у числовій гілці. Далі x гарантовано рядок.',
  solve('x: number | string', 'if (typeof x === "number") return String(x);\n  return x.trim();'),
  0,
  '0',
  ' ok ',
  'ok',
)
drill(
  'Два формати API',
  'Поверни title за наявності цього поля. Інакше поверни message.',
  'Перевір "title" in r. Порожній заголовок теж є коректним значенням.',
  solve('r: {title:string} | {message:string}', 'return "title" in r ? r.title : r.message;'),
  { title: '' },
  '',
  { message: '404' },
  '404',
)
drill(
  'Результат запиту',
  'Для kind = ok поверни числовий id. Для kind = error поверни від’ємне значення status.',
  'Перевір спільне поле kind. В обох варіантах функція повертає число.',
  'type Reply = {kind:"ok"; id:number} | {kind:"error"; status:number};\nfunction solve(r: Reply) { «return r.kind === "ok" ? r.id : -r.status;» }',
  { kind: 'ok', id: 8 },
  8,
  { kind: 'error', status: 403 },
  -403,
)
drill(
  'Повний switch',
  'Поверни текст для text, кількість елементів як рядок для list і тире «-» для empty. Заверши перевіркою never.',
  'Видали один case у готовому прикладі. Компілятор покаже, який варіант іще може потрапити до rest.',
  'type Body = {kind:"text"; text:string} | {kind:"list"; items:number[]} | {kind:"empty"};\nfunction solve(b: Body): string {\n  «switch (b.kind) {\n    case "text": return b.text;\n    case "list": return String(b.items.length);\n    case "empty": return "-";\n  }»\n  const rest: never = b;\n  return rest;\n}',
  { kind: 'list', items: [2, 3] },
  '2',
  { kind: 'text', text: 'abc' },
  'abc',
  { kind: 'empty' },
  '-',
)
unit(
  'Контракти тестових даних',
  'Застосуй кортежі, satisfies, шаблонні типи й перевантаження.',
  'layers',
  'type Key = `case-${number}`;\ntype Row = readonly [Key, number];\nconst cases = [["case-1", 200]] as const satisfies readonly Row[];\nconst [key, status] = cases[0];',
  'Параметризований тест бере вхідні дані й очікування з однієї таблиці. Кортеж фіксує тип кожної позиції, а readonly захищає таблицю від випадкового редагування через це посилання.',
  [
    'У readonly [string, number] важливі порядок і довжина. Для звичайного readonly string[] кількість рядків довільна. Для сортування зроби копію через spread.',
    'Шаблонний тип поєднує фрагмент тексту з типом у фігурних дужках. satisfies перевіряє сумісність виразу з контрактом, зберігаючи конкретні відомості про його форму.',
    'У перевантаженні спочатку йдуть доступні для виклику сигнатури, потім одна реалізація. Звузь параметр у тілі, щоб повернути правильний тип для кожного виклику.',
  ],
  'readonly обмежує операції на етапі компіляції. Воно не заморожує об’єкт під час виконання.',
)
drill(
  'Кортеж HTTP',
  'З readonly-кортежу поверни рядок формату GET 200.',
  'Деструктуруй перший і другий елементи. Число стане текстом під час інтерполяції.',
  solve('pair: readonly [string,number]', 'const [method,status] = pair;\n  return `${method} ${status}`;'),
  ['GET', 200],
  'GET 200',
  ['POST', 201],
  'POST 201',
)
drill(
  'Ключ за шаблоном',
  'Оголоси тип з префіксом case- та числом. Поверни відповідний ключ.',
  'У шаблонному типі підставляється тип number, у виразі — значення id.',
  '«type CaseKey = `case-${number}`;»\nfunction solve(id: number): CaseKey { «return `case-${id}`;» }',
  7,
  'case-7',
  0,
  'case-0',
)
drill(
  'Карта кодів',
  'Перевір через satisfies, що обидва ключі Status мають числові значення. Поверни код за ключем.',
  'Record<Status, number> вимагає кожен ключ Status. Спробуй тимчасово пропустити fail.',
  'type Status = "ok" | "fail";\nconst codes = {ok:200, fail:500} «satisfies Record<Status, number>»;\nfunction solve(s: keyof typeof codes) { return codes[s]; }',
  'ok',
  200,
  'fail',
  500,
)
drill(
  'Дві сигнатури',
  'Оголоси дві сигнатури solve. Для числа повертай подвоєне число, для тексту — великі літери.',
  'Сигнатури доступні зовні. Спільна реалізація приймає обидва типи.',
  '«function solve(value:number):number;\nfunction solve(value:string):string;»\nfunction solve(value: number|string) {\n  «return typeof value === "number" ? value*2 : value.toUpperCase();»\n}',
  4,
  8,
  'qa',
  'QA',
)
