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
  let mode='Simulator lokal'
  let connection:TikStatus='stopped'
  function detail(text:string){
    if(lines++<12) write(text)
    else skipped++
  }
  function clear(){
    frames=chats=rejected=accepted=skipped=lines=0
  }
  return {
    source(live:boolean){
      clear()
      mode=live?'TikFinity':'Simulator lokal'
      write(live?'[Sumber] TikFinity dipilih':'[Sumber] Simulator lokal | Komentar TikTok belum aktif')
    },
    connection(status:TikStatus){
      if(status===connection) return
      connection=status
      detail('[TikFinity] '+connections[status])
    },
    session(status:SessionStatus){
      if(status==='ready') clear()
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
      detail('['+mode+'] Chat | '+(outcomes[result]??'Diabaikan'))
    },
    summary(status:SessionStatus,active:number){
      const source=mode==='TikFinity'?'TikFinity '+connections[connection]+' | data '+frames:mode
      write('[15 dtk] '+source+' | '+sessions[status]+' | chat '+chats+' | format ditolak '+rejected+
        ' | pesanan diterima '+accepted+' | pelanggan aktif '+active+(skipped?' | rincian diringkas '+skipped:''))
      clear()
    }
  }
}
