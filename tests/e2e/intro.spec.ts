import { expect, test, type Page } from '@playwright/test'

const enter = (page: Page) => page.getByRole('button', { name: '구성해 보기' })

test('a first visit opens on the intro and entering reveals the editor', async ({ page }) => {
  await page.goto('/')
  await expect(enter(page)).toBeVisible()
  const panel = page.getByRole('complementary', { name: '구성 편집' })
  await expect(panel).toHaveAttribute('inert', '')
  await enter(page).click()
  await expect(page.getByRole('heading', { name: 'Lounge Chair', exact: true })).toBeFocused()
  await expect(page.getByRole('button', { name: '기본 시점' }).first()).toBeVisible({ timeout: 30_000 })
  await expect(enter(page)).toHaveCount(0)
  await expect(panel).not.toHaveAttribute('inert')
  await page.getByRole('radio', { name: '망고' }).check()
  await expect(page.getByTestId('summary')).toContainText('망고')
})

test('a reload in the same tab skips the intro', async ({ page }) => {
  await page.goto('/')
  await enter(page).click()
  await page.reload()
  await expect(page.getByRole('radio', { name: '피콕' })).toBeVisible()
  await expect(enter(page)).toHaveCount(0)
})

test('a shared link goes straight to the editor', async ({ page }) => {
  await page.goto('/#v=1&p=chair-01&fabric=plum&frame=oak&hardware=brass')
  await expect(enter(page)).toHaveCount(0)
  await expect(page.getByRole('radio', { name: '피콕' })).toBeVisible()
})
