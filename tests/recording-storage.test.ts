import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, readdirSync, rmSync, readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {saveEvaluationRecording} from '../apps/server/recording.ts'

test('recording archives retain five distinct uploads and latest per game', t=>{
  const root=mkdtempSync(join(tmpdir(),'liveplay-archives-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  for(let i=0;i<7;i++) saveEvaluationRecording(root,'warung-bakso',Buffer.alloc(64,i))
  const dir=join(root,'warung-bakso')
  assert.equal(readdirSync(dir).filter(name=>name.startsWith('eval-')).length,5)
  assert.deepEqual(readFileSync(join(dir,'latest-eval.webm')),Buffer.alloc(64,6))
  assert.throws(()=>saveEvaluationRecording(root,'../escape',Buffer.alloc(64)))
})
