// Run against the local Vite server. Render off the application's own camera and lights.
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  page.on('pageerror', console.error)
  await page.addInitScript(() => {
    const devtools = window.__THREE_DEVTOOLS__ = new EventTarget()
    devtools.addEventListener('observe', ({ detail: gl }) => {
      if (!gl.info) return
      const render = gl.render.bind(gl)
      gl.render = (scene, camera) => {
        if (scene.getObjectByName('SheenChair_fabric')) window.studio = { scene, camera, gl }
        render(scene, camera)
      }
    })
  })
  await page.goto(process.env.FORMLAB_URL || 'http://localhost:5278')
  await page.waitForFunction(() => window.studio, null, { timeout: 15000 })
  await page.waitForTimeout(450)

  async function render(width, height, zoom = 1, x = .5, y = .5) {
    const data = await page.evaluate(({ width, height, zoom, x, y }) => {
      const { scene, camera, gl } = window.studio
      const shot = camera.clone()
      const size = height * zoom
      shot.setViewOffset(size, size, x * size - width / 2, y * size - height / 2, width, height)
      gl.setSize(width, height, false)
      gl.render(scene, shot)
      return gl.domElement.toDataURL()
    }, { width, height, zoom, x, y })
    return sharp(Buffer.from(data.split(',')[1], 'base64'))
  }
  if (process.argv.includes('--proof')) {
    await (await render(900, 900)).png().toFile('test-results/studio.png')
  } else {
    const dir = 'public/assets/chair/'
    const select = async (fabric, frame = 'ebony', hardware = 'nickel') => {
      await page.evaluate(async hash => {
        location.hash = hash
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      }, `v=1&p=chair-01&fabric=${fabric}&frame=${frame}&hardware=${hardware}`)
    }
    await (await render(2160, 810)).jpeg({ quality: 78 }).toFile(dir + 'poster.jpg')
    await (await render(1200, 632, 1.12)).jpeg({ quality: 88 }).toFile(dir + 'og.jpg')
    for (const [fabric, frame, hardware] of [['peacock', 'ebony', 'nickel'], ['mango', 'walnut', 'nickel'], ['oat', 'oak', 'brass']]) {
      await select(fabric, frame, hardware)
      await (await render(600, 600, 1.22)).resize(252).webp({ quality: 80 }).toFile(dir + 'chair-' + fabric + '.webp')
      if (fabric !== 'mango') {
        await (await render(1600, 1000, 1.12)).jpeg({ quality: 93 }).toFile('portfolio/thumbnail-' + fabric + '.jpg')
      }
    }
    const crop = async (id, x, y, size) => {
      const detail = await render(560, 448, 900 / size, x / 900, y / 900)
      await detail.resize(280).webp({ quality: 86 }).toFile(dir + id + '.webp')
    }
    for (const fabric of ['peacock', 'mango', 'oat', 'sage', 'plum', 'ink']) {
      await select(fabric)
      await crop(fabric, 418, 230, 108)
    }
    for (const frame of ['ebony', 'walnut', 'oak']) {
      await select('peacock', frame)
      await crop(frame, 570, 624, 21)
    }
    for (const hardware of ['nickel', 'brass', 'black']) {
      await select('peacock', 'ebony', hardware)
      await crop(hardware, 563.5, 561, 8.4)
    }
  }
} finally {
  await browser.close()
}
