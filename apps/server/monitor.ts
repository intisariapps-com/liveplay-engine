import type {SessionStatus} from '../../packages/game-sdk/index.ts'
import type {TikStatus} from '../../packages/connectors/tikfinity/index.ts'

const sessions={ready:'Siap - tekan Mulai',running:'Berjalan',paused:'Dijeda',destroyed:'Selesai'}
const connections={stopped:'nonaktif',connecting:'menyambung',connected:'terhubung ke Desktop',retrying:'terputus, mencoba kembali'}
const outcomes:Record<string,string>={
  accepted:'Pesanan diterima',duplicate:'Duplikat',active:'Pemain masih aktif',full:'Kapasitas penuh',
  ignored:'Diabaikan',invalid:'Format tidak valid',stale:'Sesi lama',ready:'Tekan Mulai dahulu',
  paused:'Sesi dijeda',blocked:'Terkena filter',cooldown:'Jeda pesanan masih aktif',other:'Bukan perintah bakso'
}

export function monitor(write:(line:string)=>void){
  let frames=0, chats=0, rejected=0, accepted=0, skipped=0, lines=0
  let likes=0, follows=0, gifts=0, viewers=0
  let events=0
  let active=0, seats=0, completed=0
  let activeGameId='warung-bakso'
  let ppHeightM=0, ppOil=0, ppQueue=0, ppWins=0
  let leaving=new Set<string>()
  let phase:SessionStatus='ready'
  let mode='Simulator lokal'
  let connection:TikStatus='stopped'
  let tikPort=21213
  function detail(text:string){
    if(lines++<12) write(text)
    else skipped++
  }
  function clear(){
    events=likes=follows=gifts=0
    frames=chats=rejected=accepted=skipped=lines=0
  }
  function totals(){
    return 'kursi '+seats+' | selesai '+completed+' | WS '+viewers
  }
  function sourceLabel(){
    return mode==='TikFinity'?'TikFinity :'+tikPort+' '+connections[connection]+' | data '+frames:mode
  }
  function stats(full:boolean){
    const isPanjat=activeGameId==='panjat-pinang'
    const counts=['chat '+chats, 'format ditolak '+rejected, (isPanjat?'aksi diterima ':'pesanan diterima ')+accepted]
    if(!full && mode==='TikFinity') counts.unshift('data '+frames)
    if(full || likes || follows || gifts) counts.push('like '+likes,'follow '+follows,'gift '+gifts)
    if(isPanjat) counts.push('tinggi '+ppHeightM.toFixed(1)+'m','oli '+ppOil+'%','antre '+ppQueue,'juara '+ppWins,'WS '+viewers)
    else counts.push('pelanggan aktif '+active,totals())
    if(skipped) counts.push('rincian diringkas '+skipped)
    const label=full?'[Status] ':'[15 dtk] '
    let row=''
    for(const item of counts){
      if(row.length+item.length+3>69){
        write(row)
        row='         '+item
      }else row+=row?' | '+item:label+item
    }
    write(row)
  }
  return {
    status(){
      write('[Status] '+sourceLabel())
      write('[Sesi] '+sessions[phase])
      stats(true)
    },
    game(gameId:string){
      activeGameId=gameId || 'warung-bakso'
    },
    panjatActivity(info:{heightM:number; oilLevel:number; queueCount:number; wins:number}){
      ppHeightM=info.heightM
      ppOil=info.oilLevel
      ppQueue=info.queueCount
      ppWins=info.wins
    },
    viewer(connected:boolean){
      viewers+=connected?1:-1
      detail('[WS] '+(connected?'Tersambung':'Terputus')+' | klien '+viewers)
    },
    activity(customers:{id:string,phase:string,seat:number|null}[]){
      const occupied=customers.filter(c=>c.seat!==null).length
      // Count transitions instead of summing the truncated top-30 leaderboard.
      const next=new Set(customers.filter(c=>c.phase==='LEAVING').map(c=>c.id))
      const finished=[...next].filter(id=>!leaving.has(id)).length
      leaving=next
      if(active===customers.length && seats===occupied && !finished) return
      active=customers.length
      seats=occupied
      completed+=finished
      detail('[Warung] Pelanggan aktif '+active+' | '+totals())
    },
    event(input:unknown,result:string){
      events++
      const e=input as {type?:unknown,data?:{count?:unknown,giftName?:unknown}}|null
      const count=e?.data?.count
      const n=typeof count==='number' && Number.isSafeInteger(count) && count>0?count:0
      const ok=result==='accepted'
      let label='Event'
      let effect='Diterima'
      switch(e?.type){
        case 'LIKE':
          label='Like x'+n
          effect=activeGameId==='panjat-pinang'?'Kapur & dorong mikro':'Uap bertambah'
          if(ok) likes+=n
          // S19: Saat TikFinity LIVE, Like dirangkum di [15 dtk] agar tidak membanjiri ribuan baris terminal.
          if(mode==='TikFinity' && ok) return
          break
        case 'FOLLOW': label='Follow'; effect=activeGameId==='panjat-pinang'?'Fast-track antre':'Lampu menyala'; if(ok) follows++; break
        case 'GIFT': {
          label='Gift x'+n
          const rawName=ok && typeof e?.data?.giftName==='string' ? e.data.giftName.replace(/\s+/g,' ').trim().slice(0,22) : ''
          effect=rawName ? rawName : 'Diterima'
          if(ok) gifts+=n
          break
        }
        case 'JOIN': label='Join'; break
        case 'SHARE': label='Share'; break
      }
      detail('['+mode+'] '+label+' | '+(ok?effect:outcomes[result]??'Diabaikan'))
    },
    source(live:boolean){
      clear()
      mode=live?'TikFinity':'Simulator lokal'
      write(live?'[Sumber] TikFinity dipilih':'[Sumber] Simulator lokal | Komentar TikTok belum aktif')
    },
    tikfinityPort(port:number){
      tikPort=port
    },
    connection(status:TikStatus){
      if(status===connection) return
      connection=status
      detail('[TikFinity :'+tikPort+'] '+connections[status])
    },
    session(status:SessionStatus){
      phase=status
      if(status==='ready'){
        clear()
        active=seats=completed=0
        leaving.clear()
      }
      write('[Sesi] '+sessions[status])
    },
    frame(isChat:boolean,error?:string){
      frames++
      if(isChat) chats++
      if(error){
        if(isChat) rejected++
        detail('[TikFinity] '+(isChat?'Chat ditolak':'Data tidak terbaca')+' | '+error)
      }
    },
    comment(result:string){
      if(mode==='Simulator lokal') chats++
      if(result==='accepted') accepted++
      const isPanjat=activeGameId==='panjat-pinang'
      const msg=result==='accepted'
        ? (isPanjat?'Aksi diterima':'Pesanan diterima')
        : result==='other'
          ? (isPanjat?'Bukan perintah panjat':'Bukan perintah bakso')
          : (outcomes[result]??'Diabaikan')
      detail('['+mode+'] Chat | '+msg)
    },
    summary(){
      if(frames || chats || events || skipped) stats(false)
      clear()
    }
  }
}
