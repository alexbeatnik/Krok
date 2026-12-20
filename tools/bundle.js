import { exampleFiles } from '../electron/export.js'
import { writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { mkdirSync, copyFileSync } from 'node:fs'
mkdirSync('app/fonts', { recursive: true })
for (const font of ['onest', 'unbounded', 'jetbrains-mono']) {
  const p = 'node_modules/@fontsource-variable/' + font + '/'
  for (const range of ['latin', 'cyrillic'])
    copyFileSync(
      p + 'files/' + font + '-' + range + '-wght-normal.woff2',
      'app/fonts/' + font + '-' + range + '.woff2',
    )
  copyFileSync(p + 'LICENSE', 'app/fonts/' + font + '.txt')
}
const sourcePlugin = {
  name: 'source',
  setup(b) {
    b.onResolve({ filter: /\?source$/ }, (args) => ({
      path: resolve(args.resolveDir, args.path.slice(0, -7)),
      namespace: 'source',
    }))
    b.onLoad({ filter: /.*/, namespace: 'source' }, (args) => ({
      contents: readFileSync(args.path, 'utf8'),
      loader: 'text',
    }))
  },
}
await build({
  plugins: [sourcePlugin],
  loader: { '.md': 'text' },
  entryPoints: ['src/ui.js'],
  bundle: true,
  minify: true,
  outfile: 'app/ui.js',
  target: 'chrome130',
  legalComments: 'eof',
})

writeFileSync(
  'electron/example.json',
  JSON.stringify(Object.fromEntries(exampleFiles.map((f) => [f, readFileSync('example/' + f, 'utf8')]))),
)
// electron-builder omits declaration files from production node_modules.
import { readdirSync } from 'node:fs'
const lib = 'node_modules/typescript/lib'
const declarations = Object.fromEntries(
  readdirSync(lib)
    .filter((f) => /^lib\.es.*\.d\.ts$/.test(f))
    .map((f) => [f, readFileSync(lib + '/' + f, 'utf8')]),
)
if (!declarations['lib.es5.d.ts'] || !declarations['lib.es2022.d.ts'])
  throw Error('Не знайдено стандартні типи TypeScript')
writeFileSync('electron/types.json', JSON.stringify(declarations))
