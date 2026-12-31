import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createPanjatDialogueStore} from '../games/panjat-pinang/dialogue-store.ts'

const categories=['OTHER_OFF_MENU','OTHER_HOW_TO','OTHER_GREET_BYE','OTHER_PRAISE','OTHER_RANDOM_SAFE'] as const

test('Warung other-chat categories seed without affecting Panjat and preserve operator choices',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const warung=createDialogueStore(db)
    const panjat=createPanjatDialogueStore(db)
    for(const category of categories){
      assert.ok(warung.categories.includes(category))
      const rows=warung.list(category)
      assert.ok(rows.length>=3,category)
      assert.ok(rows.every(row=>row.template.length<=78 && !row.template.includes('{rawText}')))
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dialogue_entries WHERE game_id=? AND category=?').get('panjat-pinang',category)?.n,0)
    }
    const first=warung.list('OTHER_HOW_TO')[0]
    assert.equal(warung.setEnabled(first.id,false),true)
    const before=warung.count()
    const panjatBefore=panjat.count()
    createDialogueStore(db)
    assert.equal(warung.count(),before)
    assert.equal(warung.list('OTHER_HOW_TO').find(row=>row.id===first.id)?.enabled,false)
    assert.equal(panjat.count(),panjatBefore)
  }finally{db.close()}
})
