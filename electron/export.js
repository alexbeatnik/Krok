import { join, dirname } from 'node:path'
import { mkdir, writeFile, mkdtemp } from 'node:fs/promises'
export const exampleFiles = [
  '.github/workflows/playwright.yml',
  '.gitignore',
  'LICENSE',
  'README.md',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'server.mjs',
  'playwright.config.ts',
  'fixtures/test.ts',
  'helpers/data.ts',
  'pages/Profile.ts',
  'tests/profile.spec.ts',
  'tests/session.spec.ts',
]
export async function saveExample(folder, files) {
  const dest = await mkdtemp(join(folder, 'krok-practice-'))
  for (const name of exampleFiles) {
    await mkdir(dirname(join(dest, name)), { recursive: true })
    await writeFile(join(dest, name), files[name], { flag: 'wx' })
  }
  return dest
}
