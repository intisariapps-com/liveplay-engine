import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {createMenuBook} from '../apps/renderer-warung-bakso/menu-book.ts'
import type {Snapshot} from '../packages/client/index.ts'

class MockEl {
  tagName:string
  className = ''
  hidden = false
  textContent = ''
  children: MockEl[] = []
  parent: MockEl | null = null
  classList = {toggle: (_name:string, _force?:boolean) => {}}
  constructor(tagName:string) { this.tagName=tagName }
  append(...nodes:MockEl[]) { for (const node of nodes) { node.parent=this; this.children.push(node) } }
  replaceChildren(...nodes:MockEl[]) { this.children=[]; this.append(...nodes) }
  remove() { if (this.parent) this.parent.children=this.parent.children.filter(node=>node!==this) }
}

function walkText(node:MockEl):string { return [node.textContent,...node.children.map(walkText)].filter(Boolean).join(' ') }
function findByClass(node:MockEl,name:string):MockEl|undefined {
  if (node.className.split(/\s+/).includes(name)) return node
  for (const child of node.children) { const found=findByClass(child,name); if(found) return found }
}
function makeSnapshot(menuStyle:'book'|'ticker-compact'|'minimal-fyp',elapsedSec:number):Snapshot {
  return {
    version:1,gameId:'warung-bakso',sessionId:'menu-style-test',seq:elapsedSec,status:'running',
    state:{customers:[],scores:[],effects:{steam:0,lamp:0,rain:0},giftMode:'v4-hype',menuStyle,
      liveSession:{durationSec:0,elapsedSec,remainingSec:0,phase:'open'},
      giftMenu:Array.from({length:6},(_,i)=>({icon:`🎁${i+1}`,gift:`Gift ${i+1}`,action:`Aksi ${i+1}`}))}
  }
}
function withDocument<T>(run:()=>T):T {
  const old=(globalThis as {document?:unknown}).document
  ;(globalThis as {document?:unknown}).document={createElement:(tag:string)=>new MockEl(tag)}
  try{return run()}finally{if(old===undefined)delete (globalThis as {document?:unknown}).document;else (globalThis as {document?:unknown}).document=old}
}

test('mode default Buku Menu tetap menampilkan dua halaman yang sudah ada',()=>withDocument(()=>{
  const stage=new MockEl('div'),menu=createMenuBook(stage as unknown as HTMLElement)
  menu.update(makeSnapshot('book',0),true)
  const book=findByClass(stage,'mb-book')!,ticker=findByClass(stage,'mb-ticker')!,minimal=findByClass(stage,'mb-minimal')!
  assert.equal(book.hidden,false)
  assert.equal(ticker.hidden,true)
  assert.equal(minimal.hidden,true)
  assert.match(walkText(book),/BUKU MENU/)
  assert.match(walkText(book),/MENU GIFT/)
  assert.match(walkText(book),/Gift 1/)
  menu.dispose()
}))

test('ticker compact menampilkan tiga gift per halaman lalu berganti ke tiga berikutnya',()=>withDocument(()=>{
  const stage=new MockEl('div'),menu=createMenuBook(stage as unknown as HTMLElement)
  menu.update(makeSnapshot('ticker-compact',0),true)
  const book=findByClass(stage,'mb-book')!,ticker=findByClass(stage,'mb-ticker')!
  assert.equal(book.hidden,true)
  assert.equal(ticker.hidden,false)
  assert.match(walkText(ticker),/Gift 1/)
  assert.match(walkText(ticker),/Gift 3/)
  assert.doesNotMatch(walkText(ticker),/Gift 4/)
  menu.update(makeSnapshot('ticker-compact',6),true)
  assert.match(walkText(ticker),/Gift 4/)
  assert.match(walkText(ticker),/Gift 6/)
  assert.doesNotMatch(walkText(ticker),/Gift 1/)
  menu.dispose()
}))

test('minimal FYP merotasi satu perintah warung dan tidak menampilkan daftar gift',()=>withDocument(()=>{
  const stage=new MockEl('div'),menu=createMenuBook(stage as unknown as HTMLElement)
  menu.update(makeSnapshot('minimal-fyp',0),true)
  const book=findByClass(stage,'mb-book')!,ticker=findByClass(stage,'mb-ticker')!,minimal=findByClass(stage,'mb-minimal')!
  assert.equal(book.hidden,true)
  assert.equal(ticker.hidden,true)
  assert.equal(minimal.hidden,false)
  assert.match(walkText(minimal),/Bakso Urat/)
  assert.match(walkText(minimal),/Ketik 1/)
  assert.doesNotMatch(walkText(minimal),/Gift 1/)
  menu.update(makeSnapshot('minimal-fyp',6),true)
  assert.match(walkText(minimal),/Bakso Mercon/)
  assert.match(walkText(minimal),/Ketik 2/)
  menu.dispose()
}))

test('dua mode alternatif memiliki animasi HUD sendiri dan menghormati reduced motion',()=>{
  const css=readFileSync(new URL('../apps/renderer-warung-bakso/style.css',import.meta.url),'utf8')
  assert.match(css,/@keyframes menuTickerReveal/)
  assert.match(css,/@keyframes menuMinimalReveal/)
  assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)/)
})

test('Dashboard mempertahankan opsi default dan menjelaskan dua tampilan alternatif',()=>{
  const settings=readFileSync(new URL('../apps/dashboard/settings.tsx',import.meta.url),'utf8')
  assert.match(settings,/<option value="book">Buku Menu 2-Halaman \(Default\)<\/option>/)
  assert.match(settings,/<option value="ticker-compact">Pita 3 Gift Bergilir \(6 detik\)<\/option>/)
  assert.match(settings,/<option value="minimal-fyp">Satu Perintah Warung Bergilir \(6 detik\)<\/option>/)
})
