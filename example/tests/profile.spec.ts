import { test, expect } from '../fixtures/test'
import { cases } from '../helpers/data'

test.describe('Профіль', () => {
  for (const { name, email, message } of cases) {
    test(name, { tag: '@smoke' }, async ({ profile }) => {
      await profile.save(email)
      await expect(profile.status).toHaveText(message)
    })
  }
  test('показує ім’я з частково підміненої відповіді API', async ({ profile, page }) => {
    await page.route('**/api/profile', async (route) => {
      const response = await route.fetch()
      const json = await response.json()
      await route.fulfill({ response, json: { ...json, name: 'Лев' } })
    })
    const pending = page.waitForResponse('**/api/profile')
    await page.getByRole('button', { name: 'Завантажити' }).click()
    const response = await pending
    expect(response.status()).toBe(200)
    await expect(profile.status).toHaveText('Лев')
  })
})
