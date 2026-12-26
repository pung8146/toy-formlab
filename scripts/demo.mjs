// Capture real UI interactions, then play the frames on a fixed timeline for MP4 export.
import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
  })
  await page.goto(process.env.FORMLAB_URL || 'http://localhost:4173')
  await page.getByRole('button', { name: '기본 시점' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  const frames = []
  const capture = async (ms) => {
    await page.waitForTimeout(90)
    const png = await page.screenshot()
    frames.push([ms, png.toString('base64')])
  }
  const choose = async (role, name, ms) => {
    await page.getByRole(role, { name, exact: true }).click()
    await page.mouse.move(20, 20)
    await capture(ms)
  }
  await capture(0)
  await choose('radio', '망고', 1600)
  await choose('button', '망고 · 월넛 · 니켈', 3200)
  await page.mouse.move(480, 425)
  await page.mouse.down()
  for (let i = 1; i <= 36; i++) {
    await page.mouse.move(480 + 132 * (1 - Math.cos(i / 36 * Math.PI)) / 2, 425)
    await capture(4600 + i * 40)
  }
  await page.mouse.up()
  await choose('button', '오트밀 · 오크 · 브라스', 7000)
  await choose('button', '기본 시점', 8400)
  await choose('radio', '프레임', 9600)
  await choose('radio', '월넛', 10800)
  await choose('radio', '금속', 11900)
  await choose('button', '피콕 · 에보니 · 니켈', 13000)
  await choose('radio', '원단', 13700)
  await choose('button', '피콕 · 에보니 · 니켈', 13900)

  const result = await page.evaluate(async frames => {
    const canvas = document.createElement('canvas')
    canvas.width = innerWidth
    canvas.height = innerHeight
    const ctx = canvas.getContext('2d')
    const images = await Promise.all(frames.map(async ([ms, png]) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + png
      await image.decode()
      return { ms, image }
    }))
    const recorder = new MediaRecorder(canvas.captureStream(30), {
      mimeType: 'video/mp4;codecs=avc1.42002a', videoBitsPerSecond: 6000000,
    })
    const chunks = []
    recorder.ondataavailable = e => chunks.push(e.data)
    const stopped = new Promise(resolve => { recorder.onstop = resolve })
    recorder.start()
    const start = performance.now()
    let current = 0
    while (performance.now() - start < 15000) {
      if (images[current + 1]?.ms <= performance.now() - start) current++
      ctx.drawImage(images[current].image, 0, 0)
      await new Promise(resolve => requestAnimationFrame(resolve))
    }
    recorder.stop()
    await stopped
    const file = new Blob(chunks, { type: 'video/mp4' })
    const test = document.createElement('video')
    test.src = URL.createObjectURL(file)
    await new Promise((resolve, reject) => { test.onloadeddata = resolve; test.onerror = reject })
    const reader = new FileReader()
    reader.readAsDataURL(file)
    await new Promise(resolve => { reader.onload = resolve })
    return [test.videoWidth, test.videoHeight, test.duration, reader.result.split(',')[1]]
  }, frames)
  const [width, height, duration, output] = result
  console.log({ width, height, duration, bytes: output.length * .75 })
  if (width !== 1440 || height !== 900 || Math.abs(duration - 15) > .25) throw Error('Invalid recording')
  writeFileSync('portfolio/demo-15s.mp4', Buffer.from(output, 'base64'))
} finally {
  await browser.close()
}
