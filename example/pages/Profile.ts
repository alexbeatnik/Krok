import type { Page } from '@playwright/test'
export class Profile {
  constructor(readonly page: Page) {}
  get status() {
    return this.page.getByRole('status')
  }
  async open() {
    await this.page.goto('/profile')
  }
  async save(email: string) {
    await this.page.getByLabel('Пошта').fill(email)
    await this.page.getByRole('button', { name: 'Зберегти' }).click()
  }
}
