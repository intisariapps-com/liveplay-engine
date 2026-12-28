import {createReadStream} from 'node:fs'
import {createInterface} from 'node:readline'
import {pathToFileURL} from 'node:url'
import {sanitizeCommentText} from '../apps/server/chat-eval.ts'

// Local review only: incoming comments are evidence, never executable dialogue packs.
export async function reviewHistory(file, mode='tikfinity') {
  if(!['tikfinity','simulator','all'].includes(mode)) throw Error('Mode harus tikfinity, simulator, atau all')
  const input=createReadStream(file,{encoding:'utf8'})
  const lines=createInterface({input,crlfDelay:Infinity})
  let selected=0,invalid=0,skipped=0
  const outcomes={},terms=new Map()
  try {
    for await(const line of lines){
      let row
      try {row=JSON.parse(line)} catch {invalid++;continue}
      if(!row || typeof row.text!=='string' || typeof row.outcome!=='string' || !['tikfinity','simulator'].includes(row.mode) || (mode!=='all' && row.mode!==mode)){skipped++;continue}
      selected++
      outcomes[row.outcome]=(outcomes[row.outcome]??0)+1
      // Export aggregate vocabulary, never viewer IDs or raw comment bodies.
      const text=sanitizeCommentText(row.text).replace(/@penonton/g,' ')
      for(const word of new Set(text.toLowerCase().match(/\p{L}{3,}/gu)??[])) terms.set(word,(terms.get(word)??0)+1)
    }
  } finally {lines.close();input.destroy()}
  return {mode,selected,invalid,skipped,outcomes,terms:[...terms].sort((a,b)=>b[1]-a[1]).slice(0,30).map(([term,comments])=>({term,comments})),reviewRequired:true}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2]) throw Error('Usage: node scripts/review-comment-history.mjs logs/chat-eval-warung-bakso.jsonl [tikfinity|simulator|all]')
  console.log(JSON.stringify(await reviewHistory(process.argv[2],process.argv[3]),null,2))
}
