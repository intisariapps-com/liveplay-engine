import {createDisplayReporter} from '../renderer/display.ts'
import {reportIntervalMs} from '../../packages/game-sdk/index.ts'
import {subscribePanjat, type PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'
import './style.css'

const stage = document.getElementById('root')!
const badge = document.createElement('div')
badge.className = 'pp-badge'
badge.textContent = 'PANJAT PINANG 3D · v0.0.0-beta'

const title = document.createElement('h1')
title.className = 'pp-title'
title.textContent = '🎋 Panjat Pinang 17-an'

const card = document.createElement('div')
card.className = 'pp-card'
const statusLine = document.createElement('div')
statusLine.textContent = 'Menghubungkan ke server LivePlay…'
const metricLine = document.createElement('div')
metricLine.className = 'pp-meta'
metricLine.textContent = 'Tiang: 0.0m / 15.0m · Oli: 15%'
card.append(statusLine, metricLine)
stage.replaceChildren(badge, title, card)

let sessionId = ''
let online = false
const display = createDisplayReporter(window.top !== window.self, fetch, window.name)

function render(s: PanjatSnapshot) {
  sessionId = s.sessionId
  const st = s.state
  statusLine.textContent =
    !online ? 'Koneksi terputus'
    : s.status === 'running' ? `Berjalan · ${st?.phase.label ?? ''}`
    : s.status === 'paused' ? 'Sesi dijeda'
    : 'Siap dimulai (v0.0.0-beta)'
  if (st) {
    metricLine.textContent = `Tiang: ${st.heightM.toFixed(1)}m / ${st.maxHeightM}m · Oli: ${st.oilLevel}% · Gift: ${st.giftMenu.length}`
  }
  display.rendered()
}

const stop = subscribePanjat(render, active => {
  online = active
  if (!active) statusLine.textContent = 'Koneksi terputus'
})

const timer = window.setInterval(() => {
  display.rendered()
  void display.report(sessionId, online, document.hidden)
}, reportIntervalMs)

window.addEventListener('pagehide', e => {
  if (e.persisted) return
  window.clearInterval(timer)
  stop()
})
