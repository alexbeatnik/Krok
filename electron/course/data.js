import { practice } from './async.js'

export const dataLessons = [
  {
    stableNumber: 27,
    title: 'Сортування та групування',
    caption: 'Впорядкуй результати тестів за кількома ознаками й збери підсумки.',
    art: 'list',
    intro:
      'Після запуску є масив результатів. Щоб знайти найповільніший тест або згрупувати падіння, дані треба впорядкувати. Метод sort приймає функцію порівняння двох елементів. Її число визначає, хто стоятиме раніше.',
    example: `const runs = [{ id: 1, ms: 90 }, { id: 2, ms: 1200 }];
const slowFirst = [...runs].sort((a, b) => b.ms - a.ms);
console.log(slowFirst[0].id); // 2
console.log(runs[0].id);      // 1`,
    steps: [
      'Від’ємний результат ставить a перед b, додатний — після. Нуль зберігає початковий порядок. Для чисел за зростанням досить a - b, за спаданням b - a.',
      'Без функції порівняння sort перетворює елементи на текст. Тоді 10 опиниться перед 9, бо символ "1" менший за "9".',
      'sort змінює масив на місці. Копія через [...items] захищає дані, які ще потрібні в іншому місці тесту.',
      'Кілька ознак поєднує оператор ||. Вираз a.level - b.level || a.id - b.id перейде до id лише тоді, коли рівні однакові.',
      'Для групування створи порожній об’єкт. Запис groups[key] ??= [] додає масив, якщо для ключа його ще немає.',
    ],
    pitfall:
      'Порівняння через a > b повертає true або false замість числа. Такий порядок працює ненадійно. Для тексту поверни -1, 1 або 0, а для слів мовою інтерфейсу використай localeCompare.',
    tasks: [
      practice(
        'Числа за зростанням',
        'Поверни новий масив чисел за зростанням. Вхідний масив має залишитися без змін.',
        'Розгорни елементи в новий масив і передай sort різницю двох чисел. Остання перевірка читає саме початковий масив.',
        `function solve(items: number[]): number[] {
  «return [...items].sort((a, b) => a - b);»
}`,
        [
          ['solve([10, 9, 1])', [1, 9, 10]],
          ['solve([])', []],
          ['(() => { const source = [3, 1]; solve(source); return source; })()', [3, 1]],
        ],
      ),
      practice(
        'Спочатку найновіші',
        'Впорядкуй запуски за часом at від найновішого. Поверни масив їхніх id.',
        'Рядки ISO в одному часовому поясі можна порівнювати як текст. Поверни 1, якщо a старіший за b, і -1, якщо новіший.',
        `type Run = { id: number; at: string };
function solve(runs: Run[]): number[] {
  «const sorted = [...runs].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  return sorted.map(run => run.id);»
}`,
        [
          [
            'solve([{id: 1, at: "2026-01-02T10:00:00Z"}, {id: 2, at: "2026-03-01T08:00:00Z"}, {id: 3, at: "2026-01-02T09:00:00Z"}])',
            [2, 1, 3],
          ],
          ['solve([])', []],
        ],
      ),
      practice(
        'Дві ознаки',
        'Впорядкуй дефекти за priority від більшого до меншого. За однакового пріоритету менший id має бути першим. Поверни масив id.',
        'Різниця пріоритетів дорівнює нулю для однакових значень. Тоді оператор || візьме другу різницю.',
        `type Bug = { id: number; priority: number };
function solve(bugs: Bug[]): number[] {
  «return [...bugs]
    .sort((a, b) => b.priority - a.priority || a.id - b.id)
    .map(bug => bug.id);»
}`,
        [
          [
            'solve([{id: 7, priority: 1}, {id: 5, priority: 3}, {id: 2, priority: 3}, {id: 9, priority: 2}])',
            [2, 5, 9, 7],
          ],
          ['solve([{id: 4, priority: 1}, {id: 3, priority: 1}])', [3, 4]],
        ],
      ),
      practice(
        'Групи за статусом',
        'Збери об’єкт, у якому ключ — статус, а значення — масив id тестів з цим статусом у початковому порядку.',
        'Пройди масив циклом. Перед push переконайся, що для статусу вже є масив.',
        `type Result = { id: number; status: string };
function solve(results: Result[]): Record<string, number[]> {
  const groups: Record<string, number[]> = {};
  «for (const { id, status } of results) (groups[status] ??= []).push(id);»
  return groups;
}`,
        [
          [
            'solve([{id: 1, status: "passed"}, {id: 2, status: "failed"}, {id: 3, status: "passed"}])',
            { passed: [1, 3], failed: [2] },
          ],
          ['solve([])', {}],
        ],
      ),
      practice(
        'Найповільніший тест',
        'Поверни назву тесту з найбільшим ms. Якщо таких кілька, вибери перший. Для порожнього списку поверни null.',
        'Для одного максимуму сортувати необов’язково. Пройди список і запам’ятовуй поточного лідера. Строгий знак > збереже перший із рівних.',
        `type Timing = { name: string; ms: number };
function solve(tests: Timing[]): string | null {
  «let slowest: Timing | null = null;
  for (const item of tests) {
    if (slowest === null || item.ms > slowest.ms) slowest = item;
  }
  return slowest === null ? null : slowest.name;»
}`,
        [
          ['solve([{name: "вхід", ms: 90}, {name: "звіт", ms: 1200}, {name: "пошук", ms: 300}])', 'звіт'],
          ['solve([{name: "а", ms: 5}, {name: "б", ms: 5}])', 'а'],
          ['solve([{name: "нуль", ms: 0}])', 'нуль'],
          ['solve([])', null],
        ],
      ),
    ],
  },
  {
    stableNumber: 28,
    title: 'Рекурсія та дерева',
    caption: 'Обійди вкладені набори тестів і порівняй дві відповіді API.',
    art: 'fork',
    intro:
      'Набори тестів, меню та JSON часто вкладені на невідому глибину. Звичайний цикл бачить лише один рівень. Рекурсивна функція обробляє поточний вузол і викликає себе для кожного вкладеного.',
    example: `type Suite = { title: string; tests: number; suites?: Suite[] };
function names(suite: Suite): string[] {
  const inner = (suite.suites ?? []).flatMap(names);
  return [suite.title, ...inner];
}`,
    steps: [
      'Рекурсивний тип посилається на себе. У Suite поле suites містить такі самі вузли. Знак питання дозволяє вузлу не мати вкладених.',
      'Функції потрібна умова завершення. У прикладі це порожній список. flatMap не зробить жодного виклику, і результатом буде лише власна назва.',
      'Кожен виклик має власні параметри та змінні. Результати вкладених викликів повертаються до батьківського, де їх можна додати або склеїти.',
      'Контекст передавай параметром. Для повної назви тесту це шлях від кореня, до якого кожен рівень дописує свій заголовок.',
    ],
    pitfall:
      'Без умови завершення виклики вичерпають стек. Так само станеться з даними, у яких вузол посилається на свого предка. JSON таких циклів не має.',
    tasks: [
      practice(
        'Сума вкладених чисел',
        'Масив може містити числа й такі самі масиви. Поверни суму всіх чисел на будь-якій глибині.',
        'Для числа додай саме значення. Для масиву додай результат виклику solve. Array.isArray розрізняє ці випадки.',
        `type Nested = (number | Nested)[];
function solve(items: Nested): number {
  «let total = 0;
  for (const item of items) total += Array.isArray(item) ? solve(item) : item;
  return total;»
}`,
        [
          ['solve([1, [2, [3]], 4])', 10],
          ['solve([])', 0],
          ['solve([[[-2]], 2])', 0],
        ],
      ),
      practice(
        'Кількість тестів',
        'Порахуй усі тести в наборі та його вкладених наборах. Поле tests містить кількість власних тестів.',
        'Почни з suite.tests. Потім додай результат для кожного вузла зі списку suites, якщо він є.',
        `type Suite = { title: string; tests: number; suites?: Suite[] };
function solve(suite: Suite): number {
  «return (suite.suites ?? []).reduce((sum, inner) => sum + solve(inner), suite.tests);»
}`,
        [
          [
            'solve({title: "E2E", tests: 1, suites: [{title: "Вхід", tests: 3}, {title: "Звіти", tests: 0, suites: [{title: "CSV", tests: 2}]}]})',
            6,
          ],
          ['solve({title: "Порожній", tests: 0})', 0],
        ],
      ),
      practice(
        'Глибина дерева',
        'Поверни кількість рівнів. Набір без вкладених має глибину 1.',
        'Глибина вузла на одиницю більша за найбільшу глибину нащадків. Math.max з початковим нулем працює і для порожнього списку.',
        `type Suite = { title: string; suites?: Suite[] };
function solve(suite: Suite): number {
  «return 1 + Math.max(0, ...(suite.suites ?? []).map(solve));»
}`,
        [
          ['solve({title: "A"})', 1],
          ['solve({title: "A", suites: [{title: "B"}, {title: "C", suites: [{title: "D"}]}]})', 3],
          ['solve({title: "A", suites: []})', 1],
        ],
      ),
      practice(
        'Повні назви',
        'Поверни назви всіх наборів разом зі шляхом від кореня. Частини розділи рядком " › ". Батьківський набір іде перед вкладеними.',
        'Другий параметр prefix уже має шлях до батька. Склади власну назву, додай її до результату і передай далі.',
        `type Suite = { title: string; suites?: Suite[] };
function solve(suite: Suite, prefix = ""): string[] {
  const name = prefix ? prefix + " › " + suite.title : suite.title;
  «return [name, ...(suite.suites ?? []).flatMap(inner => solve(inner, name))];»
}`,
        [
          [
            'solve({title: "Профіль", suites: [{title: "Вхід", suites: [{title: "Помилки"}]}, {title: "Вихід"}]})',
            ['Профіль', 'Профіль › Вхід', 'Профіль › Вхід › Помилки', 'Профіль › Вихід'],
          ],
          ['solve({title: "Один"})', ['Один']],
        ],
      ),
      practice(
        'Різниця двох відповідей',
        'Два об’єкти мають однакові ключі, а значеннями є числа, рядки або вкладені об’єкти. Поверни шляхи полів, значення яких відрізняються. Рівні розділяй крапкою.',
        'Якщо обидва значення є об’єктами, виклич solve зі шляхом до них. Інакше порівняй через !== і додай шлях до списку.',
        `type Data = { [key: string]: string | number | Data };
function solve(want: Data, got: Data, prefix = ""): string[] {
  const paths: string[] = [];
  for (const key of Object.keys(want)) {
    const a = want[key], b = got[key], path = prefix + key;
    «if (typeof a === "object" && typeof b === "object") paths.push(...solve(a, b, path + "."));
    else if (a !== b) paths.push(path);»
  }
  return paths;
}`,
        [
          [
            'solve({id: 1, user: {name: "Оля", address: {city: "Київ"}}}, {id: 1, user: {name: "Ольга", address: {city: "Львів"}}})',
            ['user.name', 'user.address.city'],
          ],
          ['solve({id: 1}, {id: 1})', []],
          ['solve({id: 1, total: 0}, {id: 2, total: 0})', ['id']],
        ],
      ),
    ],
  },
  {
    stableNumber: 29,
    title: 'Ітератори та генератори',
    caption: 'Створюй тестові дані поступово й читай сторінки API в одному циклі.',
    art: 'loop',
    intro:
      'Масив зберігає всі елементи одразу. Генератор обчислює наступний лише тоді, коли його попросили. Це зручно для унікальних id, комбінацій параметрів і списків, які сервер віддає сторінками.',
    example: `function* ids(prefix: string) {
  let n = 1;
  while (true) yield prefix + n++;
}
const next = ids("QA-");
console.log(next.next().value); // QA-1
console.log(next.next().value); // QA-2`,
    steps: [
      'Зірочка після function створює генератор. Його виклик ще не виконує тіло, а повертає об’єкт з методом next.',
      'yield віддає значення і призупиняє функцію. Наступний виклик next продовжує її з того самого місця зі збереженими змінними.',
      'for…of, spread [...items] і деструктуризація самі викликають next. Вони зупиняються, коли функція завершилася. Нескінченний генератор читай лише з власною умовою виходу.',
      'async function* може чекати на Promise між значеннями. Такий потік читають циклом for await (const item of source). Тип результату — AsyncGenerator.',
    ],
    pitfall:
      'Генератор можна прочитати один раз. Повторний spread дасть порожній масив. Щоб почати спочатку, виклич функцію знову.',
    tasks: [
      practice(
        'Проміжок чисел',
        'Допиши генератор range, який по черзі віддає цілі числа від from до to включно.',
        'Використай звичайний цикл for і yield замість додавання в масив. solve збирає значення через spread.',
        `function* range(from: number, to: number): Generator<number> {
  «for (let n = from; n <= to; n++) yield n;»
}
function solve(from: number, to: number) { return [...range(from, to)]; }`,
        [
          ['solve(2, 5)', [2, 3, 4, 5]],
          ['solve(1, 1)', [1]],
          ['solve(3, 1)', []],
        ],
      ),
      practice(
        'Унікальні адреси',
        'Допиши нескінченний генератор emails. Він віддає user1@test.ua, user2@test.ua і так далі.',
        'Цикл while (true) тут безпечний, бо yield щоразу призупиняє функцію. Номер зберігай у змінній між викликами.',
        `function* emails(): Generator<string> {
  «let n = 1;
  while (true) yield "user" + n++ + "@test.ua";»
}
function solve(count: number): string[] {
  const source = emails();
  return Array.from({ length: count }, () => source.next().value);
}`,
        [
          ['solve(2)', ['user1@test.ua', 'user2@test.ua']],
          ['solve(0)', []],
          ['solve(3).at(-1)', 'user3@test.ua'],
        ],
      ),
      practice(
        'Перші кілька',
        'Поверни масив перших count елементів будь-якого джерела. Джерело може бути нескінченним, тому зайвих елементів не читай.',
        'Перевір кількість до читання наступного елемента. Команда break завершує цикл і закриває генератор.',
        `function solve<T>(source: Iterable<T>, count: number): T[] {
  const result: T[] = [];
  «if (count <= 0) return result;
  for (const item of source) {
    result.push(item);
    if (result.length === count) break;
  }»
  return result;
}`,
        [
          ['solve([5, 6, 7], 2)', [5, 6]],
          ['solve((function* () { let n = 0; while (true) yield n++; })(), 3)', [0, 1, 2]],
          ['solve(["a"], 4)', ['a']],
          ['solve([1, 2], 0)', []],
        ],
      ),
      practice(
        'Комбінації параметрів',
        'Віддай усі пари браузера й мови. Для першого браузера перебери всі мови, потім перейди до другого.',
        'Два вкладені цикли дають потрібний порядок. Кожна пара — кортеж із двох рядків.',
        `function* pairs(browsers: string[], locales: string[]): Generator<[string, string]> {
  «for (const browser of browsers)
    for (const locale of locales) yield [browser, locale];»
}
function solve(browsers: string[], locales: string[]) { return [...pairs(browsers, locales)]; }`,
        [
          [
            'solve(["chromium", "webkit"], ["uk", "en"])',
            [
              ['chromium', 'uk'],
              ['chromium', 'en'],
              ['webkit', 'uk'],
              ['webkit', 'en'],
            ],
          ],
          ['solve(["firefox"], [])', []],
        ],
      ),
      practice(
        'Усі сторінки API',
        'load повертає елементи сторінки та номер наступної або null. Допиши асинхронний генератор, який віддає елементи всіх сторінок, починаючи з першої.',
        'Зберігай номер сторінки у змінній. Після читання елементів перейди на next і зупинись, коли там null.',
        `type Page = { items: string[]; next: number | null };
async function* all(load: (page: number) => Promise<Page>): AsyncGenerator<string> {
  «let page: number | null = 1;
  while (page !== null) {
    const data: Page = await load(page);
    yield* data.items;
    page = data.next;
  }»
}
async function solve(pages: Page[]): Promise<string[]> {
  const result: string[] = [];
  for await (const item of all(async page => pages[page - 1])) result.push(item);
  return result;
}`,
        [
          ['solve([{items: ["a", "b"], next: 2}, {items: ["c"], next: null}])', ['a', 'b', 'c']],
          ['solve([{items: [], next: 2}, {items: ["x"], next: null}])', ['x']],
          ['solve([{items: [], next: null}])', []],
        ],
      ),
    ],
  },
]
