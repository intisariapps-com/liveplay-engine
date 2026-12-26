import {styleText} from 'node:util'

export function terminal(origin:string,token:string,interactive:boolean){
  const rule='-'.repeat(64)
  const title=(text:string)=>interactive?styleText(['bold','cyan'],text):text
  function link(){
    if(!interactive) return 'Untuk tautan pribadi, jalankan LivePlay di terminal interaktif.'
    return [
      styleText(['bold','yellow'],'DASHBOARD PRIBADI  |  Jangan bagikan atau rekam layar ini'),
      origin+'/dashboard#token='+token
    ].join('\n')
  }
  function help(){
    return [
      'mulai    Mulai sesi game        jeda     Jeda sesi berjalan',
      'lanjut   Lanjutkan sesi         reset    Ulang sesi & skor',
      'link     Tautan pribadi         buka     Buka dashboard app',
      'status   Sesi dan aktivitas     tunnel   Nyalakan/tutup tunnel',
      'eval     Rekap chat anonim      bersih   Bersihkan terminal',
      'bantuan  Daftar perintah        Ctrl+C   Hentikan server'
    ].join('\n')
  }
  function start(version:string){
    return [
      title('LivePlay '+version+'   /   Monitor lokal'),rule,
      link(),'',
      title('OBS  /  LIVE Studio  |  Tampilan game'),origin+'/game',rule,
      help(),'',
      'TikTok  Sumber & pengaturan > TikFinity > Simpan pengaturan > Mulai',
      title('AKTIVITAS  '+rule.slice(11))
    ].join('\n')
  }
  return {start,help,link}
}
