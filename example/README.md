# Практикум Playwright

Це самостійний навчальний проєкт курсу «Крок». Він запускає сайт на 127.0.0.1:4186 та перевіряє його через стандартний Playwright Test. Для команд потрібні Node.js 24 і npm.

```bash
npm ci
npx playwright install
npm run typecheck
npx playwright test
npx playwright show-report
```

Для одного браузера виконай `npx playwright test --project=chromium`. Для покрокової діагностики додай `--debug`. Команда `npx playwright test --project=chromium --trace on` записує трасу. Сайт автоматично запускається й зупиняється з тестами.

У каталозі tests лежать параметризовані перевірки та приклад route.fetch. Об’єкт сторінки міститься в pages, підготовка в fixtures, а тестові дані в helpers. Приклад workflow з .github/workflows розраховано на розміщення цієї папки як кореня окремого репозиторію.

Copyright 2026 Олексій Поляков. Apache License 2.0.

У tests/session.spec.ts є вправа на storageState і два незалежні контексти. Сторінка /session зберігає лише синтетичну роль у localStorage. Вилучи передачу storageState у browser.newContext, запусти `npx playwright test session.spec.ts --project=chromium` і знайди першу невдалу перевірку. Віднови параметр і переконайся, що очищення другої сесії не змінює першу.
