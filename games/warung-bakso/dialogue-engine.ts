import {normalizeViewerText} from '../../packages/game-sdk/index.ts'
import type {DialogueCategory, DialogueEntry, DialogueFragment} from './dialogue-seed.ts'
import {isSafeDialogueText, type DialogueStore} from './dialogue-store.ts'

export type DialogueVars = Partial<Record<'name'|'rescuer'|'gift'|'count'|'orders'|'menu'|'seconds'|'left'|'title'|'leader'|'rival'|'gap'|'energyLeft'|'freeSeats'|'dirtyBowls'|'servedTotal'|'nextMilestone'|'toMilestone'|'lastGuest'|'weatherNow'|'namesBatch'|'totalLikes'|'userLikes'|'points'|'level'|'wave',string|number>>
export type DialogueResult = {text:string; reply?:string; entryId:string; source:'template'|'fragments'; ctaIntent?: 'gift'|'follow'|'free'}
type Candidate = DialogueResult & {weight:number; subIntent:string; cooldownSec:number; fragmentIds:readonly string[];tone:DialogueEntry['tone']}

function cleanVar(key: string, raw: string | number | undefined): string {
  const fallback = key === 'name' || key === 'rescuer' ? 'Kak' : key === 'gift' ? 'Hadiah' : key === 'menu' ? 'Bakso' : key === 'lastGuest' ? 'teman-teman' : key === 'weatherNow' ? 'cerah' : ''
  const limit = key === 'namesBatch' ? 24 : key === 'name' || key === 'rescuer' || key === 'leader' || key === 'rival' || key === 'lastGuest' ? 14 : key === 'gift' || key === 'menu' ? 20 : 10
  const value = normalizeViewerText(String(raw ?? fallback)).replace(/[<>\r\n\t{}]/g,'').replace(/[^\p{L}\p{N} .,!?'_-]/gu,'').slice(0,limit).trim()
  return value || fallback
}
function render(template: string, vars: DialogueVars): string {
  return template.replace(/\{(\w+)\}/g, (_,key:string) => cleanVar(key,vars[key as keyof DialogueVars]))
    .replace(/\s+/g,' ')
    .replace(/([?!]\s+)(\p{Ll})/gu, (_,prefix:string,ch:string) => prefix + ch.toUpperCase())
    .trim()
}
function candidateFromEntry(e: DialogueEntry, vars: DialogueVars): Candidate | null {
  const text = render(e.template,vars)
  const reply = e.replyTemplate ? render(e.replyTemplate,vars) : undefined
  if (!isSafeDialogueText(text, e.allowBanned) || (reply && (reply.length > 68 || !isSafeDialogueText(reply, e.allowBanned)))) return null
  return {text,reply,entryId:e.id,source:'template',ctaIntent:e.ctaIntent,weight:e.weight,subIntent:e.subIntent,cooldownSec:e.cooldownSec,fragmentIds:[],tone:e.tone}
}
function combinations(fragments: readonly DialogueFragment[], vars: DialogueVars): Candidate[] {
  const bySlot = (slot: DialogueFragment['slot']) => fragments.filter(f => f.slot === slot)
  const [as,bs,cs,ds] = [bySlot('A'),bySlot('B'),bySlot('C'),bySlot('D')]
  const result: Candidate[] = []
  for (const a of as) for (const b of bs) for (const c of cs) for (const d of ds) {
    if (a.compatTag !== b.compatTag || b.compatTag !== c.compatTag || c.compatTag !== d.compatTag) continue
    const text = render(`${a.text} ${b.text} ${c.text} ${d.text}`,vars)
    if (!isSafeDialogueText(text)) continue
    result.push({text,entryId:`${a.id}/${b.id}/${c.id}/${d.id}`,source:'fragments',
      weight:8,subIntent:b.id,cooldownSec:180,fragmentIds:[a.id,b.id,c.id,d.id],tone:a.compatTag==='hype'?'hype':'warm'})
  }
  return result
}

/** Memori anti-basi hanya hidup selama satu sesi; reset() dipanggil saat sesi baru/reset. */
export function createDialogueEngine(store: DialogueStore, options: {
  random?: () => number
  nowMs?: () => number
  blocked?: readonly string[]
} = {}) {
  const random = options.random ?? Math.random
  const nowMs = options.nowMs ?? Date.now
  const recentIds: string[] = []
  const recentIntents: string[] = []
  const recentFragments: string[] = []
  const usedAt = new Map<string,number>()
  function reset(): void {
    recentIds.length = 0
    recentIntents.length = 0
    recentFragments.length = 0
    usedAt.clear()
  }
  function next(category: DialogueCategory, vars: DialogueVars = {}, roomBand: DialogueEntry['roomBand'] = 'normal', tone?: DialogueEntry['tone'], maxLength=78, ctaIntent?: 'gift'|'follow'|'free', subIntent?: string): DialogueResult | null {
    const blocked = (options.blocked ?? []).map(word => normalizeViewerText(word).toLowerCase()).filter(Boolean)
    const entries = store.list(category).filter(e => e.enabled && (e.roomBand === 'any' || e.roomBand === roomBand) && (!ctaIntent || e.ctaIntent===ctaIntent) && (!subIntent || e.subIntent===subIntent) && (e.subIntent !== 'dirty_bowls' || Number(vars.dirtyBowls ?? 0) > 0))
    const templateCandidates = entries.map(e => candidateFromEntry(e,vars)).filter((e):e is Candidate => Boolean(e))
    const intentSpecific=['VIP_ACCESS','VIP_ORDER','VIP_EXIT','MICRO_CHALLENGE','DRAMA_EVENT','INTERACTION_RESULT','ROUTINE_SUMMARY'].includes(category)
    const useFragments = !ctaIntent && templateCandidates.length < 100 && !(category==='IDLE_FUN' && templateCandidates.length>0) && !(intentSpecific && subIntent)
    const candidates = [...templateCandidates,
      ...(useFragments ? combinations(store.fragments(category),vars) : [])]
      .filter(c => c.text.length<=maxLength && !blocked.some(word => c.text.toLowerCase().includes(word) || c.reply?.toLowerCase().includes(word)))
    if (!candidates.length) return null
    const styled = tone && candidates.some(c => c.tone === tone) ? candidates.filter(c => c.tone === tone) : candidates
    const now = nowMs()
    const scored = styled.map(c => {
      if (recentIds.includes(c.entryId)) return 0
      const last = usedAt.get(c.entryId)
      if (last !== undefined && now - last < c.cooldownSec * 1000) return 0
      const intentFit = recentIntents.slice(-3).includes(c.subIntent) ? 0.15 : 1
      const fragmentFit = c.fragmentIds.length ? Math.max(0.25,1 - c.fragmentIds.filter(id => recentFragments.includes(id)).length * 0.18) : 1
      const toneFit = tone && c.tone !== tone ? 0.05 : 1
      return c.weight * intentFit * fragmentFit * toneFit
    })
    const total = scored.reduce((sum,score) => sum + score,0)
    let selected: Candidate
    if (total > 0) {
      let target = Math.max(0,Math.min(0.999999,random())) * total
      let index = scored.findIndex(score => (target -= score) < 0)
      if (index < 0) index = scored.findLastIndex(score => score > 0)
      selected = styled[index]
    } else {
      selected = styled.reduce((best,c) => (usedAt.get(c.entryId) ?? -Infinity) < (usedAt.get(best.entryId) ?? -Infinity) ? c : best)
    }
    usedAt.set(selected.entryId,now)
    recentIds.push(selected.entryId)
    recentIntents.push(selected.subIntent)
    recentFragments.push(...selected.fragmentIds)
    if (recentIds.length > 50) recentIds.shift()
    if (recentIntents.length > 20) recentIntents.shift()
    while (recentFragments.length > 20) recentFragments.shift()
    return {text:selected.text,reply:selected.reply,entryId:selected.entryId,source:selected.source,ctaIntent:selected.ctaIntent}
  }
  return {next,reset}
}
