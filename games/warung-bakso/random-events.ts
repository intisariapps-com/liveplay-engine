export const dramaKinds = ['chef-sleepy','hungry-corgi','treat-warung','broth-fortune','sultan-rivalry','flash-mission'] as const
export type DramaKind = typeof dramaKinds[number]
export type Drama = {id:number;kind:DramaKind;title:string;text:string;remainingMs:number;responded:boolean;stage?:'active'|'ending'}
const stories:Record<DramaKind,{title:string;text:string;ending:string}> = {
  'chef-sleepy':{title:'Koki Ngantuk',text:'Tap-tap biar koki semangat lagi!',ending:'Koki bangun dan tersenyum!'},
  'hungry-corgi':{title:'Corgi Lapar',text:'Corgi mengintip mangkuk bakso!',ending:'Corgi pamit sambil mengibaskan ekor!'},
  'treat-warung':{title:'Traktir Warung',text:'Warung meriah, semua ikut bersorak!',ending:'Koki berterima kasih pada semua!'},
  'broth-fortune':{title:'Ramalan Kuah',text:'Kuah hangat meramal hari cerah!',ending:'Semoga harimu menyenangkan!'},
  'sultan-rivalry':{title:'Takhta Sultan',text:'Dua jagoan warung saling salip!',ending:'Persaingan sehat bikin ramai!'},
  'flash-mission':{title:'Misi Kilat',text:'Tap dan follow untuk pesta lampu!',ending:'Misi usai, warung tetap ceria!'}
}
const success:Record<DramaKind,string>={
  'chef-sleepy':'Tap-tap membangunkan koki!','hungry-corgi':'Corgi makan bakso lalu berjoget!',
  'treat-warung':'Semua meja bersorak bersama!','broth-fortune':'Ramalan kuah disambut hangat!',
  'sultan-rivalry':'Takhta makin seru dan sportif!','flash-mission':'Misi kilat berhasil, lampu berpesta!'
}

/** Dipanggil hanya saat running; tidak memulai drama di tengah gift. */
export function createRandomEvents(intervalMs=70000,random:()=>number=Math.random) {
  let elapsed=0, sequence=0, active:Drama|undefined, ending:Drama|undefined
  let ended=0, responded=0
  function tick(ms:number,giftBusy:boolean,overload:number):boolean {
    let changed=false
    if(active && giftBusy) return false
    if(active){
      active.remainingMs=Math.max(0,active.remainingMs-ms)
      if(active.remainingMs===0){
        ended++
        if(active.responded) responded++
        ending={...active,text:active.responded?success[active.kind]:stories[active.kind].ending,remainingMs:4000,stage:'ending'}
        active=undefined;changed=true
      }
    } else if(ending){
      ending.remainingMs=Math.max(0,ending.remainingMs-ms)
      if(ending.remainingMs===0){ending=undefined;changed=true}
    }
    if(!active && !ending){
      elapsed+=ms
      if(elapsed>=intervalMs && !giftBusy && overload<0.5){
        elapsed=0
        const kind=dramaKinds[Math.min(5,Math.floor(random()*6))]
        active={id:++sequence,kind,title:stories[kind].title,text:stories[kind].text,remainingMs:30000,responded:false,stage:'active'}
        changed=true
      }
    }
    return changed
  }
  function react(kind:string){
    if(!active) return
    const needed:Record<DramaKind,readonly string[]>={
      'chef-sleepy':['LIKE'],'hungry-corgi':['COMMENT','LIKE','GIFT'],'treat-warung':['COMMENT','LIKE','GIFT'],
      'broth-fortune':['COMMENT'],'sultan-rivalry':['GIFT'],'flash-mission':['LIKE','FOLLOW','GIFT','COMMENT']
    }
    if(needed[active.kind].includes(kind)){active.responded=true;active.remainingMs=Math.min(active.remainingMs,1000)}
  }
  function snapshot(){return active ?? ending}
  function stats(){return {ended,responded}}
  function reset(){elapsed=0;sequence=0;active=undefined;ending=undefined;ended=0;responded=0}
  function setIntervalMs(value:number){intervalMs=Math.max(60000,Math.min(600000,value))}
  return {tick,react,snapshot,stats,reset,setIntervalMs}
}
