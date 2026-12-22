/**
 * @param {string} title
 * @param {string} goal
 * @param {string} why
 * @param {string} source A marked block is replaced with a gap in the editor.
 * @param {[string, unknown][]} tests Each expression is awaited by the exercise runner.
 */
export function practice(title, goal, why, source, tests) {
  const starter = source.replace(/«[\s\S]*?»/g, '/* TODO */')
  return { title, goal, why, starter, solution: source.replace(/[«»]/g, ''), tests }
}

export const promiseLessons = [
  {
    stableNumber: 25,
    title: 'Promise від створення до завершення',
    caption: 'Перетвори callback на Promise та оброби успіх, відмову й очищення.',
    art: 'loop',
    intro:
      'Уяви запит за номером замовлення. Поки сервер працює, у тебе є Promise<number>. Спочатку він очікує (pending). Далі він або виконується зі значенням (fulfilled), або відхиляється з причиною (rejected). У двох останніх випадках результат уже остаточний.',
    example: `async function readName(p: Promise<string>) {
  try {
    const name = await p;
    return name.trim();
  } catch {
    return "Гість";
  }
}
const task = readName(Promise.resolve(" Лев "));
console.log("Старт");
console.log(await task); // Лев`,
    steps: [
      'async-функція повертає Promise. Якщо всередині написати return 7, зовні отримаєш Promise<number>. Якщо з тіла вийде необроблений throw, цей Promise відхилиться.',
      'Код до першого await виконується зараз. await призупиняє лише цю функцію. Навіть коли результат уже готовий, продовження виконається після поточного синхронного коду. У прикладі спершу бачимо «Старт».',
      'new Promise<T>((resolve, reject) => { … }) одразу викликає передану функцію. Використай resolve(value) у callback успіху або reject(error) у callback помилки. Для готового Promise повторне обгортання зайве.',
      'p.then(value => …) створює новий Promise. Повернене значення стає входом наступного then. Якщо повернеш Promise, ланцюжок дочекається його. Без return наступний крок може отримати undefined.',
      'catch отримує причину відмови. Звичайний return у catch відновлює ланцюжок, а throw передає помилку далі. finally виконується в обох випадках і зазвичай зберігає результат. Виняток у finally замінить його.',
      'У редакторі працює черга мікрозавдань Promise. У цих вправах затримку моделюємо додатковим then, без мережі та таймерів.',
    ],
    pitfall:
      'Усередині try інструкція return p передає Promise назовні. Щоб локальний catch обробив його відхилення, дочекайся результату всередині try через await.',
    tasks: [
      practice(
        'Розпакуй відповідь',
        'Допиши async-функцію. Дочекайся відповіді й поверни її id, включно з нулем.',
        'До await ти маєш Promise, після await — об’єкт з полем id. Спробуй звернутися до p.id і прочитай пояснення компілятора.',
        `async function solve(p: Promise<{id:number}>): Promise<number> {
  «const row = await p;
  return row.id;»
}`,
        [
          ['solve(Promise.resolve({id: 7}))', 7],
          ['solve(Promise.resolve({id: 0}))', 0],
        ],
      ),
      practice(
        'Від callback до Promise',
        'load викликає callback з рядком. Обгорни виклик у new Promise<string> і передай результат через resolve.',
        'Виклич load один раз всередині конструктора. Поверни сам Promise, адже callback може спрацювати після виходу з функції.',
        `function solve(load: (done: (s:string) => void) => void): Promise<string> {
  «return new Promise<string>(resolve => {
    load(value => resolve(value));
  });»
}`,
        [
          ['solve(done => done("зараз"))', 'зараз'],
          ['solve(done => Promise.resolve().then(() => done("потім")))', 'потім'],
        ],
      ),
      practice(
        'Успіх або відмова',
        'Виклич resolve з числом, якщо воно невід’ємне. Для від’ємного числа виклич reject з new Error("invalid").',
        'Нуль є валідним значенням. Перевірка викликає catch зовні й читає message помилки.',
        `function solve(id: number): Promise<number> {
  return new Promise((resolve, reject) => {
    «if (id < 0) reject(new Error("invalid"));
    else resolve(id);»
  });
}`,
        [
          ['solve(7)', 7],
          ['solve(0)', 0],
          ['solve(-3).catch(e => e.message)', 'invalid'],
        ],
      ),
      practice(
        'Два кроки then',
        'Через два then прибери зовнішні пробіли й переведи текст у нижній регістр. Поверни ланцюжок.',
        'Стрілка без фігурних дужок повертає результат виразу. Перший then передасть очищений рядок другому.',
        `function solve(p: Promise<string>): Promise<string> {
  return p«
    .then(s => s.trim())
    .then(s => s.toLowerCase())»;
}`,
        [
          ['solve(Promise.resolve("  QA Team  "))', 'qa team'],
          ['solve(Promise.resolve("   "))', ''],
        ],
      ),
      practice(
        'Перехопи відмову',
        'Через try/catch з await поверни результат p. Для відхиленого Promise поверни "недоступно".',
        'Помилка виникне під час очікування. Перевірка окремо моделює відмову після ще одного кроку then.',
        `async function solve(p: Promise<string>): Promise<string> {
  «try {
    return await p;
  } catch {
    return "недоступно";
  }»
}`,
        [
          ['solve(Promise.resolve("ok"))', 'ok'],
          ['solve(Promise.reject(new Error("offline")))', 'недоступно'],
          ['solve(Promise.resolve().then(() => { throw Error("503"); }))', 'недоступно'],
        ],
      ),
      practice(
        'Очищення у finally',
        'Поверни масив повідомлень. Додай значення при успіху або "помилка" при відмові, а наприкінці завжди "закрито". Використай then, catch і finally.',
        'Дочекайся завершення всього ланцюжка перед return. У Playwright так можна закривати додатковий контекст після тесту.',
        `async function solve(p: Promise<string>) {
  const log: string[] = [];
  «await p.then(value => log.push(value))
    .catch(() => log.push("помилка"))
    .finally(() => log.push("закрито"));»
  return log;
}`,
        [
          ['solve(Promise.resolve("готово"))', ['готово', 'закрито']],
          ['solve(Promise.reject("offline"))', ['помилка', 'закрито']],
        ],
      ),
    ],
  },
  {
    stableNumber: 26,
    title: 'Кілька Promise у тесті',
    caption: 'Вибери між all, allSettled і race та підготуй очікування до кліку.',
    art: 'layers',
    intro:
      'Профіль і каталог можна завантажити одночасно. Для читання замовлення за щойно створеним id спершу потрібна відповідь сервера. Перед написанням коду з’ясуй, чи залежить наступна операція від попередньої та яких результатів потребує перевірка.',
    example: `const profile = Promise.resolve().then(() => "Лев");
const orders = Promise.resolve(3);
const [name, count] = await Promise.all([profile, orders]);
console.log(name, count); // Лев 3`,
    steps: [
      'Виклики функцій створюють роботу. Promise.all приймає отримані Promise. Коли потрібні обидва значення, запусти обидві операції до першого await. Передача самих функцій у масив їх не викличе.',
      'all повертає результати в порядку входу, навіть якщо другий готовий раніше. Перша відмова відхиляє спільний Promise. Уже запущені операції при цьому можуть продовжити роботу.',
      'allSettled чекає всіх. У відповіді кожен елемент має status. У fulfilled є value, у rejected є reason. Спершу перевір status, тоді читай відповідне поле.',
      'race завершується за першим результатом будь-якого виду, включно з відмовою. Для першого успіху існує Promise.any. Порожній race назавжди залишиться в очікуванні.',
      'Для подій браузера порядок критичний. Спершу створи очікування page.waitForResponse, потім натисни кнопку, тоді дочекайся відповіді. Якщо дочекатися відповіді ще до кліку, код може так і не дійти до дії, яка її викликає.',
    ],
    pitfall:
      'await перед кожним елементом усередині Promise.all створює послідовне очікування. Масив з map(async …) містить Promise, а звичайний await перед масивом не збирає їхні результати.',
    tasks: [
      practice(
        'Два незалежні запити',
        'Виклич обидві функції до першого await. Поверни масив результатів у порядку a, b через Promise.all.',
        'Друга перевірка дає результат a лише після початку b. Послідовні виклики залишать Promise в очікуванні.',
        `async function solve(a: () => Promise<number>, b: () => Promise<number>) {
  «return Promise.all([a(), b()]);»
}`,
        [
          ['solve(async () => 8, async () => 3)', [8, 3]],
          [
            '(() => { let release; return solve(() => new Promise(r => release = r), async () => { release(4); return 1; }); })()',
            [4, 1],
          ],
        ],
      ),
      practice(
        'Залежний запит',
        'Отримай id через create. Передай його у функцію read і поверни її результат.',
        'Виклик read до завершення create не має коректного аргументу. Це приклад передумови для API-тесту.',
        `async function solve(create: () => Promise<number>, read: (id:number) => Promise<string>) {
  «const id = await create();
  return read(id);»
}`,
        [
          ['solve(async () => 5, async id => "item-" + id)', 'item-5'],
          ['solve(async () => 0, async id => String(id))', '0'],
        ],
      ),
      practice(
        'Усе або помилка',
        'Поверни суму результатів через Promise.all. Якщо хоча б одна операція відхилиться, поверни null. Для порожнього списку потрібен 0.',
        'Огорни await Promise.all у try. Дай reduce початкове значення 0, щоб він працював і без рядків.',
        `async function solve(jobs: Promise<number>[]) {
  «try {
    const values = await Promise.all(jobs);
    return values.reduce((total, n) => total + n, 0);
  } catch {
    return null;
  }»
}`,
        [
          ['solve([Promise.resolve(3), Promise.resolve(-1)])', 2],
          ['solve([Promise.reject("403"), Promise.resolve(4)])', null],
          ['solve([])', 0],
        ],
      ),
      practice(
        'Звіт про кожну спробу',
        'Через allSettled поверни масив успішних чисел і null на місцях відмов. Збережи порядок.',
        'Перевір status перед доступом до value. Не використовуй перевірку на істинність числа, бо нуль є коректним результатом.',
        `async function solve(jobs: Promise<number>[]) {
  «const rows = await Promise.allSettled(jobs);
  return rows.map(r => r.status === "fulfilled" ? r.value : null);»
}`,
        [
          ['solve([Promise.resolve(0),Promise.reject("offline"),Promise.resolve(5)])', [0, null, 5]],
          ['solve([Promise.reject("503")])', [null]],
          ['solve([])', []],
        ],
      ),
      practice(
        'Хто завершиться першим',
        'Поверни перший результат через Promise.race. Якщо першою прийшла помилка, поверни "збій".',
        'Додатковий then відкладає завершення одного кандидата. Зверни увагу, що відмова теж може перемогти.',
        `function solve(jobs: Promise<string>[]): Promise<string> {
  «return Promise.race(jobs).catch(() => "збій");»
}`,
        [
          ['solve([Promise.resolve().then(() => "A"), Promise.resolve("B")])', 'B'],
          ['solve([Promise.reject("offline"),Promise.resolve("ok")])', 'збій'],
          ['solve([Promise.resolve("A"),Promise.resolve("B")])', 'A'],
        ],
      ),
      practice(
        'Спочатку очікування, потім клік',
        'Виклич wait до click. Дочекайся кліку, потім поверни результат очікування. Так тест побачить і миттєву відповідь.',
        'У helper demo подія трапляється всередині click. Якщо на той момент очікування не зареєстроване, воно не отримає даних.',
        `async function solve(wait: () => Promise<string>, click: () => Promise<void>) {
  «const pending = wait();
  await click();
  return await pending;»
}

function demo(message:string) {
  let send: ((value:string) => void) | undefined;
  return solve(
    () => new Promise<string>(resolve => { send = resolve; }),
    async () => { send?.(message); }
  );
}`,
        [
          ['demo("201 Created")', '201 Created'],
          ['demo("409 Conflict")', '409 Conflict'],
        ],
      ),
    ],
  },
]
