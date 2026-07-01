const { defineConfig } = require('@playwright/test')

// Electron e2e: tests launch the BUILT app directly via Playwright's _electron
// API (no browser projects / no `playwright install` needed). Run the build
// first — `npm run test:e2e` does that for you.
module.exports = defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1, // one Electron instance at a time
  timeout: 30000,
  expect: { timeout: 8000 },
  retries: 0,
  reporter: [['list']]
})
