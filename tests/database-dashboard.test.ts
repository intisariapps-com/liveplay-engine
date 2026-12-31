import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {buildServer} from '../apps/server/index.ts'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'

test('Dashboard database menginspeksi profil, leaderboard terpisah per sumber, dan mengunduh backup SQLite utuh', async()=>{
  const dir=mkdtempSync(join(tmpdir(),'liveplay-db-dashboard-'))
  const path=join(dir,'settings.db')
  const token='database-dashboard-test'
  const db=new DatabaseSync(path)
  db.exec('CREATE TABLE presets(game TEXT PRIMARY KEY,config TEXT NOT NULL)')
  const store=createViewerStore(db)
  store.record('warung-bakso',{id:'join-1',source:'tikfinity',timestamp:1,user:{id:'u1',username:'Rani',followStatus:'following'},type:'JOIN',data:{}},'s1','accepted')
  store.record('warung-bakso',{id:'join-2',source:'simulator',timestamp:2,user:{id:'u2',username:'Budi',followStatus:'not_following'},type:'JOIN',data:{}},'s2','accepted')
  store.record('warung-bakso',{id:'chat-1',source:'tikfinity',timestamp:3,user:{id:'u1',username:'Rani',followStatus:'unknown'},type:'COMMENT',data:{message:'bakso'}},'s1','accepted')
  store.addBaksoScore('warung-bakso','tikfinity','u1','Rani',4,2)
  store.addBaksoScore('warung-bakso','simulator','u2','Budi',9,3)
  db.prepare('INSERT INTO presets(game,config) VALUES(?,?)').run('test-preserved','{"ok":true}')
  db.close()
  const app=buildServer({token,database:path,clock:false,localHttps:false})
  try {
    const base=await app.listen({host:'127.0.0.1',port:0})
    const post=(route:string,body:unknown,headers:Record<string,string>={})=>fetch(base+'/api/'+route,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json',...headers},body:JSON.stringify(body)})
    const inspected=await post('database/inspect',{gameId:'warung-bakso',source:'tikfinity',search:'rani',offset:0})
    assert.equal(inspected.status,200)
    const data=await inspected.json() as {users:Array<{username:string;visits:number;followStatus:string;followObservedAt:number;follows:number}>;totalUsers:number;leaderboard:Array<{username:string}>;tableCounts:Record<string,number>}
    assert.equal(data.totalUsers,1)
    assert.equal(data.users[0]?.username,'Rani')
    assert.equal(data.users[0]?.visits,1)
    assert.equal(data.users[0]?.followStatus,'following','unknown tidak boleh menimpa status follower sebelumnya')
    assert.ok((data.users[0]?.followObservedAt??0)>0)
    assert.equal('userId' in data.users[0]!,false)
    assert.deepEqual(data.leaderboard.map(row=>row.username),['Rani'])
    assert.equal(data.tableCounts.viewer_profiles,1,'jumlah tabel mengikuti game dan sumber terpilih')
    const simulator=await post('database/inspect',{gameId:'warung-bakso',source:'simulator',offset:0})
    const simData=await simulator.json() as {users:Array<{username:string;followStatus:string}>;leaderboard:Array<{username:string}>}
    assert.deepEqual(simData.users.map(row=>row.username),['Budi'])
    assert.equal(simData.users[0]?.followStatus,'not_following')
    assert.deepEqual(simData.leaderboard.map(row=>row.username),['Budi'])
    const wildcard=await post('database/inspect',{gameId:'warung-bakso',source:'tikfinity',search:'%',offset:0})
    assert.equal((await wildcard.json() as {totalUsers:number}).totalUsers,0,'wildcard input is treated literally')
    assert.equal((await post('database/inspect',{gameId:'warung-bakso',source:'tikfinity',offset:0},{'x-forwarded-proto':'https'})).status,403)
    assert.equal((await post('database/inspect',{gameId:'../bad',source:'tikfinity',offset:0})).status,400)
    assert.equal((await fetch(base+'/api/database/inspect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({gameId:'warung-bakso',source:'tikfinity',offset:0})})).status,401)

    const exported=await post('database/export',{})
    assert.equal(exported.status,200)
    assert.match(exported.headers.get('content-type')??'',/application\/vnd\.sqlite3/)
    const backupPath=join(dir,'download.db')
    await (await import('node:fs/promises')).writeFile(backupPath,Buffer.from(await exported.arrayBuffer()))
    const copy=new DatabaseSync(backupPath)
    try {
      assert.equal(Number((copy.prepare('SELECT COUNT(*) AS c FROM viewer_profiles').get() as {c:number}).c),2)
      assert.equal(Number((copy.prepare('SELECT COUNT(*) AS c FROM viewer_events').get() as {c:number}).c),3)
      assert.equal(String((copy.prepare('SELECT config FROM presets WHERE game=?').get('test-preserved') as {config:string}).config),'{"ok":true}')
    } finally {copy.close()}
    assert.equal((await (await post('database/inspect',{gameId:'warung-bakso',source:'tikfinity',offset:0})).json() as {totalUsers:number}).totalUsers,1,'export must leave the live database intact')
  } finally {await app.close();rmSync(dir,{recursive:true,force:true})}
})

test('Dashboard menampilkan tab Database dengan pencarian profil, leaderboard, dan ekspor', async()=>{
  const {readFileSync}=await import('node:fs')
  const source=readFileSync('apps/dashboard/index.tsx','utf8')
  assert.match(source,/DatabaseTab/)
  assert.match(source,/DatabasePanel/)
  const panel=readFileSync('apps/dashboard/database-panel.tsx','utf8')
  assert.match(panel,/Cari nama penonton/)
  assert.match(panel,/Status Follow/)
  assert.match(panel,/Non-follower/)
  assert.match(panel,/Leaderboard Poin Bakso/)
  assert.match(panel,/Unduh Backup SQLite/)
  assert.match(panel,/Reset Kuota Sesi Penonton/)
  assert.match(panel,/viewer\/quota\/reset/)
  const css=readFileSync('apps/dashboard/theme.css','utf8')
  assert.match(css,/\.database-heading\{[^}]*background:transparent/)
})

test('Data sumber dapat diekspor, dihapus, dan diimpor tanpa menyentuh sumber lain atau preset',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'liveplay-db-transfer-'))
  const path=join(dir,'settings.db')
  const token='database-transfer-test'
  const db=new DatabaseSync(path)
  db.exec('CREATE TABLE presets(game TEXT PRIMARY KEY,config TEXT NOT NULL)')
  db.prepare('INSERT INTO presets(game,config) VALUES(?,?)').run('keep-me','{"ok":true}')
  const store=createViewerStore(db)
  store.record('warung-bakso',{id:'s-join',source:'simulator',timestamp:1,user:{id:'s1',username:'Sim'},type:'JOIN',data:{}},'s1','accepted')
  store.record('warung-bakso',{id:'t-join',source:'tikfinity',timestamp:2,user:{id:'t1',username:'Live'},type:'JOIN',data:{}},'s1','accepted')
  store.addBaksoScore('warung-bakso','simulator','s1','Sim',5,1)
  db.close()
  const app=buildServer({token,database:path,clock:false,localHttps:false})
  try{
    const base=await app.listen({host:'127.0.0.1',port:0})
    const post=(route:string,body:unknown,authorized=true)=>fetch(base+'/api/database/'+route,{method:'POST',headers:{'content-type':'application/json',...(authorized?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)})
    const scope={gameId:'warung-bakso',source:'simulator'}
    const exported=await post('export-scope',scope)
    assert.equal(exported.status,200)
    const archive=await exported.json() as {format:string;gameId:string;source:string;tables:Record<string,Record<string,unknown>[]>}
    assert.equal(archive.format,'liveplay-source-v1')
    assert.equal(archive.tables.viewer_profiles?.length,1)
    assert.equal(archive.tables.bakso_scores?.length,1)
    assert.equal((await post('clear-scope',scope,false)).status,401)
    assert.equal((await post('clear-scope',{...scope,source:'bad'})).status,400)
    assert.equal((await post('clear-scope',null)).status,400)
    const cleared=await post('clear-scope',scope)
    assert.equal(cleared.status,200)
    const {backupPath}=await cleared.json() as {backupPath:string}
    const {existsSync}=await import('node:fs')
    assert.equal(existsSync(backupPath),true,'backup lokal dibuat sebelum hapus')
    const sim=await (await post('inspect',scope)).json() as {totalUsers:number}
    const live=await (await post('inspect',{...scope,source:'tikfinity'})).json() as {totalUsers:number}
    assert.equal(sim.totalUsers,0)
    assert.equal(live.totalUsers,1)
    assert.equal((await post('import-scope',{...scope,archive:{...archive,source:'tikfinity'}})).status,400)
    assert.equal((await post('import-scope',{...scope,archive:{...archive,tables:{viewer_profiles:[{...archive.tables.viewer_profiles?.[0],source:'tikfinity'}]}}})).status,400)
    assert.equal((await post('import-scope',{...scope,archive})).status,200)
    assert.equal((await (await post('inspect',scope)).json() as {totalUsers:number}).totalUsers,1)
    assert.equal((await (await post('inspect',{...scope,source:'tikfinity'})).json() as {totalUsers:number}).totalUsers,1)
    const duplicate={...archive,tables:{...archive.tables,viewer_profiles:[archive.tables.viewer_profiles?.[0],archive.tables.viewer_profiles?.[0]]}}
    assert.equal((await post('import-scope',{...scope,archive:duplicate})).status,400,'impor gagal membatalkan transaksi')
    assert.equal((await (await post('inspect',scope)).json() as {totalUsers:number}).totalUsers,1)
    assert.equal((await post('clear-scope',{gameId:'panjat-pinang',source:'simulator'})).status,200)
    assert.equal((await (await post('inspect',scope)).json() as {totalUsers:number}).totalUsers,1,'game lain tidak menghapus Warung Bakso')
    assert.equal((await fetch(base+'/api/session/start',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:'{}'})).status,200)
    assert.equal((await post('clear-scope',scope)).status,409,'sesi aktif tidak boleh dimutasi')
    assert.equal((await fetch(base+'/api/session/pause',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:'{}'})).status,200)
    assert.equal((await post('import-scope',{...scope,archive})).status,409,'sesi jeda juga tidak boleh dimutasi')
    assert.equal((await (await post('inspect',scope)).json() as {totalUsers:number}).totalUsers,1)
  }finally{
    await app.close()
    const saved=new DatabaseSync(path)
    assert.equal((saved.prepare('SELECT config FROM presets WHERE game=?').get('keep-me') as {config:string}).config,'{"ok":true}')
    saved.close()
    rmSync(dir,{recursive:true,force:true})
  }
})
