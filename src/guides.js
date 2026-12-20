import text from './handbook.md'
import config from '../example/playwright.config.ts?source'
import fixture from '../example/fixtures/test.ts?source'
import page from '../example/pages/Profile.ts?source'
import data from '../example/helpers/data.ts?source'
import sessionSpec from '../example/tests/session.spec.ts?source'
import spec from '../example/tests/profile.spec.ts?source'
import workflow from '../example/.github/workflows/playwright.yml?source'
const sources = {
  'playwright.config.ts': config,
  'fixtures/test.ts': fixture,
  'pages/Profile.ts': page,
  'helpers/data.ts': data,
  'tests/profile.spec.ts': spec,
  'tests/session.spec.ts': sessionSpec,
  '.github/workflows/playwright.yml': workflow,
}
export const guides = text
  .split(/^# /m)
  .filter(Boolean)
  .map((entry) => {
    const [heading, ...body] = entry.trim().split('\n')
    const [track, ...words] = heading.split(' ')
    return {
      track,
      uk: true,
      title: words.join(' '),
      body: body.join('\n').replace(/\{\{([^}]+)\}\}/g, (_, name) => '\n```\n' + sources[name] + '\n```\n'),
    }
  })
