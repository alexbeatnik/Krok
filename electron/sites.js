import { readFileSync } from 'node:fs'

// Only bundled training pages can be loaded. Desk is served separately over HTTP.
const pages = ['shop', 'profile', 'board', 'orders', 'studio', 'booking']
export const sites = Object.fromEntries(
  pages.map((name) => [name, readFileSync(new URL('./sites/' + name + '.html', import.meta.url), 'utf8')]),
)
