import { expect, test } from '@playwright/test'

test('one material, a full look, then a custom save and share', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  const summary = page.getByTestId('summary')
  const look = page.getByRole('button', { name: '망고 · 월넛 · 니켈' })
  await page.getByRole('radio', { name: '망고' }).check()
  await expect(summary).toHaveText('망고 · 에보니 · 니켈')
  await expect(page.locator('[aria-pressed=true]')).toHaveCount(0)
  await look.click()
  await expect(look).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('radio', { name: '금속' }).check()
  await page.getByRole('radio', { name: '브라스' }).check()
  await expect(look).toHaveAttribute('aria-pressed', 'false')
  const custom = '망고 · 월넛 · 브라스'
  await expect(summary).toHaveText(custom)
  const save = page.getByRole('button', { name: '구성 저장' })
  await save.click()
  await page.getByLabel('이름').fill('서재')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('listitem')).toContainText(custom)
  await page.keyboard.press('Escape')
  await expect(save).toBeFocused()
  await page.getByRole('button', { name: '링크 복사' }).click()
  await expect(page.getByRole('status')).toContainText('복사')
  const url = await page.evaluate(() => navigator.clipboard.readText())
  expect(url).toMatch(/#v=1&p=chair-01&fabric=mango&frame=walnut&hardware=brass$/)
  await page.getByRole('button', { name: '구성 초기화' }).click()
  await page.getByRole('button', { name: '초기화 확인' }).click()
  await page.getByRole('button', { name: '저장 목록' }).click()
  await expect(page.getByRole('listitem')).toContainText('서재')
  await page.goto(url)
  await expect(summary).toHaveText(custom)
})

test('legacy v1 storage and links survive slow loading and rapid edits', async ({ page }) => {
  await page.addInitScript(() => {
    const config = { product: 'chair-01', fabric: 'oat', frame: 'oak', hardware: 'brass' }
    localStorage.setItem('formlab:chair:v1', JSON.stringify({
      version: 1, presets: [{ id: 'old', name: '이전', createdAt: '2026-11-01', config }],
    }))
  })
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route('**/chair.glb', async route => { await gate; await route.continue() })
  await page.goto('/#v=1&p=chair-01&fabric=ink&frame=oak&hardware=nickel')
  await expect(page.getByTestId('summary')).toHaveText('잉크 · 오크 · 니켈')
  await expect(page.locator('img[src*="poster"]')).toHaveCount(0)
  await page.getByRole('button', { name: '저장 목록' }).click()
  await page.getByRole('button', { name: '이전 불러오기' }).click()
  await expect(page.getByTestId('summary')).toHaveText('오트밀 · 오크 · 브라스')
  for (const name of ['플럼', '세이지', '망고']) await page.getByRole('radio', { name }).check()
  release()
  await page.getByRole('button', { name: '기본 시점' }).waitFor()
  await expect(page.getByTestId('summary')).toHaveText('망고 · 오크 · 브라스')
  const last = await page.locator('canvas').screenshot()
  await page.getByRole('radio', { name: '잉크' }).check()
  await expect.poll(async () => last.equals(await page.locator('canvas').screenshot())).toBe(false)
  await page.getByRole('radio', { name: '망고' }).check()
  await expect.poll(async () => last.equals(await page.locator('canvas').screenshot())).toBe(true)
})

test('material and preset edits preserve a rotated zoomed camera', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: '시점 조절' }).click()
  await page.getByRole('button', { name: '왼쪽으로 회전' }).click()
  await page.getByRole('button', { name: '확대' }).click()
  await page.mouse.move(0, 0)
  const shot = () => page.locator('canvas').screenshot()
  const adjusted = await shot()
  await page.getByRole('radio', { name: '망고' }).check()
  await page.getByRole('button', { name: '오트밀 · 오크 · 브라스' }).click()
  await expect.poll(async () => adjusted.equals(await shot())).toBe(false)
  await page.getByRole('button', { name: '피콕 · 에보니 · 니켈' }).click()
  await expect.poll(async () => adjusted.equals(await shot())).toBe(true)
  await page.getByRole('button', { name: '기본 시점' }).click()
  await expect.poll(async () => adjusted.equals(await shot())).toBe(false)
})

for (const [width, height] of [[1440, 900], [1280, 720], [768, 1024], [390, 844], [360, 740]]) {
  test(`controls fit at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.getByRole('button', { name: '기본 시점' }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => {
      const controls = [...document.querySelectorAll<HTMLElement>('button, input')].filter(el => el.offsetWidth)
      return controls.filter(el => {
        const { x, y, width, height } = el.getBoundingClientRect()
        const hit = document.elementFromPoint(x + width / 2, y + height / 2)
        return width < 44 || height < 44 || x < 0 || x + width > innerWidth ||
          y < 0 || y + height > innerHeight || !el.contains(hit)
      }).map(el => el.outerHTML.slice(0, 110))
    })).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}

test.describe('mobile editor', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('touch opens looks, large view and non-drag camera controls', async ({ page }) => {
    await page.goto('/')
    const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap()
    await tap('추천 조합')
    await tap('망고 · 월넛 · 니켈')
    await expect(page.getByTestId('summary')).toHaveText('망고 · 월넛 · 니켈')
    await tap('소재 편집')
    await expect(page.getByRole('radio', { name: '망고' })).toBeChecked()
    await tap('크게 보기')
    await expect(page.getByRole('complementary')).toBeHidden()
    await tap('시점 조절')
    for (const name of ['정면', '확대', '위로 기울이기', '오른쪽으로 회전']) await tap(name)
    await tap('기본 시점')
    await tap('소재 편집')
    await expect(page.getByRole('radio', { name: '망고' })).toBeChecked()
  })

  test('touch drags orbit the model and scroll only inside a short editor', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.getByRole('button', { name: '기본 시점' }).waitFor()
    const cdp = await page.context().newCDPSession(page)
    const swipe = async (x: number, y: number, dx: number, dy: number) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      for (let i = 1; i <= 5; i++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove', touchPoints: [{ x: x + i * dx, y: y + i * dy }],
        })
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    const scroll = () => page.locator('[data-recommend]').evaluate(el => el.scrollTop)
    const shot = () => page.locator('canvas').screenshot()
    const before = await shot()
    await swipe(135, 155, 15, 0)
    await expect.poll(async () => before.equals(await shot())).toBe(false)
    expect(await scroll()).toBe(0)
    const rotated = await shot()
    await swipe(150, 430, 0, -21)
    await expect.poll(scroll).toBeGreaterThan(0)
    expect(rotated.equals(await shot())).toBe(true)
  })
})
