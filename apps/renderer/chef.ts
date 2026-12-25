import * as T from 'three'
import {actor,meal,kitchenTools} from './art.ts'
import {tables} from './layout.ts'

export type ChefState=NonNullable<import('../../packages/client/index.ts').State['chef']>

const up=new T.Vector3(0,1,0)
const ease=(x:number)=>T.MathUtils.smoothstep(x,0,1)

export function chefStation(){
  const group=new T.Group(),chef=actor(-1),bowl=meal()
  const {arm,hand,ladle,cloth,glints}=kitchenTools()
  chef.scale.setScalar(1.03)
  group.add(chef,bowl,arm,hand,ladle,cloth,glints)
  const shoulder=new T.Vector3(),direction=new T.Vector3(),target=new T.Vector3()

  // Absolute phase progress keeps late-joining screens in sync without queued tweens.
  function pose(action:ChefState|undefined,leadMs:number,time:number){
    const phase=action?.phase??'idle'
    const p=action && action.durationMs>0 ? T.MathUtils.clamp((action.elapsedMs+leadMs)/action.durationMs,0,1) : 0
    const wave=Math.sin(Math.PI*p)
    let lean=0,reach=0,x=-.56,y=.96,z=-2.46,yaw=.28*Math.sin(time*2),rise=.044*Math.sin(time*4)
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
        const go=ease(Math.min(1,p/.3)), back=ease(Math.max(0,(p-.7)/.3))
        const travel=go*(1-back)
        const wipe=ease(Math.max(0,(p-.25)/.15))*ease(Math.max(0,(.75-p)/.15))
        const stroke=.35*Math.sin(6*Math.PI*p)
        x=T.MathUtils.lerp(-.56,tx,travel)
        y=T.MathUtils.lerp(.96,0,travel)
        z=T.MathUtils.lerp(-2.46,tz+.55,travel)
        yaw=p<.3?0:p>.7?Math.PI:Math.PI+.25*stroke
        lean=.22*wipe
        reach=wipe
        cloth.visible=wipe>.05
        cloth.position.set(tx+stroke,1.02,tz)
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
    }
    chef.position.set(x,y+rise,z)
    chef.rotation.set(lean,yaw,0)
    shoulder.set(.34,.68,0).multiplyScalar(1.03).applyQuaternion(chef.quaternion).add(chef.position)
    hand.position.set(.34,.49,.112).multiplyScalar(1.03).applyQuaternion(chef.quaternion).add(chef.position).lerp(target,reach)
    arm.position.copy(shoulder)
    direction.subVectors(hand.position,shoulder)
    arm.scale.y=direction.length()
    arm.quaternion.setFromUnitVectors(up,direction.normalize())
  }
  pose(undefined,0,0)
  return {group,pose,chef,bowl,cloth,glints,ladle}
}
