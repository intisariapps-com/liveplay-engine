import {styleText} from 'node:util'

export function terminal(
  origin:string,
  token:string | (()=>string),
  interactive:boolean,
  autoLocalAuth = false
){
  const rule='-'.repeat(64)
  const title=(text:string)=>interactive?styleText(['bold','cyan'],text):text
  const readToken=()=>typeof token==='function'?token():token
  function link(){
    if(!interactive) return 'Untuk tautan pribadi, jalankan LivePlay di terminal interaktif.'
    if(autoLocalAuth){
      return [
        styleText(['bold','yellow'],'DASHBOARD LOKAL  |  URL tetap (auto-sync token)'),
        origin+'/dashboard'
      ].join('\n')
    }
    return [
      styleText(['bold','yellow'],'DASHBOARD PRIBADI  |  Jangan bagikan atau rekam layar ini'),
      origin+'/dashboard#token='+readToken()
    ].join('\n')
  }
  function help(){
    return [
      'mulai    Mulai sesi game        jeda     Jeda sesi berjalan',
      'lanjut   Lanjutkan sesi         reset    Ulang sesi & skor',
      'link     Tautan dashboard       buka     Buka dashboard app',
      'status   Sesi dan aktivitas     tunnel   Nyalakan/tutup tunnel',
      'eval     Rekap chat anonim      rotasi-token  Ganti token baru',
      'bersih   Bersihkan terminal     bantuan  Daftar perintah',
      'Ctrl+C   Hentikan server'
    ].join('\n')
  }
  function start(version:string){
    return [
      title('LivePlay '+version+'   /   Monitor lokal'),rule,
      link(),'',
      title('OBS  /  LIVE Studio  |  Tampilan game'),origin+(origin.startsWith('https://')?'/game.html':'/game'),rule,
      help(),'',
      'TikTok  Sumber & pengaturan > TikFinity > Simpan pengaturan > Mulai',
      title('AKTIVITAS  '+rule.slice(11))
    ].join('\n')
  }
  return {start,help,link}
}
