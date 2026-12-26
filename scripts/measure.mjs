import { chromium } from '@playwright/test'
import { gzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'chromium' })
try {
  for (let run = 0; run < 3; run++) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 80, downloadThroughput: 1250000, uploadThroughput: 1250000,
    })
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        if (document.querySelector('[name=option]')) window.formReady ??= performance.now()
        if (document.querySelector('[aria-label="기본 시점"]')) {
          window.interactive = performance.now()
          observer.disconnect()
        }
      })
      observer.observe(document, { childList: true, subtree: true })
    })
    await page.goto(process.env.FORMLAB_URL || 'http://localhost:4173')
    await page.waitForFunction(() => window.interactive)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForLoadState('networkidle')
    const stats = await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      const extension = gl.getExtension('WEBGL_debug_renderer_info')
      const resources = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
      return {
        gpu: extension && gl.getParameter(extension.UNMASKED_RENDERER_WEBGL),
        form: Math.round(window.formReady), viewer: Math.round(window.interactive),
        assets: resources.filter(r => r.name.startsWith(location.origin)).map(r => [new URL(r.name).pathname, r.encodedBodySize || r.decodedBodySize]),
      }
    })
    const files = stats.assets.map(([path, bytes]) =>
      /\.(js|css)$/.test(path) ? gzipSync(readFileSync('dist' + path)).length : bytes)
    console.log(stats.gpu, stats.form, stats.viewer, Math.round(files.reduce((a, b) => a + b, 0) / 1024), 'KiB')
    if (!run) console.log(stats.assets)
    await page.close()
  }
} finally {
  await browser.close()
}
