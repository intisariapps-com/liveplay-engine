import {randomBytes} from 'node:crypto'
import {buildServer} from './index.ts'

const token = randomBytes(32).toString('hex')
const app = buildServer({token})
const url = await app.listen({host:'127.0.0.1',port:3210})
console.log('Dashboard pribadi (jangan bagikan)',url+'/dashboard#token='+token)
console.log('Tampilan game',url+'/game')
for (const signal of ['SIGTERM','SIGINT']) {
  process.once(signal,()=>{ void app.close() })
}
