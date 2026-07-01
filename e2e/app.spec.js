const { test, expect, _electron: electron } = require('@playwright/test')
const path = require('path')

// Launch the built Electron app once for the whole file.
let app
let page

test.beforeAll(async () => {
  const env = { ...process.env }
  delete env.ELECTRON_RENDERER_URL // force production (loadFile) mode

  app = await electron.launch({
    args: [path.join(__dirname, '..'), '--no-sandbox'],
    env
  })
  page = await app.firstWindow()
  await page.waitForLoadState('domcontentloaded')
  // wait for React to mount
  await page.locator('.brand').waitFor({ state: 'visible' })
})

test.afterAll(async () => {
  await app?.close()
})

test('main process is alive and a single window opened', async () => {
  const isReady = await app.evaluate(async ({ app }) => app.isReady())
  expect(isReady).toBe(true)
  expect(app.windows().length).toBe(1)
})

test('window loads with NovaTerminal branding', async () => {
  await expect(page.locator('.brand')).toContainText('NovaTerminal')
})

test('starts with one shell tab and a mounted terminal', async () => {
  await expect(page.locator('.tab')).toHaveCount(1)
  await expect(page.locator('.tab').first()).toContainText('shell')
  await expect(page.locator('.xterm')).toBeVisible()
})

test('can open a second tab and close it', async () => {
  await page.locator('.tab-add').click()
  await page.locator('.dropdown-menu li', { hasText: 'New shell' }).click()
  await expect(page.locator('.tab')).toHaveCount(2)

  await page.locator('.tab').nth(1).locator('.tab-close').click()
  await expect(page.locator('.tab')).toHaveCount(1)
})

test('the new-tab menu offers a Claude tab per account', async () => {
  await page.locator('.tab-add').click()
  await expect(page.locator('.dropdown-menu li', { hasText: 'Claude · Personal' })).toBeVisible()
  await expect(page.locator('.dropdown-menu li', { hasText: 'Claude · Work' })).toBeVisible()
  await page.locator('.dropdown-backdrop').click() // dismiss
})

test('CRT toggle adds/removes the overlay', async () => {
  const crt = page.locator('.ctl', { hasText: 'CRT' })
  await crt.click()
  await expect(page.locator('.crt-overlay')).toHaveCount(1)
  await crt.click()
  await expect(page.locator('.crt-overlay')).toHaveCount(0)
})

test('Trail toggle flips its active state', async () => {
  const trail = page.locator('.ctl', { hasText: 'Trail' })
  const wasOn = (await trail.getAttribute('class')).includes('on')
  await trail.click()
  const nowOn = (await trail.getAttribute('class')).includes('on')
  expect(nowOn).toBe(!wasOn)
})

test('background button cycles the image', async () => {
  const bgBtn = page.locator('.controls .ctl').first()
  const before = await page.locator('.bg-media').getAttribute('src')
  await bgBtn.click()
  const after = await page.locator('.bg-media').getAttribute('src')
  expect(after).not.toBe(before)
})

test('typing into the terminal does not crash the app', async () => {
  await page.locator('.xterm').click()
  await page.keyboard.type('echo nova-e2e\n')
  await page.waitForTimeout(500)
  // app and window are still healthy
  await expect(page.locator('.brand')).toContainText('NovaTerminal')
  expect(app.windows().length).toBe(1)
})
