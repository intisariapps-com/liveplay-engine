import * as T from 'three'
import {actor,meal,kitchenTools} from './art.ts'
import {tables} from './layout.ts'

export type ChefState=NonNullable<import('../../packages/client/index.ts').State['chef']>
export type CounterServicePhase = 'ORDERING' | 'RECEIVING' | null
export type ChefServiceShot = {kind:'regular'|'vip';phase:'prepare'|'pickup'|'handoff'|'follow'|'return'}
export type ChefGiftKind = 'flower' | 'coffee' | 'party' | 'rain' | null

const up=new T.Vector3(0,1,0)
const ease=(x:number)=>T.MathUtils.smoothstep(x,0,1)

export type ChefCleanSample = {x: number; y: number; z: number; yaw: number; wipe: number; walking: boolean}

export function sampleChefFarewell(time: number) {
  return {
    x: 0,
    y: 0,
    z: 0.45,
    yaw: 0.14 * Math.sin(time * 2.5),
    rise: 0.06 * Math.abs(Math.sin(time * 4)),
    targetX: 0.55 + 0.25 * Math.sin(time * 8),
    targetY: 1.95 + 0.12 * Math.cos(time * 8),
    targetZ: 0.72
  }
}

function lerpNum(a: number, b: number, t: number) {
  return a + (b - a) * Math.max(0, Math.min(1, t))
}

export function sampleVipDelivery(seat:number,progress:number){
  const [tx,tz]=tables[seat]??tables[0]
  const side=tx<0?-1:1
  const outer=side*3.85
  const seatPoint:[number,number,number]=[tx,0,tz+.48]
  const path:[[number,number,number],[number,number,number],[number,number,number],[number,number,number],[number,number,number],[number,number,number],[number,number,number],[number,number,number],[number,number,number],[number,number,number],[number,number,number],[number,number,number]]=[
    [-.56,.96,-2.46],[-.56,1.30,-2.46],[outer,1.30,-2.46],[outer,0,-1.2],[outer,0,tz],seatPoint,seatPoint,[outer,0,tz],[outer,0,-1.2],[outer,1.30,-2.46],[-.56,1.30,-2.46],[-.56,.96,-2.46]
  ]
  const scaled=Math.max(0,Math.min(.999999,progress))*11
  const segment=Math.floor(scaled),local=scaled-segment
  const a=path[segment]!,b=path[segment+1]!
  return {x:lerpNum(a[0],b[0],local),y:lerpNum(a[1],b[1],local)+Math.abs(Math.sin(local*Math.PI))*0.08,z:lerpNum(a[2],b[2],local),yaw:Math.atan2(b[0]-a[0],b[2]-a[2]),walking:segment!==5}
}

export function sampleChefClean(seat: number, p: number): ChefCleanSample {
  const [tx] = tables[seat] ?? tables[0]
  const side = tx < 0 ? -1 : 1
  // Keluar memutar lewat samping gerobak (x = ±3.85, anti-tembus dinding depan ±3.44), lalu masuk lorong tengah (±1.45)
  const outerX = side * 3.85
  const aisleX = side * 1.45
  const start: [number, number, number] = [-.56, .96, -2.46]
  const backSide: [number, number, number] = [outerX, .2, -2.65]
  const frontSide: [number, number, number] = [outerX, 0, .85]
  const tableBack: [number, number, number] = [aisleX, 0, 2.65]
  const tableFront: [number, number, number] = [aisleX, 0, 6.35]
  const faceTable = side < 0 ? -Math.PI / 2 : Math.PI / 2

  function moveSeg(a: [number, number, number], b: [number, number, number], t: number): ChefCleanSample {
    const x = lerpNum(a[0], b[0], t)
    const y = lerpNum(a[1], b[1], t) + Math.abs(Math.sin(p * 36)) * .08
    const z = lerpNum(a[2], b[2], t)
    const yaw = Math.atan2(b[0] - a[0], b[2] - a[2])
    return {x, y, z, yaw, wipe: 0, walking: true}
  }

  if (p < .10) return moveSeg(start, backSide, p / .10)
  if (p < .18) return moveSeg(backSide, frontSide, (p - .10) / .08)
  if (p < .26) return moveSeg(frontSide, tableBack, (p - .18) / .08)
  if (p <= .74) {
    // Sapu mulus sepanjang 1 meja panjang (belakang z=2.65 -> depan z=6.35)
    const local = (p - .26) / .48
    const z = lerpNum(tableBack[2], tableFront[2], local)
    const wipe = Math.min(1, local / .14) * Math.min(1, (1 - local) / .14)
    return {x: aisleX, y: 0, z, yaw: faceTable, wipe, walking: false}
  }
  if (p < .82) return moveSeg(tableFront, frontSide, (p - .74) / .08)
  if (p < .90) return moveSeg(frontSide, backSide, (p - .82) / .08)
  return moveSeg(backSide, start, (p - .90) / .10)
}

export function chefStation(){
  const group=new T.Group(),chef=actor(-1),bowl=meal()
  const legs=[-1,1].map(side=>{
    const leg=new T.Group()
    leg.position.set(side*.15,.38,0)
    const pants=new T.Mesh(new T.CylinderGeometry(.075,.095,.30,8),new T.MeshLambertMaterial({color:0xeee6cf}))
    pants.position.y=-.14
    const shoe=new T.Mesh(new T.BoxGeometry(.15,.075,.23),new T.MeshLambertMaterial({color:0x392825}))
    shoe.position.set(0,-.31,.07)
    leg.add(pants,shoe)
    chef.add(leg)
    return leg
  })
  const {arm,hand,ladle,cloth,glints}=kitchenTools()
  chef.scale.setScalar(1.03)
  // Ekspresi wajah koki untuk Cabai (merah + mulut terbuka) dan Salju (kebiruan menggigil)
  const spicyFace = new T.Group()
  const redCheeks = new T.Mesh(
    new T.SphereGeometry(.505, 12, 10),
    new T.MeshBasicMaterial({color: 0xef4444, transparent: true, opacity: .45})
  )
  redCheeks.position.set(0, 1.11, .02)
  const openMouth = new T.Mesh(
    new T.SphereGeometry(.12, 8, 8),
    new T.MeshBasicMaterial({color: 0x450a0a})
  )
  openMouth.scale.set(1.15, 1.35, .65)
  openMouth.position.set(0, .95, .445)
  spicyFace.add(redCheeks, openMouth)
  spicyFace.visible = false
  const coldFace = new T.Mesh(
    new T.SphereGeometry(.505, 12, 10),
    new T.MeshBasicMaterial({color: 0x38bdf8, transparent: true, opacity: .4})
  )
  coldFace.position.set(0, 1.11, .02)
  coldFace.visible = false
  chef.add(spicyFace, coldFace)
  group.add(chef,bowl,arm,hand,ladle,cloth,glints)
  const shoulder=new T.Vector3(),direction=new T.Vector3(),target=new T.Vector3()

  // Absolute phase progress keeps late-joining screens in sync without queued tweens.
  function pose(
    action: ChefState | undefined,
    leadMs: number,
    time: number,
    service: CounterServicePhase = null,
    giftKind: ChefGiftKind = null,
    giftKey: string | null = null,
    turbo = false,
    closingFarewell = false,
    vipDelivery?: {seat:number;progress:number;handedOff?:boolean},
    serviceShot?: ChefServiceShot
  ){
    const phase=action?.phase??'idle'
    const tAnim = turbo ? time * 2 : time
    const p=action && action.durationMs>0 ? T.MathUtils.clamp((action.elapsedMs+leadMs)/action.durationMs,0,1) : 0
    const wave=Math.sin(Math.PI*p)
    let lean=0,reach=0,x=-.56,y=.96,z=-2.46,yaw=.28*Math.sin(tAnim*2),rise=.044*Math.sin(tAnim*4)
    spicyFace.visible = giftKey === 'chili'
    coldFace.visible = giftKey === 'snow'
    bowl.position.set(0,1.28,-2)
    cloth.visible=phase==='clean' && p>.09 && p<.91
    ladle.visible=phase==='cook' && p>.06 && p<.94
    glints.visible=phase==='done' && p<1
    if(phase==='prepare'){
      const lift=ease((p-.1)/.65)
      bowl.position.set(.71*lift,1.28+.31*Math.sin(Math.PI*lift),-2-.12*lift)
      x+=1.45*ease(p)
      lean=.14*wave
      yaw=.33
      reach=ease(p/.15)*ease((1-p)/.26)
      target.copy(bowl.position).add(direction.set(-.13,.22,-.22))
    }else if(phase==='cook'){
      const angle=6*Math.PI*p
      const stir=ease(p/.17)*ease((1-p)/.17)
      const back=ease((p-.78)/.22)
      x+=1.45*(1-back)+.06*stir*Math.sin(angle)
      yaw=.33+.22*stir
      lean=.07*stir
      bowl.position.set(.71*(1-back),1.28+.19*Math.sin(Math.PI*back),-2-.12*(1-back))
      ladle.position.set(1.87+.28*Math.sin(angle),2.03+.22*(1-stir),-2.2+.26*Math.cos(angle))
      target.set(x+.52,2.13+.06*Math.cos(angle),-2.37+.13*Math.sin(angle))
      reach=ease(p/.07)*ease((1-p)/.09)
      direction.subVectors(target,ladle.position)
      ladle.scale.y=direction.length()/.91
      ladle.quaternion.setFromUnitVectors(up,direction.normalize())
    }else if(phase==='clean'){
      const seat=action?.targetSeat
      if(seat!==undefined && tables[seat]){
        const [tx,tz]=tables[seat]
        const s=sampleChefClean(seat,p)
        const stroke=.35*Math.sin(6*Math.PI*p)
        x=s.x
        y=s.y
        z=s.z
        yaw=s.walking?s.yaw:s.yaw+.2*stroke
        lean=.22*s.wipe
        reach=s.wipe
        cloth.visible=s.wipe>.05
        const tableCenterX = tx < 0 ? -2.95 : 2.95
        cloth.position.set(tableCenterX + stroke * .55, 1.02, s.z)
        cloth.rotation.y=.24*Math.sin(10*Math.PI*p)
        target.copy(cloth.position).y+=.14
      }else{
        const wipe=ease(p/.16)*ease((1-p)/.16)
        const stroke=.72*Math.sin(5*Math.PI*p)
        bowl.position.x=-1.18*wipe
        cloth.position.set(.09+stroke,1.315,-2.12+.17*Math.cos(5*Math.PI*p))
        cloth.rotation.y=.24*Math.sin(10*Math.PI*p)
        x+=wipe*(.2+stroke*.74)
        yaw=.26*stroke
        lean=.18*wipe
        reach=wipe
        target.copy(cloth.position).y+=.144
      }
    }else if(phase==='inspect'){
      const pts:[number,number,number][]=[[-.56,.96,-2.46],...tables.map(([tx,tz]):[number,number,number]=>[tx,0,tz+.55]),[-.56,.96,-2.46]]
      const seg=Math.min(pts.length-2,Math.floor(p*(pts.length-1)))
      const sp=ease((p*(pts.length-1))-seg)
      const [ax,ay,az]=pts[seg], [bx,by,bz]=pts[seg+1]
      x=T.MathUtils.lerp(ax,bx,sp)
      y=T.MathUtils.lerp(ay,by,sp)
      z=T.MathUtils.lerp(az,bz,sp)
      yaw=Math.atan2(bx-ax,bz-az)+.2*Math.sin(10*Math.PI*p)
      lean=.14*Math.sin(8*Math.PI*p)
    }else if(phase==='done'){
      rise+=.16*wave
      reach=wave
      target.set(.08,2.23+.13*Math.sin(5*Math.PI*p),-2.28)
      glints.position.set(-.12,2.23+.5*p,-1.75)
      glints.scale.setScalar(wave)
    }else if(phase==='idle' && closingFarewell){
      const f=sampleChefFarewell(time)
      x=f.x
      y=f.y
      z=f.z
      rise+=f.rise
      lean=0.05
      yaw=f.yaw
      reach=0.95
      target.set(f.targetX,f.targetY,f.targetZ)
    }else if(phase==='idle' && service==='ORDERING'){
      x=-0.22
      lean=0.11+0.04*Math.sin(time*6)
      yaw=0.12*Math.sin(time*4)
      reach=0.45
      target.set(0.05,1.55,-1.95)
    }else if(phase==='idle' && service==='RECEIVING'){
      x=0.68
      yaw=0.28
      lean=0.08
      ladle.visible=true
      const stirAngle=tAnim*7
      ladle.position.set(1.87+0.22*Math.sin(stirAngle),2.02+0.08*Math.abs(Math.cos(stirAngle)),-2.2+0.2*Math.cos(stirAngle))
      reach=0.9
      target.set(x+0.5,2.12,-2.32)
      direction.subVectors(target,ladle.position)
      ladle.scale.y=direction.length()/.91
      ladle.quaternion.setFromUnitVectors(up,direction.normalize())
      bowl.position.set(0.18,1.32,-1.86)
    }else if(phase==='idle' && giftKey==='lightning'){
      x=-0.72
      rise+=0.18
      lean=-0.16
      yaw=0.4*Math.sin(time*14)
      reach=0.9
      target.set(-0.62,2.15,-2.25)
    }else if(phase==='idle' && giftKey==='snow'){
      x=-0.56+0.09*Math.sin(time*22)
      rise+=0.03
      lean=0.14
      yaw=0.18*Math.sin(time*18)
      reach=0.6
      target.set(-0.45,1.62,-2.12)
    }else if(phase==='idle' && giftKey==='nightparty'){
      x=-0.28
      rise+=0.09
      lean=0.1
      yaw=0.25*Math.sin(time*3.2)
      reach=0.86
      target.set(0.05,1.98,-1.92)
    }else if(phase==='idle' && giftKey==='tornado'){
      x=-0.42+0.12*Math.sin(time*10)
      rise+=0.02
      lean=0.24
      yaw=-0.22+0.25*Math.sin(time*8)
      reach=0.82
      target.set(-0.32,2.05,-2.15)
    }else if(phase==='idle' && giftKey==='chili'){
      x=-0.38
      rise+=0.2+0.08*Math.abs(Math.sin(time*14))
      lean=-0.12
      yaw=0.45*Math.sin(time*12)
      reach=0.92
      target.set(-0.18,2.22,-1.95)
    }else if(phase==='idle' && giftKey==='giantbakso'){
      x=-0.78
      rise+=0.12
      lean=-0.2
      yaw=0.15
      reach=0.88
      target.set(-0.35,2.28,-2.1)
    }else if(phase==='idle' && giftKey==='antigrav'){
      x=-0.52
      rise+=0.14+0.06*Math.sin(time*3)
      lean=-0.18
      yaw=0.2*Math.sin(time*2.5)
      reach=0.9
      target.set(0.1,2.38,-2.05)
    }else if(phase==='idle' && giftKey==='corgi'){
      x=-0.12+0.24*Math.sin(time*6)
      rise+=0.08
      lean=0.18
      yaw=0.55*Math.sin(time*4)
      reach=0.84
      target.set(0.25*Math.sin(time*4),1.72,-1.85)
    }else if(phase==='idle' && giftKey==='drone'){
      x=-0.34
      rise+=0.1
      lean=-0.1
      yaw=0.35*Math.sin(time*2.6)
      reach=0.92
      target.set(0.18,2.24,-1.88)
    }else if(phase==='idle' && giftKey==='moneygun'){
      x=-0.2
      rise+=0.16+0.06*Math.abs(Math.sin(time*6))
      lean=-0.06
      yaw=0.22*Math.sin(time*4.5)
      reach=0.94
      target.set(-0.05,2.34,-1.96)
    }else if(phase==='idle' && giftKey==='galaxy'){
      // Lompat salto 360° penuh di udara saat gift Galaxy (Blueprint V3)
      const flipPhase = ((time * 1.45) % 1 + 1) % 1
      x=-0.56
      rise+=0.34+0.68*Math.sin(flipPhase*Math.PI)
      lean=-flipPhase*Math.PI*2
      yaw=0.35*Math.sin(time*3.2)
      reach=0.95
      target.set(0,2.42+0.5*Math.sin(flipPhase*Math.PI),-2.1)
    }else if(phase==='idle' && giftKind==='flower'){
      x=-0.18
      rise+=0.08
      lean=0.16
      yaw=0.22*Math.sin(time*3)
      reach=0.85
      target.set(-0.08,1.88,-1.92)
    }else if(phase==='idle' && giftKind==='coffee'){
      x=-0.32
      rise+=0.11
      lean=-0.06
      yaw=-0.18+0.14*Math.sin(time*4)
      reach=0.92
      target.set(0.32,2.08+0.06*Math.sin(time*5),-1.98)
    }else if(phase==='idle' && (giftKind==='rain' || giftKind==='party')){
      rise+=0.14+0.07*Math.abs(Math.sin(time*6))
      lean=-0.04
      yaw=0.35*Math.sin(time*5)
      reach=0.88
      target.set(-0.12,2.18,-2.05)
    }
    let walking=false
    if(vipDelivery){
      const sample=sampleVipDelivery(vipDelivery.seat,vipDelivery.progress)
      x=sample.x;y=sample.y;z=sample.z;yaw=sample.yaw;lean=.06*Math.sin(time*5);rise=0
      walking=sample.walking
      reach=.7
      target.set(x+.32,y+.68,z+.38)
    }
    chef.position.set(x,y+rise,z)
    chef.rotation.set(lean,yaw,0)
    legs.forEach((leg,index)=>{leg.rotation.x=walking ? .48*Math.sin(time*11+index*Math.PI) : 0})
    shoulder.set(.34,.68,0).multiplyScalar(1.03).applyQuaternion(chef.quaternion).add(chef.position)
    hand.position.set(.34,.49,.112).multiplyScalar(1.03).applyQuaternion(chef.quaternion).add(chef.position).lerp(target,reach)
    if(vipDelivery){
      bowl.visible=!vipDelivery.handedOff
      if(!vipDelivery.handedOff) bowl.position.set(hand.position.x,hand.position.y+.13,hand.position.z-.02)
    }else bowl.visible=!(serviceShot?.kind==='regular'&&serviceShot.phase!=='prepare')
    arm.position.copy(shoulder)
    direction.subVectors(hand.position,shoulder)
    arm.scale.y=direction.length()
    arm.quaternion.setFromUnitVectors(up,direction.normalize())
  }
  pose(undefined,0,0)
  return {group,pose,chef,bowl,cloth,glints,ladle,hand,legs}
}
