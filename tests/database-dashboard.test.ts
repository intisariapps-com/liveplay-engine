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
  store.record('warung-bakso',{id:'join-1',source:'tikfinity',timestamp:1,user:{id:'u1',username:'Rani'},type:'JOIN',data:{}},'s1','accepted')
  store.record('warung-bakso',{id:'join-2',source:'simulator',timestamp:2,user:{id:'u2',username:'Budi'},type:'JOIN',data:{}},'s2','accepted')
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
    const data=await inspected.json() as {users:Array<{username:string;visits:number}>;totalUsers:number;leaderboard:Array<{username:string}>;tableCounts:Record<string,number>}
    assert.equal(data.totalUsers,1)
    assert.equal(data.users[0]?.username,'Rani')
    assert.equal(data.users[0]?.visits,1)
    assert.equal('userId' in data.users[0]!,false)
    assert.deepEqual(data.leaderboard.map(row=>row.username),['Rani'])
    assert.ok(data.tableCounts.viewer_profiles>=2)
    const simulator=await post('database/inspect',{gameId:'warung-bakso',source:'simulator',offset:0})
    const simData=await simulator.json() as {users:Array<{username:string}>;leaderboard:Array<{username:string}>}
    assert.deepEqual(simData.users.map(row=>row.username),['Budi'])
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
      assert.equal(Number((copy.prepare('SELECT COUNT(*) AS c FROM viewer_events').get() as {c:number}).c),2)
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
  assert.match(panel,/Leaderboard Poin Bakso/)
  assert.match(panel,/Unduh Backup SQLite/)
})
