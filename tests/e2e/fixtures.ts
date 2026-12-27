import { test as base, type BrowserContext } from '@playwright/test'

export { expect, type Page } from '@playwright/test'

// Most specs exercise the configurator, so they start as a visitor who has already passed the intro.
export const skipIntro = (context: BrowserContext) =>
  context.addInitScript(() => {
    try {
      sessionStorage.setItem('formlab:intro-seen', '1')
    } catch {
      // storage blocked: the spec sees the intro
    }
  })

export const test = base.extend({
  context: async ({ context }, provide) => {
    await skipIntro(context)
    await provide(context)
  },
})
