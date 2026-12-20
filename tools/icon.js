import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const dir = '../../work/icon.iconset'
mkdirSync(dir, { recursive: true })
for (const n of [16, 32, 128, 256, 512])
  for (const m of [1, 2]) {
    const png = new Resvg(readFileSync('build/logo.svg'), { fitTo: { mode: 'width', value: n * m } })
      .render()
      .asPng()
    writeFileSync(dir + '/icon_' + n + 'x' + n + (m === 2 ? '@2x' : '') + '.png', png)
  }
