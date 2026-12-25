import type {DisplayHealth} from '../../packages/game-sdk/index.ts'

export type DisplayState={sessionId?:string,displays?:DisplayHealth[]}
const messages={
  healthy:['Frame aktif',''],
  waiting:['Memeriksa',''],
  hidden:['Tersembunyi','Tampilkan kembali tab atau sumber browser.'],
  stalled:['Frame berhenti','Periksa gambar dan muat ulang tampilan jika macet.'],
  disconnected:['Terputus','Periksa server lokal dan sambungkan ulang tampilan.'],
  stale:['Laporan terhenti','Periksa apakah tampilan masih terbuka dan muat ulang bila perlu.'],
  missing:['Belum terdeteksi','']
} as const

export function displayRows(sessionId:string|undefined,operator:DisplayState){
  const displays=sessionId && sessionId===operator.sessionId ? operator.displays : undefined
  return (['game','preview'] as const).flatMap(kind=>{
    const screens=displays?.filter(d=>d.kind===kind) ?? []
    const name=kind==='game'?'Game mandiri':'Pratinjau'
    return (screens.length?screens:[undefined]).map((screen,index)=>{
      const status=screen?.status ?? (displays?'missing':'waiting')
      const [label,action]=messages[status]
      const hint=status==='missing' ? (kind==='game'
        ? 'Pilih Buka game atau gunakan URL game di OBS.'
        : 'Muat ulang dashboard jika pratinjau tidak muncul.') : action
      return {kind,status,label,hint,key:kind+'-'+(screen?.displayId??''),
        title:screens.length>1 ? name+' '+(index+1) : name}
    })
  })
}
