import { test, expect } from '@playwright/test'

test('переносить навчальну сесію в окремий контекст', async ({ browser, page, baseURL }) => {
  await page.goto('/session')
  await expect(page.getByRole('status')).toHaveText('Гість')
  await page.getByRole('button', { name: 'Увійти' }).click()
  await expect(page.getByRole('status')).toHaveText('Тестувальник')

  const state = await page.context().storageState()
  const restored = await browser.newContext({ baseURL, storageState: state })
  try {
    const second = await restored.newPage()
    await second.goto('/session')
    await expect(second.getByRole('status')).toHaveText('Тестувальник')
    await second.evaluate(() => localStorage.removeItem('role'))
    await second.reload()
    await expect(second.getByRole('status')).toHaveText('Гість')
    await page.reload()
    await expect(page.getByRole('status')).toHaveText('Тестувальник')
  } finally {
    await restored.close()
  }
})
