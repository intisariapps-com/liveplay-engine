import {createInterface} from 'node:readline'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {buildServer} from './index.ts'

const token = randomBytes(32).toString('hex')
const dir=join(process.env.LOCALAPPDATA || homedir(),'.liveplay')
mkdirSync(dir,{recursive:true})
const report=(line:string)=>console.log('['+new Date().toTimeString().slice(0,8)+'] '+line)
const {version}=JSON.parse(readFileSync(new URL('../../package.json',import.meta.url),'utf8'))
report('LivePlay '+version)
const app = buildServer({report,token,database:join(dir,'settings.db')})
const url = await app.listen({host:'127.0.0.1',port:3210})
console.log('Ketik status lalu Enter untuk melihat sesi, aktivitas warung dan koneksi.')
console.log('Ketik link lalu Enter untuk melihat tautan dashboard pribadi. Jangan bagikan token.')
console.log('Untuk chat TikTok pilih Sumber & pengaturan > TikFinity > Simpan pengaturan > Mulai.')
const input=createInterface({input:process.stdin})
input.on('line',line=>{
  if(line.trim().toLowerCase()==='status') app.getDecorator<()=>void>('printStatus')()
  if(line.trim().toLowerCase()==='link') console.log('Dashboard pribadi (jangan bagikan)',url+'/dashboard#token='+token)
})
input.on('SIGINT',()=>{input.close();void app.close()})
console.log('Tampilan game',url+'/game')
for (const signal of ['SIGTERM','SIGINT']) {
  process.once(signal,()=>{ input.close();void app.close() })
}
