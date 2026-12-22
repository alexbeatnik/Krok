import { yaml } from '@codemirror/lang-yaml'
import { dailyGoals, speeds } from '../electron/preferences.js'
import { loadProgress } from './state.js'
import { sql, SQLite } from '@codemirror/lang-sql'
import { StreamLanguage } from '@codemirror/language'
import { shell } from '@codemirror/legacy-modes/mode/shell'
import { Database } from 'lucide'
import { basicSetup } from 'codemirror'
import { EditorView, keymap } from '@codemirror/view'
import { Prec } from '@codemirror/state'
import { indentWithTab } from '@codemirror/commands'
import { javascript } from '@codemirror/lang-javascript'
import { oneDark } from '@codemirror/theme-one-dark'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import {
  Terminal,
  BookOpen,
  ChartNoAxesColumn,
  Flame,
  Sun,
  Moon,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  ChevronDown,
  Check,
  Search,
  Package,
  Braces,
  GitBranch,
  CaseSensitive,
  List,
  Repeat,
  Layers,
  PanelsTopLeft,
  Target,
  CircleCheck,
  Play,
  RotateCcw,
  Lightbulb,
  CodeXml,
  X,
  Pencil,
  GraduationCap,
  LibraryBig,
  NotebookText,
  Monitor,
  Maximize2,
  Minimize2,
  RefreshCw,
  Settings2,
  Clock3,
  BookMarked,
  Compass,
  Trophy,
  CheckCheck,
  ShieldCheck,
} from 'lucide'
import { courses, tasks } from '../electron/course/index.js'
import { guides } from './guides.js'
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
const main = $('#main'),
  top = $('#top'),
  dialog = $('#dialog')
const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const icon = (nodes, size = 19) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
  nodes
    .map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('') +
  '</svg>'
const art = {
  box: Package,
  function: Braces,
  fork: GitBranch,
  text: CaseSensitive,
  list: List,
  loop: Repeat,
  layers: Layers,
  browser: PanelsTopLeft,
  target: Target,
  check: CircleCheck,
}
const label = { ts: 'TypeScript', pw: 'Playwright', sql: 'SQL', git: 'Git', ci: 'CI' }
const badge = (t) =>
  t === 'ci'
    ? '<b class="ci">' + icon(Repeat, 17) + '</b>'
    : t === 'sql'
      ? '<b class="sql">' + icon(Database, 18) + '</b>'
      : t === 'git'
        ? '<b class="git">' + icon(GitBranch, 17) + '</b>'
        : t === 'ts'
          ? '<b class="ts">TS</b>'
          : '<svg width="23" height="22" viewBox="0 0 28 26" aria-hidden="true"><g transform="rotate(14 8 12)"><path d="M1 5h15v7Q16 21 8 23 1 20 1 12" fill="#e55b51"/><path d="M4 10h2m3 0h2m-6 7q3-4 6 0" fill="none" stroke="white" stroke-width="1.8"/></g><g transform="rotate(-14 19 11)"><path d="M11 3h16v9q0 8-8 10-8-2-8-10" fill="#32a952"/><path d="M14 9h3m4 0h3m-9 4q4 6 8 0" fill="none" stroke="white" stroke-width="1.8"/></g></svg>'
const day = (n = 0) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toLocaleDateString('sv-SE')
}
const s = loadProgress(tasks, courses)
const save = () => localStorage.setItem('krok1', JSON.stringify(s))
const done = (l) => l.tasks.filter((t) => s.done[t.id]).length
const total = (t) => courses[t].flatMap((l) => l.tasks)
const num = (i) => String(i).padStart(2, '0')
const countDay = (i) => s.days[day(i)]?.length || 0
const streak = () => {
  let i = countDay(0) ? 0 : 1,
    n = 0
  while (countDay(i++)) n++
  return n
}
const decl = (n, a, b, c) =>
  n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c
const exercises = (n) => n + ' ' + decl(n, 'вправа', 'вправи', 'вправ')
const lessonLink = (t) => '#/task/' + t.id
const btn = (id, content, cls = '', name = '') =>
  '<button id="' +
  id +
  '" class="' +
  cls +
  '" ' +
  (name ? 'aria-label="' + name + '" title="' + name + '"' : '') +
  '>' +
  content +
  '</button>'
const on = (id, fn) => {
  const el = $('#' + id)
  if (el) el.onclick = fn
}
const bar = (n, max) => '<div class="bar"><i style="width:' + (100 * n) / max + '%"></i></div>'
let activeFile,
  projectCode,
  view,
  task,
  busy = false,
  observer,
  docList,
  refOpen = false,
  labError = '',
  lastResult,
  returnScroll = 0
const theme = () => (document.documentElement.dataset.theme = s.theme)
theme()
function header(page) {
  const n = streak()
  top.innerHTML =
    '<a class="logo" href="#/"><i>' +
    icon(Terminal, 23) +
    '</i>Крок</a><nav>' +
    [
      ['home', GraduationCap, 'Навчання'],
      ['ref', BookOpen, 'Довідник'],
      ['progress', ChartNoAxesColumn, 'Мій прогрес'],
    ]
      .map(
        ([id, img, text]) =>
          '<a class="' +
          (page === id ? 'active' : '') +
          '" href="#/' +
          (id === 'home' ? '' : id) +
          '">' +
          icon(img) +
          text +
          '</a>',
      )
      .join('') +
    '</nav><aside><span class="streak" title="Дні практики поспіль">' +
    icon(Flame, 20) +
    n +
    ' ' +
    decl(n, 'день', 'дні', 'днів') +
    '</span>' +
    btn('theme', icon(s.theme === 'light' ? Moon : Sun, 21), 'square', 'Змінити тему') +
    '</aside>'
  top.className = window.krok.mac ? 'mac' : ''
  on('theme', () => {
    s.theme = s.theme === 'light' ? 'dark' : 'light'
    save()
    theme()
    header(page)
    if (task) editor()
  })
}
function closeDialog() {
  dialog.close()
}
dialog.onclose = () => {
  refOpen = false
  syncLab()
}
function modal(html, wide = false) {
  dialog.className = wide ? 'wide' : ''
  dialog.innerHTML = btn('close', icon(X), 'square', 'Закрити') + html
  refOpen = true
  window.krok.lab(null)
  dialog.showModal()
  on('close', closeDialog)
}
function goal() {
  const n = countDay(0),
    today = new Date()
  return (
    '<div class="goal panel"><div class="line"><h2>Ціль на день</h2>' +
    btn('editGoal', icon(Pencil, 16), 'square', 'Змінити ціль') +
    '</div><div class="goalbody"><div class="ring" style="--deg:' +
    Math.min(360, (n * 360) / s.goal) +
    'deg">' +
    icon(Target, 30) +
    '</div><div><strong>' +
    n +
    ' <small>/ ' +
    s.goal +
    '</small></strong><p>' +
    (n >= s.goal ? 'Ціль виконано!' : 'Виконано сьогодні') +
    '</p></div></div><div class="week">' +
    Array.from({ length: 7 }, (_, i) => {
      const idx = ((today.getDay() + 6) % 7) - i,
        dayCount = idx < 0 ? 0 : countDay(idx)
      return (
        '<span class="' +
        (idx === 0 ? 'today ' : '') +
        (dayCount ? 'hit' : '') +
        '" title="' +
        exercises(dayCount) +
        '"><i>' +
        (dayCount ? icon(Check, 14) : '') +
        '</i>' +
        ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'][i] +
        '</span>'
      )
    }).join('') +
    '</div></div>'
  )
}
function editGoal() {
  modal(
    '<h2>Ціль на день</h2><p>Скільки різних вправ хочеш виконувати щодня?</p><div class="options">' +
      dailyGoals
        .map(
          (n) =>
            '<button class="' +
            (n === s.goal ? 'primary' : 'outline') +
            '" data-n="' +
            n +
            '">' +
            n +
            '</button>',
        )
        .join('') +
      '</div>',
  )
  $$('[data-n]').forEach(
    (b) =>
      (b.onclick = () => {
        s.goal = +b.dataset.n
        save()
        closeDialog()
        render()
      }),
  )
}
function home() {
  const tr = s.track,
    list = courses[tr],
    all = total(tr),
    n = all.filter((t) => s.done[t.id]).length
  const prev = tasks.get(s.last[tr]),
    next = (prev && !s.done[prev.id] ? prev : all.find((t) => !s.done[t.id])) || prev || all[0]
  const l = list[next.lesson]
  main.innerHTML =
    '<section class="dashboard"><div class="overview"><div class="hero"><div class="heroCopy"><div class="eyebrow">' +
    badge(tr) +
    label[tr] +
    '<i></i>Урок ' +
    num(l.index + 1) +
    '</div><h1>' +
    l.title +
    '</h1><p>' +
    l.caption +
    '</p><a class="primary" href="' +
    lessonLink(next) +
    '">' +
    (n === all.length ? 'Повторити' : prev || n ? 'Продовжити' : 'Почати урок') +
    icon(ArrowRight, 18) +
    '</a></div><img src="studio.svg" alt=""></div>' +
    goal() +
    '</div><div class="line heading"><h2>Програма курсу</h2><label class="search">' +
    icon(Search, 18) +
    '<input type="search" placeholder="Знайти урок" aria-label="Знайти урок"></label></div><div class="line tracks"><div class="switch">' +
    Object.keys(courses)
      .map(
        (t) =>
          '<button data-track="' +
          t +
          '" aria-pressed="' +
          (t === tr) +
          '">' +
          badge(t) +
          label[t] +
          '<small>' +
          courses[t].length +
          '</small></button>',
      )
      .join('') +
    '</div><span class="muted">' +
    icon(CircleCheck, 17) +
    ' Виконано ' +
    n +
    ' із ' +
    all.length +
    ' вправ' +
    '</span></div><div class="cards"></div></section>'
  function cards(q = '') {
    q = q.toLowerCase().trim()
    $('.cards').innerHTML =
      list
        .filter((l) =>
          [l.title, l.caption, l.example, ...l.tasks.flatMap((t) => [t.title, t.goal, t.solution])]
            .join(' ')
            .toLowerCase()
            .includes(q),
        )
        .map((l) => {
          const completed = done(l),
            t =
              l.tasks.find(
                (t) => q && (t.title + ' ' + t.goal + ' ' + t.solution).toLowerCase().includes(q),
              ) ||
              l.tasks.find((t) => !s.done[t.id]) ||
              l.tasks[0]
          return (
            '<a class="panel card color' +
            (l.index % 6) +
            '" href="' +
            lessonLink(t) +
            '"><div class="line"><div class="sticker">' +
            icon(art[l.art], 25) +
            '</div><span class="meta">Урок ' +
            num(l.index + 1) +
            '</span><i>' +
            icon(completed === l.tasks.length ? CircleCheck : ArrowUpRight, 20) +
            '</i></div><h3>' +
            l.title +
            '</h3><p>' +
            l.caption +
            '</p><div class="foot">' +
            bar(completed, l.tasks.length) +
            '<span>' +
            completed +
            ' / ' +
            l.tasks.length +
            '</span></div></a>'
          )
        })
        .join('') || '<p class="empty">Уроків не знайдено. Спробуй інше слово або вибери інший курс.</p>'
  }
  cards()
  $('.search input').oninput = (e) => cards(e.target.value)
  $$('[data-track]').forEach(
    (b) =>
      (b.onclick = () => {
        s.track = b.dataset.track
        save()
        home()
      }),
  )
  on('editGoal', editGoal)
}
function progress() {
  const n = Object.keys(s.done).length
  main.innerHTML =
    '<section class="dashboard progress"><h1>Мій прогрес</h1><div class="overview"><div class="panel stats"><h2>' +
    icon(Trophy, 25) +
    ' Виконано ' +
    n +
    ' ' +
    decl(n, 'вправу', 'вправи', 'вправ') +
    '</h2>' +
    Object.keys(courses)
      .map((t) => {
        const a = total(t),
          d = a.filter((x) => s.done[x.id]).length
        return (
          '<div class="line">' +
          badge(t) +
          label[t] +
          '<b>' +
          d +
          ' / ' +
          a.length +
          '</b></div>' +
          bar(d, a.length)
        )
      })
      .join('') +
    '</div>' +
    goal() +
    '</div><h2>Останні вправи</h2><div class="recent">' +
    Object.keys(s.drafts)
      .sort((a, b) => s.drafts[b].time - s.drafts[a].time)
      .filter((id) => tasks.has(id))
      .map((id) => {
        const t = tasks.get(id)
        return (
          '<a class="panel line" href="' +
          lessonLink(t) +
          '">' +
          badge(t.track) +
          '<b>' +
          t.title +
          '</b><span>' +
          (s.done[id] ? 'Виконано' : 'Чернетка') +
          '</span>' +
          icon(ChevronRight) +
          '</a>'
        )
      })
      .join('') +
    '</div></section>'
  if (!n && !Object.keys(s.drafts).length)
    $('.recent').innerHTML =
      '<p>Тут з’являться твої розв’язки та чернетки.</p><a href="#/" class="primary">До уроків ' +
      icon(ArrowRight) +
      '</a>'
  on('editGoal', editGoal)
}
function getCode() {
  return task.files ? { ...projectCode } : view.state.doc.toString()
}
function switchFile(name) {
  activeFile = name
  $$('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.file === activeFile))
  editor()
}
function editor() {
  view?.destroy()
  $('#code').innerHTML = ''
  view = new EditorView({
    parent: $('#code'),
    doc: task.files ? projectCode[activeFile] : (s.drafts[task.id]?.code ?? task.starter),
    extensions: [
      basicSetup,
      task.track === 'ci'
        ? yaml()
        : task.track === 'sql'
          ? sql({ dialect: SQLite })
          : task.track === 'git' && ['README.md', '.gitignore'].includes(activeFile)
            ? []
            : task.track === 'git'
              ? StreamLanguage.define(shell)
              : javascript({ typescript: true }),
      // basicSetup binds Mod-Enter to a blank line. Here it only runs the code, see the document handler.
      Prec.highest(keymap.of(['Mod-Enter', 'Ctrl-Enter'].map((key) => ({ key, run: () => true })))),
      keymap.of([indentWithTab]),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': 'Код вправи', spellcheck: 'false' }),
      ...(s.theme === 'dark' ? [oneDark] : []),
      EditorView.updateListener.of((u) => {
        if (!u.docChanged) return
        if (task.files) projectCode[activeFile] = u.state.doc.toString()
        s.drafts[task.id] = { time: Date.now(), code: task.files ? projectCode : u.state.doc.toString() }
        save()
        if (!busy) {
          lastResult = null
          output()
          scheduleLint()
        }
      }),
    ],
  })
}
let lintTimer
function scheduleLint() {
  clearTimeout(lintTimer)
  if (!['ts', 'pw'].includes(task.track)) return
  const t = task,
    source = getCode()
  lintTimer = setTimeout(async () => {
    if (busy || task !== t || lastResult) return
    const result = await window.krok.run(t.id, source, 'lint', 0).catch(() => null)
    if (
      result?.error &&
      !lastResult &&
      !busy &&
      task === t &&
      JSON.stringify(source) === JSON.stringify(getCode())
    )
      output(result)
  }, 650)
}
function setCode(code) {
  if (task.files) {
    projectCode = { ...code }
    s.drafts[task.id] = { time: Date.now(), code: projectCode }
    save()
    switchFile(Object.keys(projectCode)[0])
    lastResult = null
    output()
    return
  }
  if (!busy) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } })
}
function syncLab(first = false) {
  const el = $('#viewport')
  if (!el || refOpen || !task?.site) return
  const { x, y, width, height } = el.getBoundingClientRect()
  window.krok.lab({ x, y, width, height }, first === true ? task.id : null).catch((e) => {
    labError = e.message
    output({ error: labError })
  })
}
function steps(l) {
  return l.tasks
    .map(
      (t, i) =>
        '<a class="' +
        (t === task ? 'selected ' : '') +
        (s.done[t.id] ? 'passed' : '') +
        '" href="' +
        lessonLink(t) +
        '" title="' +
        t.title +
        '" aria-label="Вправа ' +
        (i + 1) +
        '">' +
        (s.done[t.id] ? icon(Check, 15) : i + 1) +
        '</a>',
    )
    .join('')
}
function lesson() {
  const t = task,
    l = courses[t.track][t.lesson],
    pw = !!t.site
  activeFile = null
  if (t.files) {
    projectCode = { ...(s.drafts[t.id]?.code || t.files) }
    activeFile = Object.keys(projectCode)[0]
  }
  s.track = t.track
  s.last[t.track] = t.id
  save()
  main.innerHTML =
    '<div class="workbar"><a href="#/" class="back" aria-label="До уроків">' +
    icon(ArrowLeft) +
    '</a>' +
    badge(t.track) +
    '<button id="list">' +
    l.title +
    ' ' +
    icon(ChevronDown, 16) +
    '</button><div class="steps">' +
    steps(l) +
    '</div>' +
    btn('lookup', icon(BookOpen, 17) + 'Довідка', 'outline') +
    '</div><section class="workspace ' +
    (pw ? 'pw' : '') +
    '"><article class="panel instructions"><div class="scroll"><div class="meta">Вправа ' +
    (t.index + 1) +
    ' із ' +
    l.tasks.length +
    '</div><h1>' +
    t.title +
    '</h1><p class="intro">' +
    esc(l.intro) +
    '</p><div class="assignment"><b>' +
    icon(Target, 18) +
    ' Завдання</b><p>' +
    esc(t.goal) +
    '</p></div>' +
    (l.schema
      ? '<h3>' + (t.track === 'sql' ? 'Таблиці' : 'Початковий стан') + '</h3><pre>' + esc(l.schema) + '</pre>'
      : '') +
    '<h3>' +
    icon(NotebookText, 19) +
    ' Як це працює</h3><pre>' +
    esc(l.example) +
    '</pre><ol>' +
    l.steps.map((x) => '<li>' + esc(x) + '</li>').join('') +
    '</ol><div class="tip"><b>Зверни увагу</b><p>' +
    esc(l.pitfall) +
    '</p></div>' +
    (!t.tests
      ? ''
      : '<h3>Приклади перевірки</h3>' +
        t.tests
          .slice(0, 2)
          .map(([e, v]) => '<pre>' + esc(e) + ' → ' + esc(JSON.stringify(v)) + '</pre>')
          .join('')) +
    '<h3>Розбір завдання</h3><p>' +
    esc(t.why) +
    '</p></div><div class="support">' +
    btn('hint', icon(Lightbulb, 17) + 'Підказка', 'outline') +
    btn('show', icon(CodeXml, 17) + 'Розв’язок', 'outline') +
    '</div></article><section class="panel coding"><div class="file">' +
    badge(pw ? 'ts' : t.track) +
    (t.track === 'ci'
      ? 'playwright.yml'
      : t.track === 'git'
        ? 'Термінал'
        : t.track === 'sql'
          ? 'query.sql'
          : t.files
            ? 'Проєкт'
            : pw
              ? 'practice.spec.ts'
              : 'practice.ts') +
    '<small>Автозбереження</small>' +
    btn('restart', icon(RotateCcw, 16), 'square', 'Початковий код') +
    '</div>' +
    (t.files
      ? '<div class="tabs">' +
        Object.keys(t.files)
          .map(
            (f) =>
              '<button data-file="' +
              f +
              '" class="' +
              (activeFile === f ? 'active' : '') +
              '">' +
              f +
              '</button>',
          )
          .join('') +
        '</div>'
      : '') +
    '<div id="code"></div><div class="actions">' +
    btn('run', icon(Play, 16) + 'Запустити', 'outline', 'Запустити') +
    btn('check', icon(CheckCheck, 18) + 'Перевірити', 'primary', 'Перевірити') +
    '</div><section class="console"><div class="consoleHead">' +
    icon(Terminal, 17) +
    ' Консоль</div><div id="result" aria-live="polite"></div></section></section>' +
    (pw
      ? '<section class="panel browser"><div class="file">' +
        icon(Monitor, 18) +
        ' ' +
        {
          shop: 'Зерно',
          orders: 'Відправлення',
          board: 'Мої справи',
          desk: 'Desk · API',
          studio: 'Кабінет',
          booking: 'Переговорна',
          profile: 'Мій профіль',
        }[t.site] +
        btn('resetSite', icon(RefreshCw, 16), 'square', 'Оновити сайт') +
        '</div><div id="viewport"></div><div class="speed">' +
        icon(Clock3, 16) +
        '<select aria-label="Швидкість дій" id="speed">' +
        speeds.map(([ms, name]) => '<option value="' + ms + '">' + name + '</option>').join('') +
        '</select></div><div id="live">Сайт готовий до роботи</div></section>'
      : '') +
    '</section>'
  $$('.tabs button').forEach((b) => (b.onclick = () => switchFile(b.dataset.file)))
  editor()
  lastResult = null
  output()
  if (pw) {
    $('#speed').value = s.speed
    $('#speed').onchange = (e) => {
      s.speed = +e.target.value
      save()
    }
    observer = new ResizeObserver(() => syncLab())
    observer.observe($('#viewport'))
    syncLab(true)
    on('resetSite', () => {
      if (!busy) syncLab(true)
    })
  }
  on('list', () => {
    modal(
      '<h2>' +
        l.title +
        '</h2><div class="recent">' +
        l.tasks
          .map(
            (x, i) =>
              '<a class="panel line" href="' +
              lessonLink(x) +
              '">' +
              num(i + 1) +
              ' ' +
              x.title +
              icon(s.done[x.id] ? CircleCheck : ChevronRight) +
              '</a>',
          )
          .join('') +
        '</div>',
    )
    $$('dialog a').forEach((a) => (a.onclick = closeDialog))
  })
  on('lookup', () => {
    modal('<div id="ref"></div>', true)
    reference()
  })
  on('restart', () => {
    modal(
      '<h2>Почати спочатку?</h2><p>Поточну чернетку буде замінено початковим кодом у всіх файлах вправи.</p>' +
        btn('yes', 'Відновити код', 'primary'),
    )
    on('yes', () => {
      setCode(t.files || t.starter)
      closeDialog()
    })
  })
  on('hint', () => {
    modal(
      '<h2>Підказка</h2><p>' +
        esc(t.why) +
        '</p><details><summary>Ще один крок</summary><pre>' +
        esc(
          !t.tests && !pw
            ? l.example
            : t.files
              ? Object.values(t.answers)[0]
              : pw
                ? t.plan[0].line
                : t.tests[0][0] + ' → ' + JSON.stringify(t.tests[0][1]),
        ) +
        '</pre><p>' +
        esc(l.pitfall) +
        '</p></details>',
    )
  })
  on('show', () => {
    modal(
      '<h2>Можливий розв’язок</h2><pre>' +
        (t.answers
          ? Object.entries(t.answers)
              .map(([f, c]) => '// ' + f + '\n' + esc(c))
              .join('\n\n')
          : esc(t.solution)) +
        '</pre><p>' +
        esc(t.why) +
        '</p>' +
        (t.plan ? '<ol>' + t.plan.map((p) => '<li>' + esc(p.explain) + '</li>').join('') + '</ol>' : '') +
        btn('insert', 'Вставити в редактор', 'primary'),
    )
    on('insert', () => {
      setCode(t.answers || t.solution)
      closeDialog()
    })
  })
  on('run', () => execute(false))
  on('check', () => execute(true))
}
function output(r = lastResult) {
  if (!$('#result')) return
  const box = $('#result')
  if (!r) {
    box.innerHTML =
      '<span class="muted">Запусти код, щоб побачити результат. Для зарахування натисни «Перевірити».</span>'
    return
  }
  let html = ''
  if (r.busy) html = '<b class="running">Виконую код…</b>'
  else if (r.ok) {
    const a = total(task.track),
      next = a[a.indexOf(task) + 1]
    html =
      '<div class="line success">' +
      icon(CircleCheck) +
      ' Усе правильно!<a class="primary" href="' +
      (next ? lessonLink(next) : '#/progress') +
      '">' +
      (next ? 'Далі' : 'До прогресу') +
      icon(ArrowRight, 15) +
      '</a></div>'
  } else if (r.error) {
    const tip = /strict mode/.test(r.error)
      ? 'Локатор знайшов кілька елементів. Уточни назву або позицію.'
      : /Timeout|timed out|expect\(/i.test(r.error)
        ? 'Перевір локатор і стан сторінки. Звір назву, регістр і послідовність дій.'
        : /not defined/.test(r.error)
          ? 'Перевір, чи існує змінна або функція із завдання.'
          : ''
    html =
      '<div class="bad"><b>Не вдалося виконати</b><p>' +
      esc(tip) +
      '</p><pre>' +
      esc(r.error) +
      '</pre></div>'
  } else html = r.check ? '<b class="bad">Є розбіжності. Перевір кроки нижче.</b>' : '<b>Код виконано</b>'
  if (r.table)
    html +=
      '<table><thead><tr>' +
      r.table.columns.map((c) => '<th>' + esc(c) + '</th>').join('') +
      '</tr></thead><tbody>' +
      r.table.rows
        .map((row) => '<tr>' + row.map((x) => '<td>' + esc(x ?? 'NULL') + '</td>').join('') + '</tr>')
        .join('') +
      '</tbody></table>'
  if (r.logs?.length) html += '<pre>' + esc(r.logs.join('\n')) + '</pre>'
  if (r.steps?.length) html += '<pre>' + esc(r.steps.join('\n')) + '</pre>'
  for (const row of r.rows || [])
    html +=
      '<div class="resultRow ' +
      (!r.check ? '' : row.ok ? 'good' : 'bad') +
      '">' +
      (r.check ? icon(row.ok ? Check : X, 16) : '') +
      '<div>' +
      esc(row.label) +
      (row.got != null
        ? ' → ' + esc(row.got) + (r.check && !row.ok ? '<br>Очікується ' + esc(row.want) : '')
        : '') +
      '</div></div>'
  box.innerHTML = html
  box.scrollTop = 0
}
async function execute(check) {
  if (!task || busy || refOpen) return
  clearTimeout(lintTimer)
  const t = task,
    code = getCode()
  busy = true
  s.drafts[t.id] = { code, time: Date.now() }
  save()
  $$('.workspace button,.workbar button,#theme').forEach((b) => (b.disabled = true))
  output({ busy: true })
  let r
  try {
    r = await window.krok.run(t.id, code, check, s.speed)
  } catch (e) {
    r = { error: e.message }
  }
  busy = false
  $$('.workspace button,.workbar button,#theme').forEach((b) => (b.disabled = false))
  if (task !== t || JSON.stringify(getCode()) !== JSON.stringify(code)) {
    // Back navigation can open another exercise while the browser is still busy with this one.
    if (task !== t) syncLab(true)
    if (task) output()
    return
  }
  r.check = check
  if (r.ok) {
    s.done[t.id] = Date.now()
    const today = (s.days[day()] ??= [])
    if (!today.includes(t.id)) today.push(t.id)
    save()
    $('.steps').innerHTML = steps(courses[t.track][t.lesson])
    header('home')
  }
  lastResult = r
  output()
  if ($('#live'))
    $('#live').textContent = r.error
      ? 'Виконання зупинено'
      : 'Виконано дій і перевірок · ' + (r.steps?.length || 0)
}
window.krok.step((text) => {
  if ($('#live')) $('#live').textContent = text
})
document.addEventListener('keydown', (e) => {
  if (task && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    execute(e.shiftKey)
  }
})
document.addEventListener('click', (e) => {
  if (busy && e.target.closest('a')) e.preventDefault()
})
async function reference() {
  const ref = $('#ref')
  ref.innerHTML =
    '<div class="refHead"><h2>Довідник</h2><label class="search">' +
    icon(Search, 17) +
    '<input type="search" aria-label="Пошук у довіднику" placeholder="Метод, тема або помилка"></label><select aria-label="Розділ"><option value="">Усі теми</option><option value="uk">Українською</option><option value="ts">TypeScript</option><option value="pw">Playwright</option><option value="git">Git</option><option value="sql">SQL</option><option value="ci">CI</option></select></div><div class="library"><div class="toc"></div><article class="reader"></article></div>'
  if (!docList) {
    const en = await fetch('library.json').then((r) => r.json())
    const uk = Object.values(courses)
      .flat()
      .map((l) => ({
        track: l.track,
        uk: true,
        title: l.title,
        body: [
          l.intro,
          '```ts\n' + l.example + '\n```',
          ...l.steps,
          l.pitfall,
          ...l.tasks.map(
            (t) =>
              '## ' +
              t.title +
              '\n' +
              t.goal +
              '\n\n' +
              t.why +
              '\n\n```ts\n' +
              (t.answers
                ? Object.entries(t.answers)
                    .map(([file, src]) => '// ' + file + '\n' + src)
                    .join('\n\n')
                : t.solution) +
              '\n```',
          ),
        ].join('\n\n'),
      }))
    docList = [...guides, ...uk, ...en].map((d) => ({ ...d, query: (d.title + ' ' + d.body).toLowerCase() }))
  }
  const q = ref.querySelector('input'),
    sel = ref.querySelector('select'),
    toc = ref.querySelector('.toc'),
    reader = ref.querySelector('.reader')
  function read(d, b) {
    toc.querySelector('.active')?.classList.remove('active')
    b?.classList.add('active')
    reader.innerHTML = d
      ? '<div class="meta">' +
        label[d.track] +
        ' · ' +
        (d.uk ? 'Українською' : 'Microsoft · English') +
        '</div><h1>' +
        esc(d.title) +
        '</h1>' +
        DOMPurify.sanitize(marked.parse(d.body), {
          FORBID_TAGS: ['img', 'iframe', 'form', 'input', 'style', 'video', 'audio', 'button'],
          FORBID_ATTR: ['style', 'id', 'name', 'srcset'],
        })
      : '<p>Нічого не знайдено. Спробуй коротший запит.</p>'
    if (d === guides[0] || d?.title === guides[0].title) {
      reader
        .querySelector('h1')
        .insertAdjacentHTML(
          'afterend',
          btn('example', 'Зберегти проєкт', 'primary') + '<p id="saved" role="status"></p>',
        )
      on('example', async () => {
        const target = reader.querySelector('#saved')
        try {
          const dest = await window.krok.example()
          if (dest) target.textContent = 'Збережено у ' + dest
        } catch (e) {
          target.textContent = 'Не вдалося зберегти проєкт. ' + e.message
        }
      })
    }
    reader.querySelectorAll('a').forEach((a) => {
      const href = a.getAttribute('href')?.split('#')[0].split('/').at(-1)
      const dest =
        href &&
        docList.find(
          (d) => d.f?.split('/').at(-1) === href || d.f?.split('/').at(-1) === href.replace('.md', '-js.md'),
        )
      a.removeAttribute('href')
      if (dest) {
        a.href = '#'
        a.onclick = (e) => {
          e.preventDefault()
          read(dest)
        }
      }
    })
    reader.scrollTop = 0
    const v = q.value.trim()
    if (v && d && !d.title.toLowerCase().includes(v.toLowerCase())) {
      const it = document.createTreeWalker(reader, NodeFilter.SHOW_TEXT)
      while (it.nextNode()) {
        const node = it.currentNode,
          i = node.data.toLowerCase().indexOf(v.toLowerCase())
        if (i === -1) continue
        const range = document.createRange()
        range.setStart(node, i)
        range.setEnd(node, i + v.length)
        const mark = document.createElement('mark')
        range.surroundContents(mark)
        reader.scrollTop = mark.getBoundingClientRect().top - reader.getBoundingClientRect().top - 80
        break
      }
    }
  }
  function filter() {
    const v = q.value.trim().toLowerCase()
    const found = docList
      .filter(
        (d) => (!sel.value || (sel.value === 'uk' ? d.uk : d.track === sel.value)) && d.query.includes(v),
      )
      .sort((a, b) => Number(b.title.toLowerCase().includes(v)) - Number(a.title.toLowerCase().includes(v)))
    toc.innerHTML =
      '<small>' +
      found.length +
      ' ' +
      decl(found.length, 'матеріал', 'матеріали', 'матеріалів') +
      '</small>' +
      found
        .map(
          (d, i) =>
            '<button data-doc="' +
            i +
            '">' +
            badge(d.track) +
            '<span>' +
            esc(d.title) +
            '</span><small>' +
            (d.uk ? 'UA' : 'EN') +
            '</small></button>',
        )
        .join('')
    toc.querySelectorAll('button').forEach((b) => (b.onclick = () => read(found[b.dataset.doc], b)))
    read(found[0], toc.querySelector('button'))
  }
  let pendingSearch
  q.oninput = () => {
    clearTimeout(pendingSearch)
    pendingSearch = setTimeout(filter, 200)
  }
  sel.onchange = filter
  filter()
}
function render() {
  try {
    renderPage()
  } catch (e) {
    console.error(e)
    observer?.disconnect()
    window.krok.lab(null)
    main.innerHTML =
      '<section class="dashboard"><h2>Не вдалося відкрити екран</h2><p>Повернися до навчання. Твої збережені чернетки залишаться на цьому комп’ютері.</p><a href="#/" class="primary">До уроків</a></section>'
  }
}
function renderPage() {
  observer?.disconnect()
  window.krok.lab(null)
  view?.destroy()
  view = null
  if (dialog.open) closeDialog()
  const [, page, id] = location.hash.split('/')
  task = page === 'task' ? tasks.get(id) : null
  document.body.classList.toggle('fixed', !!task || page === 'ref')
  main.className = task ? 'lesson' : ''
  header(page === 'ref' || page === 'progress' ? page : 'home')
  if (task) lesson()
  else if (page === 'ref') {
    main.innerHTML = '<div id="ref" class="dashboard"></div>'
    reference()
  } else if (page === 'progress') progress()
  else home()
  window.scrollTo(0, task || page ? 0 : returnScroll)
}
window.addEventListener('hashchange', render)
document.addEventListener('click', (e) => {
  if ($('.cards') && e.target.closest('a')) returnScroll = window.scrollY
})
render()
