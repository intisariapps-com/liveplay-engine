import type {ChefSnapshot} from '../../games/warung-bakso/activity.ts'
import type {SessionStatus} from '../../packages/game-sdk/index.ts'

export type HostAction='cook'|'clean'
export function hostCommand(sessionId:string,action:HostAction){
  return {sessionId,action,requestId:crypto.randomUUID()}
}

const phases={
  idle:'Siap bekerja', prepare:'Menyiapkan bahan', cook:'Memasak bakso',
  clean:'Membersihkan meja', inspect:'Memeriksa meja', done:'Selesai'
}
export function chefControl(chef:ChefSnapshot|undefined,status:SessionStatus,blocked:boolean){
  const phase=chef ? phases[chef.phase] : 'Koki tidak tersedia'
  const label=status==='paused' ? phase+' · Dijeda' :
    status==='ready' ? 'Mulai sesi dahulu' : status==='destroyed' ? 'Sesi selesai' : phase
  const progress=!chef || chef.phase==='idle' ? null :
    chef.phase==='done' ? 100 : Math.floor(100*chef.elapsedMs/chef.durationMs)
  return {disabled:blocked || status!=='running' || chef?.phase!=='idle',label,progress}
}
