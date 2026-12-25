import type {Snapshot} from '../../packages/client/index.ts'
import {callToAction} from '../../games/warung-bakso/phrases.ts'

const QUEUE_PHASES = new Set(['WAITING', 'SPAWN', 'WALK_TO_QUEUE'])

function clipName(name: string, max = 14): string {
  const clean = name.trim()
  return clean.length > max ? clean.slice(0, max - 1) + '…' : clean
}

export function formatMenuStatus(snapshot: Snapshot, online: boolean): string {
  if (!online) return 'Koneksi terputus'
  if (snapshot.status === 'paused') return 'Sesi dijeda'
  if (snapshot.status === 'ready') return 'Menunggu mulai'
  return 'Bakso · ketik BAKSO'
}

export function formatQueueStatus(snapshot: Snapshot, online: boolean): string {
  const list = snapshot.state?.customers ?? []
  const waiting = list.filter(c => QUEUE_PHASES.has(c.phase))
  if (!online) return waiting.length ? `Koneksi terputus (${waiting.length})` : 'Koneksi terputus'
  if (snapshot.status === 'paused') return waiting.length ? `Antrean dijeda (${waiting.length})` : 'Sesi dijeda'
  if (waiting.length === 0) return 'Belum ada antrean'
  const first = waiting[0]
  const isNpc = Boolean((first as {npc?: boolean}).npc) || first.source === 'npc'
  const label = isNpc ? 'Tamu (NPC)' : clipName(first.username)
  const extra = waiting.length > 1 ? ` (+${waiting.length - 1} menunggu)` : ''
  return `Berikutnya: ${label}${extra}`
}

export function createHud(stage: HTMLElement) {
  const callEl = stage.querySelector<HTMLElement>('#call')
  const queue = document.createElement('div')
  queue.id = 'queue-status'
  let reminder: HTMLDivElement | null = null
  stage.append(queue)

  let lastMenu = ''
  let lastQueue = ''
  let lastReminder = ''

  function update(snapshot: Snapshot, online: boolean) {
    const nextMenu = formatMenuStatus(snapshot, online)
    if (callEl && nextMenu !== lastMenu) {
      const warn = !online || snapshot.status !== 'running'
      callEl.classList.toggle('warn', warn)
      if (warn) callEl.textContent = nextMenu
      else callEl.innerHTML = callToAction
      lastMenu = nextMenu
    }
    const nextQueue = formatQueueStatus(snapshot, online)
    if (nextQueue !== lastQueue) {
      queue.textContent = nextQueue
      lastQueue = nextQueue
    }
    const nextReminder = snapshot.state?.reminder?.text ?? ''
    if (!nextReminder) {
      if (reminder) {
        reminder.remove()
        reminder = null
        lastReminder = ''
      }
    } else {
      if (!reminder) {
        reminder = document.createElement('div')
        reminder.className = 'eat-reminder'
        stage.append(reminder)
      }
      if (nextReminder !== lastReminder) {
        reminder.textContent = nextReminder
        lastReminder = nextReminder
      }
    }
  }

  function dispose() {
    queue.remove()
    reminder?.remove()
  }

  return {update, dispose}
}
