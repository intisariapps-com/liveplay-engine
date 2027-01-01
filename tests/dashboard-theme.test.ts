import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {readDashboardTheme, saveDashboardTheme} from '../apps/dashboard/dashboard-theme.ts'

test('Dashboard theme restores only a valid local preference and falls back to light', () => {
  const read = (value: string | null) => readDashboardTheme({getItem: () => value})
  assert.equal(read('dark'), 'dark')
  assert.equal(read('light'), 'light')
  assert.equal(read('unknown'), 'light')
  assert.equal(read(null), 'light')
  assert.equal(readDashboardTheme({getItem: () => { throw new Error('storage blocked') }}), 'light')
})

test('Dashboard theme saves preference without throwing when browser storage is unavailable', () => {
  const values = new Map<string, string>()
  const storage = {setItem: (key: string, value: string) => values.set(key, value)}
  assert.equal(saveDashboardTheme('dark', storage), true)
  assert.equal(values.get('liveplay:dashboard-theme'), 'dark')
  assert.equal(saveDashboardTheme('light', {setItem: () => { throw new Error('storage blocked') }}), false)
})

test('Dashboard provides a global settings tab and theme is scoped away from game/preview', () => {
  const index = readFileSync('apps/dashboard/index.tsx', 'utf8')
  const settings = readFileSync('apps/dashboard/app-settings.tsx', 'utf8')
  const css = readFileSync('apps/dashboard/theme.css', 'utf8')
  const bankIo = readFileSync('apps/dashboard/components/sanjung-bank-io.tsx', 'utf8')
  assert.match(settings, /Pengaturan Aplikasi/)
  assert.match(index, /<AppSettingsPanel active=\{tab === 'settings'\}/)
  assert.match(css, /:root\[data-liveplay-theme="dark"\]/)
  assert.match(css, /:root\[data-liveplay-theme="dark"\] body/)
  assert.doesNotMatch(css, /:root\[data-liveplay-theme="dark"\][^{]*\.preview-stage iframe/)
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.sidebar-nav/)
  assert.match(bankIo, /className="sanjung-category-picker"/)
  assert.match(bankIo, /className="sanjung-import-controls"/)
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.sanjung-import-controls/)
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.coin-banner-top strong/)
})
