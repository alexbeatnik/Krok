import { extractFile } from '@electron/asar'
import { readFileSync } from 'node:fs'
import { exampleFiles } from '../electron/export.js'
import assert from 'node:assert/strict'
const archive = process.argv[2] || 'dist/mac-arm64/Крок.app/Contents/Resources/app.asar'
const json = (f) => JSON.parse(extractFile(archive, f).toString())
const types = json('electron/types.json')
assert.ok(types['lib.es5.d.ts'].includes('interface String'))
assert.ok(types['lib.es2022.d.ts'])
const examples = json('electron/example.json')
for (const file of exampleFiles) assert.equal(examples[file], readFileSync('example/' + file, 'utf8'))
assert.ok(json('app/library.json').length > 200)
console.log('Пакет містить стандартні типи, повний приклад і бібліотеку.')
