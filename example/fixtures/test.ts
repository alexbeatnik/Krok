import { test as base } from '@playwright/test'
import { Profile } from '../pages/Profile'
export const test = base.extend<{ profile: Profile }>({
  profile: async ({ page }, use) => {
    const profile = new Profile(page)
    await profile.open()
    await use(profile)
  },
})
export { expect } from '@playwright/test'
