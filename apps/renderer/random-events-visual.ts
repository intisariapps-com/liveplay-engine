import * as T from 'three'

/** Aksen 3D ringan untuk drama V5; prop Corgi memakai rig yang sudah ada. */
export function createRandomEventsVisual(scene:T.Scene){
  const make=(color:number)=>new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.18})
  const sleepy=new T.Group()
  for(let i=0;i<3;i++){
    const bubble=new T.Mesh(new T.SphereGeometry(.11+i*.045,8,6),make(0xa5f3fc))
    bubble.position.set(-.6+i*.22,2.7+i*.35,-1.25)
    sleepy.add(bubble)
  }
  const treat=new T.Group()
  for(const x of [-2.8,-1.7,1.7,2.8]){
    const bowl=new T.Mesh(new T.TorusGeometry(.18,.055,6,14),make(0xfde047))
    bowl.rotation.x=Math.PI/2;bowl.position.set(x,1.1,1.35)
    treat.add(bowl)
  }
  const fortune=new T.Group()
  const spoon=new T.Mesh(new T.CylinderGeometry(.045,.045,1.2,8),make(0xfbbf24))
  spoon.rotation.z=.55;spoon.position.set(.95,2.55,-1.1)
  const ladle=new T.Mesh(new T.SphereGeometry(.24,10,8),make(0xfef08a))
  ladle.position.set(.63,2.05,-1.1)
  fortune.add(spoon,ladle)
  const rivalry=new T.Group()
  for(const x of [-.65,.65]){
    const crown=new T.Mesh(new T.ConeGeometry(.22,.34,6),make(0xfacc15))
    crown.position.set(x,3.6,-1.4);rivalry.add(crown)
  }
  const mission=new T.Mesh(new T.TorusGeometry(1.35,.08,8,24),make(0x38bdf8))
  mission.position.set(0,3.6,-1.8)
  const props=[sleepy,treat,fortune,rivalry,mission]
  for(const [index,prop] of props.entries()) prop.name=`sanjung-drama-${index}`
  scene.add(...props)
  let active=''
  function update(kind?:string){
    active=kind??''
    sleepy.visible=active==='chef-sleepy'
    treat.visible=active==='treat-warung'
    fortune.visible=active==='broth-fortune'
    rivalry.visible=active==='sultan-rivalry'
    mission.visible=active==='flash-mission'
  }
  function step(time:number){
    if(sleepy.visible) sleepy.position.y=.12*Math.sin(time*2)
    if(treat.visible) treat.rotation.y=.08*Math.sin(time*3)
    if(fortune.visible) fortune.rotation.z=.13*Math.sin(time*2.5)
    if(rivalry.visible) rivalry.rotation.y=time*.8
    if(mission.visible){mission.rotation.z=time*.9;mission.scale.setScalar(1+.08*Math.sin(time*4))}
  }
  function dispose(){
    for(const prop of props){
      prop.traverse(object=>{
        if(object instanceof T.Mesh){object.geometry.dispose();(object.material as T.Material).dispose()}
      })
      scene.remove(prop)
    }
  }
  update()
  return {update,step,dispose}
}
