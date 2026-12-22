export const ciLessons = []
let current
const checkout = '      - uses: actions/checkout@v6'
const setup =
  '      - uses: actions/setup-node@v6\n        with:\n          node-version: 24\n          cache: npm'
const install = '      - run: npm ci'
const browsers = '      - run: npx playwright install --with-deps'
const run = '      - run: npx playwright test'
const upload =
  '      - uses: actions/upload-artifact@v5\n        if: "!cancelled()"\n        with:\n          name: playwright-report\n          path: playwright-report/\n          retention-days: 7'
const workflow = (
  steps = [checkout, setup, install, browsers, run],
  options = '',
  trigger = '  pull_request:',
) =>
  'name: Playwright\non:\n' +
  trigger +
  '\njobs:\n  e2e:\n    runs-on: ubuntu-latest\n' +
  (options ? options + '\n' : '') +
  '    steps:\n' +
  steps.join('\n')
function chapter(title, caption, art, intro, example, steps, pitfall) {
  current = { title, caption, art, intro, example, steps, pitfall, tasks: [] }
  ciLessons.push(current)
}
function exercise(title, goal, why, solution, from, to = '# TODO') {
  current.tasks.push({ title, goal, why, solution, starter: solution.replace(from, to) })
}
chapter(
  'Перший workflow',
  'Налаштуй події, завдання та середовище GitHub Actions.',
  'fork',
  'Continuous Integration, або CI, автоматично перевіряє зміни команди. GitHub читає файл .github/workflows/playwright.yml. Тут ти редагуєш YAML локально. Кнопка запуску показує план. Перевірка звіряє структуру та значення, не виконує команд і не надсилає файл на GitHub.',
  workflow([checkout, '      - run: node --version']),
  [
    'YAML описує дані відступами. Використовуй пробіли. Двокрапка відділяє ключ від значення, дефіс відкриває черговий елемент списку.',
    'name показується у вкладці Actions. on описує події запуску. pull_request запускає перевірки на змінах у PR, workflow_dispatch дозволяє стартувати вручну.',
    'jobs містить незалежні завдання. e2e — ідентифікатор одного завдання. runs-on вибирає систему виконавця. Кожен job на стандартному хостингу GitHub отримує власне чисте середовище.',
    'steps виконуються згори вниз. uses викликає готову дію, run запускає команду в оболонці на виконавці.',
  ],
  'У перевірці важливі значення та вкладеність ключів. Порядок ключів об’єкта може змінюватися, а порядок кроків у списку має значення.',
)
const short = [checkout, '      - run: node --version']
exercise(
  'Назва запуску',
  'Назви workflow «Playwright». Решту ключів залиш як є.',
  'Постав назву у верхньому полі name. Це підпис для людини, а не ідентифікатор job.',
  workflow(short),
  'name: Playwright',
  'name: TODO',
)
exercise(
  'Перевірка PR',
  'Заміни ручний запуск на подію pull_request.',
  'Після on на наступному рівні відступу має бути назва події та двокрапка.',
  workflow(short),
  'pull_request:',
  'workflow_dispatch:',
)
exercise(
  'Тільки main',
  'Залиш pull_request і додай push з branches: [main].',
  'Додай push на рівні pull_request, а branches — на рівень глибше. Це обмежує лише подію push.',
  workflow(short, '', '  pull_request:\n  push:\n    branches: [main]'),
  '  push:\n    branches: [main]',
  '  # TODO',
)
exercise(
  'Виконавець',
  'Признач завданню e2e середовище ubuntu-latest.',
  'Використай ключ runs-on у блоці завдання. steps залишається на тому самому рівні.',
  workflow(short),
  '    runs-on: ubuntu-latest',
  '    # TODO',
)
chapter(
  'Playwright у CI',
  'Підготуй Node.js, пакети, браузери та запуск тестів.',
  'browser',
  'Локальна машина вже має встановлені інструменти. На новому виконавці потрібно послідовно отримати код, вибрати Node.js, відновити залежності та встановити браузери.',
  workflow(),
  [
    'checkout отримує стан репозиторію для перевірки. setup-node налаштовує версію Node. cache: npm зберігає кеш завантажень npm.',
    'npm ci читає package-lock.json, встановлює зафіксовані версії й зупиняється, якщо lock-файл не узгоджений із package.json.',
    'npx playwright install --with-deps встановлює браузери та потрібні системні пакети. Для одного браузера допиши chromium.',
    'npx playwright test читає playwright.config.ts, знаходить специфікації та розподіляє їх між воркерами. Ненульовий код завершення позначає крок як невдалий.',
  ],
  'Якщо застосунок потребує сервера, налаштуй webServer у конфігурації або підготуй доступне тестове середовище.',
)
exercise(
  'Отримати код',
  'Додай першим кроком actions/checkout@v6.',
  'Дефіс відкриває крок. uses з назвою дії має стояти перед налаштуванням Node.',
  workflow(),
  checkout,
  '      # TODO',
)
exercise(
  'Версія Node',
  'У setup-node вкажи версію Node 24 числом і додай кеш npm.',
  'Ключ with містить node-version та cache на одному рівні.',
  workflow(),
  setup,
  '      - uses: actions/setup-node@v6\n        # TODO',
)
exercise(
  'Відтворювані залежності',
  'Заміни npm install на команду для чистого встановлення за lock-файлом.',
  'Скористайся npm ci після setup-node.',
  workflow(),
  install,
  '      - run: npm install',
)
exercise(
  'Браузерні залежності',
  'Додай встановлення усіх браузерів разом із системними залежностями перед тестами.',
  'Наявність npm-пакета не гарантує наявності бінарних файлів браузерів.',
  workflow(),
  browsers,
  '      # TODO',
)
exercise(
  'Перший запуск',
  'Запусти всі тести командою npx playwright test після встановлення браузерів.',
  'Використай run на останньому кроці. Не додавай --headed на Linux без графічного дисплея.',
  workflow(),
  run,
  '      # TODO',
)
const matrix =
  '    strategy:\n      fail-fast: false\n      matrix:\n        browser: [chromium, firefox, webkit]'
const variable = '$' + '{{ matrix.browser }}'
const matrixSteps = [checkout, setup, install, browsers + ' ' + variable, run + ' --project=' + variable]
chapter(
  'Матриці й паралельність',
  'Розподіли навантаження між браузерами й обмеж час роботи.',
  'layers',
  'Матриця розгортає один опис job у кілька завдань із різними значеннями. Для кожного значення browser створюється окрема машина. У playwright.config.ts повинні бути однойменні projects.',
  workflow(matrixSteps, matrix),
  [
    'Змінна matrix.browser набуває одного значення для кожного запуску. Вираз у подвійних фігурних дужках з доларом обчислює GitHub Actions.',
    'fail-fast: false дозволяє решті матриці завершитися після збою однієї комбінації. timeout-minutes обмежує час усього job.',
    'Матриця — окремі машини. Прапорець --workers=1 обмежує процеси всередині однієї машини. --shard=1/3 вибирає першу третину набору.',
    'Під час розподіленого запуску розділяй облікові записи й дані. Інакше два тести можуть перезаписати спільний запис.',
  ],
  'Три браузери з чотирма воркерами можуть одночасно створити навантаження дванадцяти процесів на спільний сервер.',
)
exercise(
  'Три браузери',
  'Додай firefox та webkit після chromium у масив browser.',
  'Залиш значення у квадратних дужках у заданому порядку.',
  workflow(matrixSteps, matrix),
  '[chromium, firefox, webkit]',
  '[chromium]',
)
exercise(
  'Продовжити матрицю',
  'Заборони скасування решти комбінацій у разі помилки однієї.',
  'Параметр fail-fast належить strategy і приймає логічне значення без лапок.',
  workflow(matrixSteps, matrix),
  'fail-fast: false',
  'fail-fast: true',
)
exercise(
  'Проєкт за змінною',
  'Прибери фіксовану назву проєкту. Передай у --project вираз matrix.browser так само, як у кроці встановлення.',
  'GitHub підставляє значення до запуску команди.',
  workflow(matrixSteps, matrix),
  '--project=' + variable,
  '--project=chromium',
)
exercise(
  'Бюджет часу',
  'Обмеж час роботи e2e до 20 хвилин через timeout-minutes на рівні job.',
  'Значення в хвилинах має бути числом. Залиш strategy та steps сусідами цього параметра.',
  workflow(matrixSteps, '    timeout-minutes: 20\n' + matrix),
  '    timeout-minutes: 20',
  '    # TODO',
)
chapter(
  'Звіти й артефакти',
  'Збережи HTML-звіт, trace та діагностику невдалого запуску.',
  'box',
  'Після завершення одноразової машини її файли зникнуть. Крок upload-artifact зберігає потрібну папку в результатах запуску. Спочатку тестовий процес має створити ці файли.',
  workflow([checkout, setup, install, browsers, run + ' --reporter=html', upload]),
  [
    'Звичайний крок виконується після успіху попередніх. Умова !cancelled() дозволяє забрати звіт і після падіння. У YAML початковий ! потребує лапок.',
    'У with параметр name — назва архіву, path — джерело на диску, retention-days — скільки днів зберігати.',
    'Для trace та скриншотів окремо можна зібрати test-results/. Режим --trace retain-on-failure залишає записи проблемних тестів.',
    'У матриці додай до імені архіву браузер. Якщо в логах чи трасах є приватні дані, обмеж доступ і строк зберігання.',
  ],
  'Умову став на крок збереження. Приховування коду помилки тестового процесу дасть хибний зелений статус.',
)
const report = workflow([checkout, setup, install, browsers, run + ' --reporter=html', upload])
exercise(
  'HTML-звіт',
  'Додай до запуску тестів --reporter=html.',
  'Додай опцію після test. Далі завантажується папка playwright-report/.',
  report,
  ' --reporter=html',
  '',
)
exercise(
  'Після падіння',
  'Заміни умову success() на "!cancelled()", щоб зберегти звіт після помилки тесту.',
  'Умова if належить тому ж кроку, що й uses, і не входить у with.',
  report,
  '"!cancelled()"',
  'success()',
)
exercise(
  'Строк зберігання',
  'Зберігай артефакт 7 днів замість 30.',
  'Зміни retention-days в параметрах завантаження.',
  report,
  'retention-days: 7',
  'retention-days: 30',
)
exercise(
  'Діагностика',
  'У команді запуску після --reporter=html додай --trace retain-on-failure. Заміни шлях артефакту на test-results/ та назви його traces.',
  'Архів має забирати ту папку, в якій є траси тестів.',
  report
    .replace('--reporter=html', '--reporter=html --trace retain-on-failure')
    .replace('name: playwright-report', 'name: traces')
    .replace('path: playwright-report/', 'path: test-results/'),
  /^[\s\S]+$/,
  report,
)
chapter(
  'Розбір падінь CI',
  'Прочитай журнал, знайди першопричину й виправ pipeline.',
  'check',
  'Почни з першого кроку, який завершився з помилкою. Відокрем проблеми середовища від збою перевірки. Прочитай команду, повідомлення й код завершення. Після зміни локально повтори ту саму команду з тими ж параметрами.',
  'Error: browserType.launch\nExecutable doesn’t exist\nProcess completed with exit code 1',
  [
    'Якщо немає виконуваного файла браузера, перевір крок install та відповідність версії Playwright.',
    'Якщо не знайдено тести, перевір testDir, вираз --grep і назву --project. Для переліку запусти npx playwright test --list.',
    'Помилка очікування результату потребує перевірки локатора, стану API і trace. Повторний запуск допоможе виявити нестабільність, але не пояснює її.',
  ],
  'Це тренування з YAML за заданими умовами. Запуск реальної інфраструктури, доступ до secrets і результати зовнішніх сервісів тут не відтворюються.',
)
exercise(
  'Відсутній браузер',
  'Лог каже «Executable doesn’t exist». Виправ порядок двох останніх кроків.',
  'Виконувані файли потрібні до старту тесту.',
  workflow(),
  browsers + '\n' + run,
  run + '\n' + browsers,
)
exercise(
  'Немає проєкту',
  'У логах Project "chrome" not found. У конфігурації є тільки chromium. Виправ параметр запуску.',
  '--project посилається на name з projects, а не на торгову назву браузера.',
  workflow() + ' --project=chromium',
  '--project=chromium',
  '--project=chrome',
)
exercise(
  'Порожній архів',
  'Лог upload-artifact повідомляє «No files were found». HTML-репортер увімкнено. Виправ стандартний шлях.',
  'Стандартна папка звіту — playwright-report/.',
  report,
  'path: playwright-report/',
  'path: reports/',
)
exercise(
  'Різні звіти',
  'Три задачі завантажують однакове ім’я. Додай після playwright-report дефіс та значення matrix.browser.',
  'Для кожного браузера потрібен окремий ідентифікатор артефакту.',
  workflow(
    [...matrixSteps, upload.replace('name: playwright-report', 'name: playwright-report-' + variable)],
    matrix,
  ),
  'name: playwright-report-' + variable,
  'name: playwright-report',
)
chapter(
  'Змінні, секрети та умови CI',
  'Передай параметри в тести, закешуй залежності та налаштуй ізольований запуск.',
  'layers',
  'Той самий тест може працювати на кількох стендах. Адреса приходить зі змінної середовища, а закриті дані — зі сховища secrets. У цьому уроці редагуй лише посилання на секрети. Усі перевірки локальні.',
  workflow([checkout, setup, install, browsers, run], '    env:\n      BASE_URL: https://qa.example.test'),
  [
    'env може стосуватися workflow, job або окремого кроку. Вибирай найвужчу потрібну область. У Node.js значення доступне через process.env.BASE_URL.',
    'Умова if керує запуском job або кроку. Порівняй github.event_name з назвою події. Щоб перевірити результат іншого job, спочатку оголоси залежність needs.',
    'У setup-node параметр cache: npm зберігає кеш завантажень npm. Крок npm ci як і раніше створює чистий node_modules за lock-файлом.',
    'container визначає, де виконуються кроки job на Linux. services запускає поряд окремі сервіси, наприклад базу даних.',
  ],
  'Не вставляй справжній токен у YAML, логи чи вправи. Для pull request з форка доступ до секретів може бути обмежений.',
)
const webSteps = [checkout, setup, install, browsers, run]
exercise(
  'Адреса середовища',
  'На рівні job задай env із BASE_URL, що дорівнює https://qa.example.test.',
  'Вирівняй env з runs-on. Всередині env створи пару ключа й адреси.',
  workflow(webSteps, '    env:\n      BASE_URL: https://qa.example.test'),
  '    env:\n      BASE_URL: https://qa.example.test',
  '    # TODO',
)
const secret = '          API_TOKEN: ${{ secrets.API_TOKEN }}'
exercise(
  'Секрет одного кроку',
  'Лише в кроці запуску тестів задай API_TOKEN через однойменний секрет GitHub.',
  'Уже є env для цього кроку. Використай вираз ${{ secrets.API_TOKEN }} замість відкритого токена.',
  workflow([...webSteps.slice(0, -1), run + '\n        env:\n' + secret]),
  secret,
  '          API_TOKEN: TODO',
)
const condition = "        if: github.event_name == 'push'"
exercise(
  'Умова події',
  'Залиш останній крок тільки для push. Порівняй github.event_name з рядком у одинарних лапках.',
  'Умову розмісти на одному рівні з run усередині кроку. У PR основний запуск тестів залишиться активним.',
  workflow([...webSteps, '      - run: echo smoke\n' + condition], '', '  push:\n  pull_request:'),
  condition,
  '        # TODO',
)
exercise(
  'Кеш пакетів',
  'У setup-node активуй вбудований кеш npm. Збережи npm ci.',
  'Розмісти cache як сусідній параметр node-version усередині with.',
  workflow(webSteps),
  '          cache: npm',
  '          # TODO',
)
exercise(
  'Сервіс Redis',
  'Додай до services сервіс redis з image redis:7-alpine. Кроки job виконуються в контейнері node:24-bookworm.',
  'У контейнері job ім’я redis є адресою сервісу у спільній мережі. Поле image належить опису redis.',
  workflow(
    short,
    '    container: node:24-bookworm\n    services:\n      redis:\n        image: redis:7-alpine',
  ),
  '        image: redis:7-alpine',
  '        # TODO',
)

chapter(
  'Розклад і залежності jobs',
  'Побудуй нічний запуск і визнач порядок перевірок через needs.',
  'fork',
  'Швидкі перевірки зручно запускати на кожен pull request, а повний набір браузерів ще й за розкладом. Підготовку, перевірку типів і браузерні тести можна розділити на кілька jobs. У цьому уроці редагуємо GitHub Actions локально.',
  workflow(short, '', '  schedule:\n    - cron: "15 3 * * 1-5"'),
  [
    'Запис cron має п’ять полів у порядку хвилина, година, день місяця, місяць, день тижня. Зірочка означає всі допустимі значення. У прикладі 03:15 UTC з понеділка до п’ятниці.',
    'Рядок у лапках зберігає зірочки як текст. Діапазон 1-5 означає робочі дні тижня, 0 означає неділю. За відсутності окремого налаштування часового поясу використовуй UTC. Запуск може затриматися при навантаженні.',
    'Ключ needs на рівні job приймає ідентифікатор іншої job або список. Незалежні jobs можуть виконуватися одночасно. За замовчуванням залежна job потребує успішного завершення всіх попередників.',
    'Стан диска між окремими виконавцями не переноситься автоматично. Для файлів потрібні артефакти, для невеликого значення можна використати outputs.',
  ],
  'Workflow за розкладом має бути в основній гілці. Перевір, чи потрібні тобі також pull_request або workflow_dispatch для запуску без очікування.',
)
const scheduled = (cron) => workflow(webSteps, '', '  schedule:\n    - cron: "' + cron + '"')
exercise(
  'Щоденний запуск',
  'Задай щоденний старт о 02:30 UTC у schedule.',
  'Запиши хвилини 30, потім годину 2. Три наступні поля залиш зірочками.',
  scheduled('30 2 * * *'),
  '30 2 * * *',
  '0 0 * * *',
)
exercise(
  'Будні за UTC',
  'Запусти перевірку о 06:45 UTC з понеділка до п’ятниці. Використай діапазон днів.',
  'Зміни перші два поля та останнє. День місяця й місяць мають залишитися зірочками.',
  scheduled('45 6 * * 1-5'),
  '45 6 * * 1-5',
  '0 0 * * *',
)
const prerequisite = (id, command) =>
  '  ' +
  id +
  ':\n    runs-on: ubuntu-latest\n    steps:\n' +
  [checkout, setup, install, '      - run: ' + command].join('\n') +
  '\n'
const types = prerequisite('types', 'npm run typecheck')
const verify = prerequisite('discovery', 'npx playwright test --list')
const dependent = (jobs, needs) =>
  workflow(webSteps, '    needs: ' + needs).replace('jobs:\n', 'jobs:\n' + jobs)
exercise(
  'Спочатку перевірка типів',
  'У job e2e вкажи одну залежність від types через needs з рядковим значенням.',
  'Поле needs має такі самі відступи, як runs-on, і не входить до списку steps.',
  dependent(types, 'types'),
  '    needs: types',
  '    # TODO',
)
exercise(
  'Дві передумови запуску',
  'Нехай e2e залежить від types та discovery у вказаному порядку. Запиши список needs.',
  'Використай квадратні дужки. Відсутність залежності між types та discovery дозволяє запускати їх паралельно.',
  dependent(types + verify, '[types, discovery]'),
  '    needs: [types, discovery]',
  '    # TODO',
)
const shards = '    strategy:\n      fail-fast: false\n      matrix:\n        shard: [1, 2, 3, 4]'
const shard = '$' + '{{ matrix.shard }}'
const blob =
  '      - uses: actions/upload-artifact@v5\n        if: "!cancelled()"\n        with:\n          name: blob-report-' +
  shard +
  '\n          path: blob-report\n          retention-days: 1'
const shardSteps = [
  checkout,
  setup,
  install,
  browsers,
  run + ' --reporter=blob --shard=' + shard + '/4',
  blob,
]
const mergeCommand = '      - run: npx playwright merge-reports --reporter html ./all-blob-reports'
const merge =
  '\n  report:\n    needs: e2e\n    if: "!cancelled()"\n    runs-on: ubuntu-latest\n    steps:\n' +
  [
    checkout,
    setup,
    install,
    '      - uses: actions/download-artifact@v5\n        with:\n          path: all-blob-reports\n          pattern: blob-report-*\n          merge-multiple: true',
    mergeCommand,
  ].join('\n')
const global = (text) => workflow().replace('jobs:\n', text + '\njobs:\n')
const permissions = 'permissions:\n  contents: read'
const concurrency = 'concurrency:\n  group: tests-$' + '{{ github.ref }}\n  cancel-in-progress: true'
chapter(
  'Шарди, права та зайві запуски',
  'Розділи довгий набір між машинами й збери один звіт.',
  'layers',
  'Коли тести йдуть пів години, результат приходить запізно. Набір можна розділити на частини, або шарди, і виконати на кількох машинах. Паралельно обмеж права workflow і скасовуй запуски, які вже нікому не потрібні.',
  workflow(shardSteps, shards),
  [
    '--shard=2/4 виконує другу чверть тестів. Матриця створює окрему машину для кожного номера. Знаменник має дорівнювати кількості значень у матриці, інакше частина тестів не запуститься.',
    'Кожен шард бачить лише свої результати. Репортер blob зберігає їх у blob-report. Артефактам потрібні різні назви, тому номер шарда додають до name.',
    'Окрема job чекає на всі шарди через needs, завантажує архіви й об’єднує їх командою npx playwright merge-reports.',
    'permissions на верхньому рівні задає права токена GITHUB_TOKEN. Для тестів достатньо читання коду. concurrency об’єднує запуски у групу. З cancel-in-progress новий запуск скасовує попередній у тій самій групі.',
  ],
  'Скасування зручне для pull request. Для розгортання воно небезпечне, бо може перервати роботу посередині.',
)
exercise(
  'Мінімальні права',
  'На верхньому рівні workflow задай permissions, де contents має значення read.',
  'Блок permissions стоїть поруч з on і jobs. Усі права, яких немає в переліку, буде вимкнено.',
  global(permissions),
  permissions,
  '# TODO',
)
exercise(
  'Скасувати застарілий запуск',
  'У concurrency увімкни cancel-in-progress, щоб новий пуш скасовував попередній запуск цієї ж гілки.',
  'Ключ приймає логічне значення без лапок. Група з github.ref не дає різним гілкам скасовувати одна одну.',
  global(concurrency),
  'cancel-in-progress: true',
  '# TODO',
)
exercise(
  'Чотири машини',
  'Додай у матрицю shard значення від 1 до 4.',
  'Запиши чотири числа у квадратних дужках. Нумерація шардів починається з одиниці.',
  workflow(shardSteps, shards),
  '[1, 2, 3, 4]',
  '[1]',
)
exercise(
  'Своя частина тестів',
  'У команді запуску заміни сталий номер шарда на вираз matrix.shard. Знаменник 4 залиш.',
  'Зараз усі чотири машини виконують ту саму першу чверть. Вираз GitHub Actions пиши в подвійних фігурних дужках з доларом.',
  workflow(shardSteps, shards),
  '--shard=' + shard + '/4',
  '--shard=1/4',
)
exercise(
  'Один звіт',
  'Заверши job report. Додай останній крок, що об’єднує архіви з ./all-blob-reports у звіт html через npx playwright merge-reports.',
  'Формат передай через --reporter html, шлях до папки постав наприкінці. Умова !cancelled() дозволяє зібрати звіт і після падіння тестів.',
  workflow(shardSteps, shards) + merge,
  mergeCommand,
  '      # TODO',
)
