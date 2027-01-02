import assert from 'node:assert/strict'
import test from 'node:test'
import {listGames} from '../games/registry.ts'
import {
  buildReleaseManifest,
  formatReleaseFolderName,
  formatSetupFolderName,
  formatReleaseTimestamp,
  formatVersionReadme,
  planOldReleasesCleanup,
  shortGameCode
} from '../packaging/release-meta.ts'

test('registry games expose semver version strings for dashboard and release folders', () => {
  const games = listGames()
  const warung = games.find(g => g.gameId === 'warung-bakso')
  const panjat = games.find(g => g.gameId === 'panjat-pinang')
  assert.ok(warung?.version && /^\d+\.\d+\.\d+/.test(warung.version))
  assert.ok(panjat?.version && /^\d+\.\d+\.\d+/.test(panjat.version))
})

test('formatReleaseTimestamp produces local YYYYMMDD-HHmm and optional seconds', () => {
  const d = new Date(2026, 11, 27, 9, 5, 42)
  assert.equal(formatReleaseTimestamp(d), '20261227-0905')
  assert.equal(formatReleaseTimestamp(d, true), '20261227-090542')
})

test('shortGameCode maps known games and falls back cleanly for new games', () => {
  assert.equal(shortGameCode('warung-bakso'), 'wb')
  assert.equal(shortGameCode('panjat-pinang'), 'pp')
  assert.equal(shortGameCode('kafe-kopi-nusantara'), 'kkn')
  assert.equal(shortGameCode('balap'), 'balap')
})

test('formatReleaseFolderName embeds dashboard version, per-game versions, and timestamp', () => {
  const name = formatReleaseFolderName({
    engineVersion: '0.9.0-beta.7.5',
    games: [
      {gameId: 'warung-bakso', title: 'Warung Bakso Nusantara', version: '4.1.0'},
      {gameId: 'panjat-pinang', title: 'Panjat Pinang 3D', version: '3.1.0'}
    ],
    date: new Date(2026, 11, 27, 13, 45, 8)
  })
  assert.equal(name, 'LivePlay-v0.9.0-beta.7.5__wb-v4.1.0_pp-v3.1.0__20261227-1345')

  const labeled = formatReleaseFolderName({
    engineVersion: '0.9.0-beta.7.5',
    games: [{gameId: 'warung-bakso', title: 'Warung Bakso Nusantara', version: '4.1.0'}],
    date: new Date(2026, 11, 27, 13, 45, 8),
    includeSeconds: true,
    label: 'UAT Live!'
  })
  assert.equal(labeled, 'LivePlay-v0.9.0-beta.7.5__wb-v4.1.0__20261227-134508__uat-live')
})

test('formatSetupFolderName produces a compact folder name for public Setup builds', () => {
  const name = formatSetupFolderName({
    engineVersion: '0.9.0-beta.7.43',
    date: new Date(2027, 0, 2, 11, 45, 9)
  })
  assert.equal(name, 'Setup-v0.9.0-beta.7.43_20270102-1145')
  const labeled = formatSetupFolderName({
    engineVersion: '0.9.0-beta.7.43',
    date: new Date(2027, 0, 2, 11, 45, 9),
    includeSeconds: true,
    label: 'RC 1'
  })
  assert.equal(labeled, 'Setup-v0.9.0-beta.7.43_20270102-114509_rc-1')
  const devName = formatSetupFolderName({
    engineVersion: '0.9.0-beta.7.43',
    date: new Date(2027, 0, 2, 11, 45, 9),
    dev: true
  })
  assert.equal(devName, 'SetupDev-v0.9.0-beta.7.43_20270102-1145')
})

test('buildReleaseManifest and formatVersionReadme include dashboard and game versions', () => {
  const manifest = buildReleaseManifest({
    folderName: 'LivePlay-v0.9.0-beta.7.5__wb-v4.1.0_pp-v3.1.0__20261227-1345',
    engineVersion: '0.9.0-beta.7.5',
    games: [
      {gameId: 'warung-bakso', title: 'Warung Bakso Nusantara', version: '4.1.0'},
      {gameId: 'panjat-pinang', title: 'Panjat Pinang 3D', version: '3.1.0'}
    ],
    gitCommit: '502afa8',
    branch: 'main',
    builtAt: '2026-12-27T06:45:00.000Z',
    nodeVersion: 'v24.13.0',
    platform: 'win32',
    arch: 'x64'
  })
  assert.equal(manifest.dashboardVersion, '0.9.0-beta.7.5')
  assert.equal(manifest.games.length, 2)
  assert.equal(manifest.games[0].version, '4.1.0')
  assert.equal(manifest.games[1].version, '3.1.0')

  const text = formatVersionReadme(manifest)
  assert.match(text, /Dashboard\/Engine\s*:\s*v0\.9\.0-beta\.7\.5/)
  assert.match(text, /Warung Bakso Nusantara.*v4\.1\.0/)
  assert.match(text, /Panjat Pinang 3D.*v3\.1\.0/)
})

test('planOldReleasesCleanup keeps newest N LivePlay release folders and ignores unrelated dirs', () => {
  const folders = [
    'catatan-pribadi',
    'LivePlay-v0.9.0-beta.7.5__wb-v4.1.0_pp-v3.1.0__20261225-0800',
    'LivePlay-v0.9.0-beta.7.5__wb-v4.1.0_pp-v3.1.0__20261227-1345',
    'LivePlay-v0.9.0-beta.7.5__wb-v4.1.0_pp-v3.1.0__20261226-1900',
    'LivePlay-v0.9.0-beta.7.5__wb-v4.1.0_pp-v3.1.0__20261227-1000'
  ]
  const toDelete = planOldReleasesCleanup(folders, 2)
  assert.deepEqual(toDelete, [
    'LivePlay-v0.9.0-beta.7.5__wb-v4.1.0_pp-v3.1.0__20261226-1900',
    'LivePlay-v0.9.0-beta.7.5__wb-v4.1.0_pp-v3.1.0__20261225-0800'
  ])
  assert.deepEqual(planOldReleasesCleanup(folders, 0), [])
})
