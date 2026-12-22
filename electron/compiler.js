import { projectTypes, projectRuntime, moduleLoader } from './project.js'
import ts from 'typescript'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
const lib = dirname(createRequire(import.meta.url).resolve('typescript'))
const files = new Map()
const declarationsFile = join(import.meta.dirname, 'types.json')
const libs = existsSync(declarationsFile)
  ? JSON.parse(readFileSync(declarationsFile, 'utf8'))
  : Object.fromEntries(
      readdirSync(lib)
        .filter((f) => /^lib\.es.*\.d\.ts$/.test(f))
        .map((f) => [f, readFileSync(join(lib, f), 'utf8')]),
    )
for (const [name, source] of Object.entries(libs)) files.set('/' + name, ts.ScriptSnapshot.fromString(source))
let version = 0,
  names = []
const service = ts.createLanguageService({
  getScriptFileNames: () => [...names, '/api.d.ts', '/lib.es2022.d.ts'],
  getScriptVersion: (f) => (f.startsWith('/lib.') ? '0' : String(version)),
  getScriptSnapshot: (f) => files.get(f),
  getCurrentDirectory: () => '/',
  getCompilationSettings: () => ({
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Node10,
    strict: true,
    skipLibCheck: true,
    noResolve: true,
    types: [],
    moduleDetection: ts.ModuleDetectionKind.Force,
  }),
  getDefaultLibFileName: () => '/lib.es2022.d.ts',
  fileExists: (f) => files.has(f),
  readFile: (f) => files.get(f)?.getText(0, files.get(f).getLength()),
  readDirectory: () => [],
})
const declarations = `
interface Keyboard {press(key:string):Promise<void>}
interface Find {
 getByRole(role:string, options?:{name?:string,exact?:boolean}):Loc
 getByText(text:string, options?:{exact?:boolean}):Loc
 getByLabel(text:string, options?:{exact?:boolean}):Loc
 getByPlaceholder(text:string):Loc
 getByTitle(text:string):Loc
 getByAltText(text:string):Loc
 getByTestId(id:string):Loc
 locator(css:string):Loc
}
interface Loc extends Find {
 first():Loc; last():Loc; nth(index:number):Loc; and(other:Loc):Loc; or(other:Loc):Loc; filter(o:{has?:Loc,hasNot?:Loc,hasText?:string,hasNotText?:string,visible?:boolean}):Loc
 dragTo(target:Loc):Promise<void>;click():Promise<void>;dblclick():Promise<void>;fill(text:string):Promise<void>;clear():Promise<void>
 press(key:string):Promise<void>;focus():Promise<void>;hover():Promise<void>;selectOption(value:string):Promise<string[]>
 check():Promise<void>;uncheck():Promise<void>;isChecked():Promise<boolean>;isVisible():Promise<boolean>
 count():Promise<number>;innerText():Promise<string>;inputValue():Promise<string>;getAttribute(key:string):Promise<string|null>
 allTextContents():Promise<string[]>
 setInputFiles(name:"demo.csv" | []):Promise<void>
}
interface Checks {
 toHaveScreenshot(name:"paid.png"):Promise<void>
 not:Checks;toHaveCount(n:number):Promise<void>;toHaveText(text:string):Promise<void>;toContainText(text:string):Promise<void>
 toHaveValue(s:string):Promise<void>;toHaveAttribute(name:string,value:string):Promise<void>
 toBeVisible():Promise<void>;toBeHidden():Promise<void>;toBeEnabled():Promise<void>;toBeDisabled():Promise<void>
 toBeChecked():Promise<void>;toBeFocused():Promise<void>
 toHaveAccessibleName(name:string):Promise<void>;toHaveAccessibleDescription(text:string):Promise<void>
}
declare const page:Find & {keyboard:Keyboard}
declare function expect(l:Loc):Checks
`
export function compile(code, pw) {
  version++
  const multi = typeof code === 'object'
  names.forEach((f) => files.delete(f))
  const entries = multi ? Object.entries(code) : [['lesson.ts', code]]
  names = entries.map(([name]) => '/' + name)
  for (const [name, source] of entries) files.set('/' + name, ts.ScriptSnapshot.fromString(source))
  files.set(
    '/api.d.ts',
    ts.ScriptSnapshot.fromString(
      'declare const console:{log(...args:unknown[]):void};' +
        (multi ? declarations.split('declare const page')[0] + projectTypes : pw ? declarations : ''),
    ),
  )
  for (const filename of names) {
    const diag = [...service.getSyntacticDiagnostics(filename), ...service.getSemanticDiagnostics(filename)]
    if (diag.length) {
      const d = diag[0],
        p = d.file.getLineAndCharacterOfPosition(d.start)
      const coach = {
        2322: 'Значення не відповідає оголошеному типу. Перевір лапки й тип після двокрапки.',
        2304: 'Такого імені немає. Перевір регістр, оголошення й область видимості.',
        2339: 'Перевір назву властивості та тип значення ліворуч від крапки.',
        2355: 'Функція має повернути результат. Додай return перед обчисленим виразом.',
        2366: 'Перевір, чи всі шляхи функції повертають значення.',
        2345: 'Тип аргументу не підходить до параметра. Перевір порядок і типи.',
        2554: 'Перевір кількість аргументів у дужках.',
        2588: 'Значення const не можна перепризначити. Для змінної, яка змінюється, використай let.',
        1005: 'Перевір дужки, лапки й розділові знаки.',
        1109: 'На цьому місці потрібне значення або вираз.',
        7006: 'Вкажи тип параметра після двокрапки.',
        1064: 'Асинхронна функція має повертати Promise<T>.',
      }
      throw Error(
        (multi ? filename.slice(1) + ' · ' : '') +
          'Рядок ' +
          (p.line + 1) +
          ', позиція ' +
          (p.character + 1) +
          ' · TS' +
          d.code +
          '\n' +
          (coach[d.code] || 'Перевір цей рядок і попередній. У довіднику є розбір помилок.') +
          '\n' +
          ts.flattenDiagnosticMessageText(d.messageText, '\n'),
      )
    }
  }
  if (multi) {
    // The exercise schema defines a fixed TS entry point. No filesystem lookup.
    const config = Object.hasOwn(code, 'playwright.config.ts')
    const loader = pw
      ? projectRuntime
      : moduleLoader(config ? 'if(name==="@playwright/test")return {defineConfig: x => x}' : '')
    return (
      loader +
      entries
        .map(
          ([name, src]) =>
            'modules[' +
            JSON.stringify('./' + name.slice(0, -3)) +
            ']=function(exports,require){\n' +
            ts.transpileModule(src, {
              compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
            }).outputText +
            '\n};',
        )
        .join('\n') +
      (pw
        ? '\nawait start();'
        : config
          ? '\nconst config = require("./playwright.config").default;'
          : '\nconst {solve}=require("./main");')
    )
  }
  return service.getEmitOutput('/lesson.ts').outputFiles[0].text.replace(/^export \{\};/gm, '')
}
