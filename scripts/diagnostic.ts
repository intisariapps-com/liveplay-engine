import {mapTikFinity} from '../packages/connectors/tikfinity/index.ts'
import {setTimeout as wait} from 'node:timers/promises'

function decode(raw:unknown) {
  if(typeof raw!=='string'||raw.length>262144) return
  try {return JSON.parse(raw)} catch {return}
}

export function observe(map:typeof mapTikFinity) {
  const stats = {session:'belum ada snapshot', peak:0, frames:0, chat:0, invalidChat:0, orders:0,
    missingMsgId:0, missingUserId:0, missingUniqueId:0, missingComment:0, nestedUser:0,
    simulator:false,tikfinity:false}
  return {
    game(raw:unknown) {
      const s=decode(raw)
      const people=s?.state?.customers
      if(s?.version!==1 || !['ready','running','paused','destroyed'].includes(s.status) || !Array.isArray(people)) return
      stats.session=s.status
      stats.peak=Math.max(stats.peak,people.length)
      for(const p of people){
        if(p?.source==='simulator') stats.simulator=true
        if(p?.source==='tikfinity') stats.tikfinity=true
      }
    },
    chat(raw:unknown){
      stats.frames++
      const frame=decode(raw)
      if(frame?.event!=='chat') return
      stats.chat++
      const event=map(frame)
      if(event?.type!=='COMMENT') {
        stats.invalidChat++
        const data=frame.data
        if(!data?.msgId) stats.missingMsgId++
        if(!data?.userId) stats.missingUserId++
        if(!data?.uniqueId) stats.missingUniqueId++
        if(!data?.comment) stats.missingComment++
        if(data?.user) stats.nestedUser++
      } else if(/^bakso(?:\s+1)?$/i.test(event.data.message.trim())) stats.orders++
    },
    result:()=>({...stats})
  }
}

async function check(){
  const probe=observe(mapTikFinity)
  function listen(endpoint:string,read:(raw:unknown)=>void){
    const socket=new WebSocket(endpoint)
    let status='menunggu'
    socket.onopen=()=>{status='terhubung'}
    socket.onmessage=e=>read(e.data)
    socket.onerror=()=>{status='gagal'}
    socket.onclose=()=>{if(status!=='gagal') status='terputus'}
    return {socket,status:()=>status}
  }
  const game=listen('ws://127.0.0.1:3210/ws',probe.game)
  const tik=listen('ws://127.0.0.1:21213/',probe.chat)
  console.log('Biarkan LivePlay dan TikFinity terbuka. Selama 30 detik, coba komentar bakso dari akun penonton.')
  for(let n=5;n<=30;n+=5){
    await wait(5000)
    const s=probe.result()
    console.log(n+' dtk | LivePlay '+game.status()+' | '+s.session+' | TikFinity '+tik.status()+' | chat '+s.chat+' | bakso valid '+s.orders)
  }
  const s=probe.result()
  console.log('\n--- HASIL CEK LOKAL ---')
  console.log('LivePlay 3210:',game.status(),'| sesi:',s.session,'| pelanggan maks:',s.peak)
  console.log('Sumber pelanggan teramati | simulator:',s.simulator,'| TikFinity:',s.tikfinity)
  console.log('TikFinity 21213:',tik.status(),'| pesan:',s.frames,'| chat:',s.chat)
  console.log('Chat ditolak adaptor:',s.invalidChat,'| perintah bakso valid:',s.orders)
  if(s.invalidChat) console.log('Kolom kosong | msgId:',s.missingMsgId,'userId:',s.missingUserId,'uniqueId:',s.missingUniqueId,'comment:',s.missingComment,'user bertingkat:',s.nestedUser)
  if(s.session!=='running') console.log('Periksa sesi di dashboard. Status harus Berjalan.')
  if(!s.frames) console.log('Tidak ada data TikFinity. Periksa Desktop, akun LIVE dan koneksi WebSocket.')
  else if(!s.chat) console.log('Tidak ada event chat pada koneksi uji.')
  else if(!s.orders) console.log('Periksa format chat dan perintah bakso atau bakso 1.')
  else if(!s.tikfinity) console.log('Cek mode TikFinity, filter, kapasitas, cooldown dan koneksi dashboard.')
  console.log('Pengamatan terpisah. Alat ini tidak membaca mode operator atau mengirim pesanan.')
  for(const {socket} of [game,tik]) socket.close()
}
if(import.meta.main) await check()
