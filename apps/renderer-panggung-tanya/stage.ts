import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {createWoodMaterial} from './materials.ts'
import {pickAutoCamAngle} from '../../packages/game-sdk/anti-static.ts'

export type PanggungShot = 'wide' | 'host' | 'question'
export type PanggungCameraPose = {mode: PanggungShot; position: [number, number, number]; lookAt: [number, number, number]}
const SHOTS = {
  wide: {position: [0.2, 2.65, 8.0], lookAt: [0, 1.85, 0]},
  host: {position: [-0.12, 2.55, 7.5], lookAt: [-0.05, 1.9, 0]},
  question: {position: [0.32, 2.65, 7.9], lookAt: [0.1, 1.95, 0]}
} satisfies Record<PanggungShot, Omit<PanggungCameraPose, 'mode'>>
export function getPanggungCameraPose(t: number): PanggungCameraPose {
  const mode = pickAutoCamAngle(Number.isFinite(t) ? t : 0, ['wide', 'host', 'question'] as const, 14)
  return {mode, ...SHOTS[mode]}
}

/** Teras bincang low-poly: furnitur besar, kayu hangat, tanaman dan kamera hero. */
export function createPanggungStage(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'panggung-tanya-stage'
  scene.add(root)
  function box(name: string, color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const wood = /deck|desk-top|wood-frame|window-frame|terrace-post|canopy-beam/.test(name)
    const material = wood ? createWoodMaterial(color) : new T.MeshStandardMaterial({color, roughness: .62})
    const radius = Math.min(w, h, d) * .22
    const mesh = new T.Mesh(new RoundedBoxGeometry(w,h,d,3,radius), material)
    mesh.name=name; mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; root.add(mesh); return mesh
  }
  function ball(color:number,x:number,y:number,z:number,sx:number,sy:number,sz:number) {
    const mesh=new T.Mesh(new T.SphereGeometry(1,28,20),new T.MeshStandardMaterial({color,roughness:.9}))
    mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;root.add(mesh);return mesh
  }
  box('panggung-platform',0xc79661,0,-.15,0,10,.3,9)
  for(let i=0;i<24;i++)box('deck-plank',i%2?0xd9ad79:0xe5bb87,0,.012,-4+i*.36,10,.035,.34)
  box('back-wall',0xf1ddbc,0,2,-2,8,4,.2)
  for(let i=0;i<16;i++)box('wall-slats',0xcc995f,-3.75+i*.5,1,-1.85,.025,1.85,.05)
  box('wall-trim',0x357c76,0,1.6,-1.8,8,.13,.13)
  box('window-frame',0x98683c,0,2.85,-1.8,3.7,1.65,.18)
  box('window-sky',0x92cbd3,0,2.85,-1.68,3.45,1.42,.04)
  ball(0xffdf96,1.12,3.16,-1.6,.3,.3,.04)
  for(let i=0;i<5;i++)ball(i%2?0x71a496:0x5f9384,-1.6+i*.8,2.27,-1.55,.65,.32,.04)
  for(const x of [-1.72,0,1.72])box('window-mullion',0xf7ecd6,x,2.85,-1.48,.06,1.47,.1)
  box('window-crossbar',0xf7ecd6,0,2.8,-1.45,3.45,.045,.08)
  for(const x of [-2.8,2.8]) {
    box('terrace-post',0x9a653e,x,2.05,-.4,.22,4.1,.24)
    box('post-foot',0x754d34,x,.15,-.4,.36,.3,.36)
  }
  box('canopy-beam',0xad794b,0,4.05,-.45,6,.22,.4)
  for(let i=0;i<13;i++)box('canopy-stripe',i%2?0xf5e5b9:0x5f9a8b,-2.8+i*.46,4.15,-.6,.45,.1,2.9)
  // Meja dan properti besar memberi acuan skala pada kamera hero.
  box('talk-desk-front',0x467e75,0,.66,.67,3.15,1.28,.65)
  for(let i=0;i<12;i++)box('desk-slats',0x68a69a,-1.4+i*.255,.65,1.01,.035,1.03,.025)
  box('desk-top',0xe4b477,0,1.34,.68,3.42,.16,.87)
  box('desk-plinth',0x245b59,0,.1,.67,3.25,.15,.76)
  box('desk-inlay',0xb59b67,0,.72,1.04,.68,.24,.045)
  box('book-cream',0xf3dfaf,.76,1.47,.62,.56,.09,.36)
  box('book-coral',0xcf735a,.79,1.55,.6,.47,.07,.3)
  const cup=new T.Mesh(new T.CylinderGeometry(.13,.1,.23,32,1,true),new T.MeshPhysicalMaterial({color:0xf8ecd2,roughness:.22,clearcoat:.5,side:T.DoubleSide}))
  cup.position.set(-.85,1.54,.68);cup.castShadow=true;root.add(cup)
  const coffee = new T.Mesh(new T.CircleGeometry(.105,32),new T.MeshStandardMaterial({color:0x4d2f20,roughness:.25}))
  coffee.rotation.x=-Math.PI/2;coffee.position.set(-.85,1.64,.68);root.add(coffee)
  const handle=new T.Mesh(new T.TorusGeometry(.09,.025,6,16),cup.material)
  handle.position.set(-1,1.55,.68);root.add(handle)
  const hostAnchor=new T.Group();hostAnchor.name='panggung-host-anchor';hostAnchor.position.set(-.4,0,-.1);root.add(hostAnchor)
  // Papan pertanyaan tetap kecil di sisi host; kartu isi mengikuti proyeksi 3D.
  const screen=new T.Group();screen.name='panggung-question-screen';screen.position.set(.65,2.15,-.42);root.add(screen)
  const board=box('question-wood-frame',0xc9945d,.65,2.15,-.5,1.4,1.1,.13)
  const panel=box('question-chalkboard',0x214f50,.65,2.15,-.42,1.24,.94,.035)
  screen.userData.frame=board;screen.userData.panel=panel
  const leaves:T.Mesh[]=[]
  for(const x of [-2.05,2.08]) {
    const pot=new T.Mesh(new T.CylinderGeometry(.32,.23,.52,12),new T.MeshStandardMaterial({color:0xc57c59}))
    pot.position.set(x,.29,.2);root.add(pot)
    box('plant-stem',0x58764a,x,.98,.2,.06,1.0,.06)
    for(let i=0;i<7;i++) {const a=i*2.4;const leaf=ball(i%2?0x5d975e:0x7bae72,x+Math.cos(a)*.22,.8+i*.13,.2+Math.sin(a)*.2,.3,.12,.19);leaf.rotation.z=a*.3;leaves.push(leaf)}
  }
  const bulbs:T.Mesh[]=[]
  for(let i=0;i<9;i++){const x=-2.4+i*.6; const y=3.7-.28*Math.cos(x*.5);ball(0x6a5341,x,y+.08,.5,.015,.12,.015);bulbs.push(ball(0xffdc91,x,y,.5,.055,.075,.055))}
  const ambientOrb=ball(0xffedc5,-2,2,.3,.035,.035,.035);ambientOrb.name='panggung-ambient-orb'
  const keyLight=new T.PointLight(0xffd6a3,8,12);keyLight.position.set(-2,4,3);root.add(keyLight)
  function update(elapsedSec:number){
    const t=Number.isFinite(elapsedSec)?Math.max(0,elapsedSec):0
    keyLight.color.setHex([0xffd6a3,0xffc68d,0xc5daff][Math.floor(t/40)%3])
    leaves.forEach((leaf,i)=>leaf.rotation.x=Math.sin(t*1.2+i)*.09)
    bulbs.forEach((bulb,i)=>bulb.scale.y=.075*(1+Math.sin(t*1.7+i)*.08))
    ambientOrb.position.y=2+Math.sin(t*1.6)*.16
  }
  function dispose(){
    const textures=new Set<T.Texture>()
    root.traverse(node=>{if(node instanceof T.Mesh){node.geometry.dispose();for(const m of Array.isArray(node.material)?node.material:[node.material]){
      if(m instanceof T.MeshStandardMaterial){if(m.map)textures.add(m.map);if(m.bumpMap)textures.add(m.bumpMap)}
      m.dispose()
    }}})
    for(const texture of textures)texture.dispose()
    root.removeFromParent()
  }
  update(0)
  return {root,hostAnchor,screen,ambientOrb,keyLight,update,dispose}
}
