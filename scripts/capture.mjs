import { chromium } from '@playwright/test'
import sharp from 'sharp'

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const portfolio = process.argv.includes('--portfolio')
const url = process.env.FORMLAB_URL || 'http://localhost:4173'
try {
  for (const [width, height, name] of [
    [portfolio ? 1600 : 1440, portfolio ? 1000 : 900, 'desktop'], [390, 844, 'mobile'], [1280, 720], [768, 1024],
    [360, 740], [844, 390], [320, 568],
  ]) {
    if (portfolio && !name) continue
    const page = await browser.newPage({
      viewport: { width, height }, deviceScaleFactor: portfolio ? 2 : 1,
      hasTouch: width < 900, isMobile: width < 900, reducedMotion: 'reduce',
    })
    await page.goto(url)
    await page.getByRole('button', { name: '기본 시점', exact: true }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    const shot = async (state) => {
      await page.waitForTimeout(500)
      const buffer = await page.screenshot()
      if (portfolio) {
        await sharp(buffer).png().toFile('portfolio/screen-' + state + '.png')
      } else {
        await sharp(buffer).resize({ width: Math.min(width, 1080) }).toFile('test-results/' + state + '.png')
      }
    }
    await shot(name || width)
    console.log(width, await page.evaluate(() => {
      const editor = document.querySelector('[data-recommend]')
      const stage = document.querySelector('[data-stage-view]')
      return [stage.clientHeight, editor.scrollHeight - editor.clientHeight,
        document.querySelector('footer').clientHeight, document.documentElement.scrollWidth - innerWidth]
    }))
    if (name === 'mobile') {
      await page.getByRole('button', { name: '추천 조합' }).tap()
      await shot('mobile-presets')
      await page.getByRole('button', { name: '망고 · 월넛 · 니켈' }).tap()
      await page.getByRole('button', { name: '크게 보기' }).tap()
      await shot('mobile-large')
    }
    if (name === 'desktop' && !portfolio) {
      for (const label of ['오트밀', '잉크']) {
        await page.getByRole('radio', { name: label }).check()
        await shot(label)
      }
      for (const label of ['정면', '측면', '상단']) {
        await page.getByRole('button', { name: label }).click()
        await shot(label)
      }
    }
    await page.close()
  }
} finally {
  await browser.close()
}
