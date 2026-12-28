import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {reviewHistory} from '../scripts/review-comment-history.mjs'

test('historical evaluation separates LIVE/simulator, handles invalid rows, never exports raw records',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'history-test-'))
  try {
    const file=join(dir,'history.jsonl')
    writeFileSync(file,[{mode:'tikfinity',text:'bakso pedas @NamaRahasia',outcome:'accepted',userId:'secret-id'},{mode:'simulator',text:'jumbo',outcome:'accepted'},null].map(row=>JSON.stringify(row)).join('\n')+'\nnot-json')
    const r=await reviewHistory(file)
    assert.equal(r.selected,1)
    assert.equal(r.invalid,1)
    assert.equal(r.skipped,2)
    assert.equal(r.terms.find(x=>x.term==='pedas')?.comments,1)
    assert.doesNotMatch(JSON.stringify(r),/NamaRahasia|secret-id|jumbo/)
  } finally {rmSync(dir,{recursive:true,force:true})}
})
