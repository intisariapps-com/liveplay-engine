import {createInterface,clearLine,cursorTo} from 'node:readline'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {buildServer} from './index.ts'
import {terminal} from './terminal.ts'

// 240 random bits, with the full URL fitting in 78 columns.
const token = randomBytes(30).toString('base64url')
const dir=join(process.env.LOCALAPPDATA || homedir(),'.liveplay')
mkdirSync(dir,{recursive:true})
const {version}=JSON.parse(readFileSync(new URL('../../package.json',import.meta.url),'utf8'))
const interactive=!!(process.stdin.isTTY && process.stdout.isTTY)
const pending:string[]=[]
let input:ReturnType<typeof createInterface>|undefined
function report(line:string){
  const row='['+new Date().toTimeString().slice(0,8)+'] '+line
  if(!input) return void pending.push(row)
  // Keep a partially typed command intact when a game event arrives.
  if(interactive){
    clearLine(process.stdout,0)
    cursorTo(process.stdout,0)
  }
  console.log(row)
  if(interactive) input.prompt(true)
}

const app=buildServer({report,token,database:join(dir,'settings.db')})
const origin=await app.listen({host:'127.0.0.1',port:3210})
const ui=terminal(origin,token,interactive)
console.log(ui.start(version))
for(const row of pending) console.log(row)
input=createInterface({input:process.stdin,output:process.stdout,terminal:interactive,prompt:'LivePlay > '})
if(interactive) input.prompt()
input.on('line',line=>{
  switch(line.trim().toLowerCase()){
    case 'status': app.getDecorator<()=>void>('printStatus')(); return
    case 'link': console.log(ui.link()); break
    case 'bersih':
      if(interactive){
        process.stdout.write('\x1b[2J\x1b[3J\x1b[H')
        console.log('LivePlay '+version+'  |  Ketik bantuan untuk melihat perintah.')
      }
      break
    case '': break
    default: console.log(ui.help())
  }
  if(interactive) input?.prompt()
})
function stop(){
  input?.close()
  void app.close()
}
input.once('SIGINT',stop)
for (const signal of ['SIGTERM','SIGINT']) process.once(signal,stop)
