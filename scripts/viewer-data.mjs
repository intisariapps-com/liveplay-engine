import {randomUUID} from 'node:crypto'
import {chmodSync,existsSync,mkdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {dirname,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'

const command=process.argv[2]
const dir=join(process.env.LOCALAPPDATA || homedir(),'.liveplay')
const dbPath=process.env.LIVEPLAY_DB || join(dir,'settings.db')
if(!['backup','list','show','delete','prune'].includes(command)){
  console.error('Pakai: node scripts/viewer-data.mjs backup | list [tikfinity|simulator] | show <tikfinity|simulator> <userId> | delete <tikfinity|simulator> <userId> | prune')
  process.exitCode=2
} else if(!existsSync(dbPath)){
  console.error('Database belum ada:',dbPath)
  process.exitCode=1
} else {
  const source=process.argv[3]
  const userId=process.argv[4]
  if(((command==='show'||command==='delete') && (!['tikfinity','simulator'].includes(source)||!userId||userId.length>128)) ||
    (command==='list' && source!==undefined && !['tikfinity','simulator'].includes(source))){
    console.error('Sumber atau userId tidak valid')
    process.exitCode=2
  } else {
    const db=new DatabaseSync(dbPath)
    try {
      const store=createViewerStore(db)
      if(command==='backup'){
        const backupDir=join(dirname(dbPath),'backups')
        mkdirSync(backupDir,{recursive:true,mode:0o700})
        const target=join(backupDir,`settings-${new Date().toISOString().replace(/[:.]/g,'-')}-${randomUUID().slice(0,8)}.db`)
        await store.backup(target)
        if(process.platform!=='win32') chmodSync(target,0o600)
        console.log('Backup SQLite:',target)
      } else if(command==='list'){
        console.log(JSON.stringify(store.list('warung-bakso',source || 'tikfinity'),null,2))
      } else if(command==='show'){
        const profile=store.find('warung-bakso',source,userId)
        console.log(JSON.stringify({profile,history:store.history('warung-bakso',source,userId),speech:store.speech('warung-bakso',source,userId)},null,2))
      } else if(command==='delete'){
        console.log(store.remove('warung-bakso',source,userId)?'Profil dan riwayat dihapus':'Profil tidak ditemukan')
      } else {
        store.prune()
        console.log('Retensi 90 hari diperiksa')
      }
    } finally {db.close()}
  }
}
