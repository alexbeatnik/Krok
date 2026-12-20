import { readFileSync, writeFileSync, readdirSync, copyFileSync } from 'node:fs'
import { basename } from 'node:path'
const docs = []
for (const [track, base, folder] of [
  ['ts', 'tsdocs', 'packages/documentation/copy/en'],
  ['pw', 'pwdocs', 'docs/src'],
]) {
  const root = '../../work/' + base + '/'
  for (const f of track === 'ts' ? ['LICENSE', 'LICENSE-CODE'] : ['LICENSE', 'NOTICE'])
    copyFileSync(root + f, 'app/' + track + '-' + f + '.txt')
  for (const f of readdirSync(root + folder, { recursive: true }).sort()) {
    if (
      !f.endsWith('.md') ||
      /release-notes|handbook-v1|content-mappers|-(csharp|java|python)(-|\.)|images\//.test(f)
    )
      continue
    let body = readFileSync(root + folder + '/' + f, 'utf8')
    const title =
      body.match(/^title: *["']?([^\n"']+)/m)?.[1] ||
      body.match(/^# (?:class: )?(.+)/m)?.[1] ||
      basename(f, '.md')
    body = body
      .replace(/^---[\s\S]*?\n---/, '')
      .replace(/^```(?:python|java\b|csharp|kotlin|groovy)[^\n]*\n[\s\S]*?^```\s*$/gm, '')
      .replace(/!\[.*?\]\(.*?\)/g, '')
      .replace(/^:::.*$/gm, '')
      .replace(/^import .* from ['"]@theme.*$/gm, '')
      .replace(/\n{3,}/g, '\n\n')
    docs.push({ track, title, body, f })
  }
}
writeFileSync('app/library.json', JSON.stringify(docs))
console.log(docs.length)
