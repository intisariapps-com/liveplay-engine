import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {tables} from './layout.ts'

const cream=0xfff4cf, wood=0x8c4129, honey=0xe38b44, red=0xd9352b, dark=0x3c2123, teal=0x00857b
const mat = new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
// Bake colored pieces into one geometry per rigid body to limit draw calls.
function builder(){
  const parts:T.BufferGeometry[]=[]
  function add(shape:T.BufferGeometry,c:number,x:number,y:number,z:number){
    const geom = shape.index ? shape.toNonIndexed() : shape
    geom.deleteAttribute('uv')
    const colors=new T.BufferAttribute(new Float32Array(geom.getAttribute('position').count*3),3)
    const tint=new T.Color(c)
    for(let i=0;i<colors.count;i++) colors.setXYZ(i,tint.r,tint.g,tint.b)
    geom.setAttribute('color',colors)
    parts.push(geom)
    return {
      tilt(angle:number,roll=0){geom.rotateX(angle).rotateZ(roll).translate(x,y,z)},
      place(){geom.translate(x,y,z)}
    }
  }
  function box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0,roll=0){
    add(new T.BoxGeometry(w,h,d),c,x,y,z).tilt(tilt,roll)
  }
  function tub(c:number,x:number,y:number,z:number,r:number,h:number,base=r){
    add(new T.CylinderGeometry(r,base,h,16),c,x,y,z).place()
  }
  function ball(c:number,x:number,y:number,z:number,r:number,h=r,d=r){
    add(new T.IcosahedronGeometry(1,1).scale(r,h,d),c,x,y,z).place()
  }
  function bake(){
    const mesh=new T.Mesh(mergeGeometries(parts),mat)
    parts.forEach(g=>g.dispose())
    return mesh
  }
  return {box,tub,ball,bake}
}
function bowl(b:ReturnType<typeof builder>,x:number,y:number,z:number){
  b.tub(cream,x,y+.12,z,.34,.24,.19)
  b.tub(red,x,y+.2,z,.35,.04)
  b.tub(0xd87720,x,y+.25,z,.29,.025)
  for(let a=0;a<5;a++){
    b.ball(0xf3bb79,x+.15*Math.sin(1.26*a),y+.27,z+.15*Math.cos(1.26*a),.095)
  }
  b.ball(0x42a246,x,y+.32,z,.1,.06)
}
function plant(b:ReturnType<typeof builder>,x:number,y:number,z:number){
  for(let i=-2;i<=2;i++){
    b.ball(i%2?0x379452:0x85c447,x+i*.18,y+.39-Math.abs(i)*.1,z+(i%2)*.2,.24,.69)
    b.ball(i%2?0xff5962:0xffca3f,x+i*.18,y+.93-Math.abs(i)*.1,z+.17,.115)
  }
}
export function flowers(){
  const b=builder()
  plant(b,0,0,0)
  return b.bake()
}
export function market(){
  const b=builder(), {ball,tub,box}=b
  box(0x85bd66,0,-.24,3,40,.2,30)
  box(0xcf885a,0,-.14,5,11,.2,24)
  for(let i=-4;i<=4;i++) for(let j=-4;j<=10;j++){
    box((i+j)%2?0xffd599:0xffdfac,i*1.21,-.07,j*1.4,1.19,.14,1.38)
  }
  for(const sign of [-1,1]){
    for(let i=0;i<15;i++){
      // Buka celah gerbang masuk kiri (z=0..1) dan gerbang keluar kiri/kanan (z=5..6)
      if (sign === -1 && (i === 4 || i === 5)) continue
      if (i === 9 || i === 10) continue
      box(0xb56838,sign*5.24,.53,i-4,.26,1.14,.84)
      box(0xf1a757,sign*5.24,1.1,i-4,.33,.11,.9)
      ball(i%2?0x21865f:0x58ae54,sign*5.7,.9,i-4,.83,1.12)
    }
    for(const z of [-4, -3.6, 9.33]){
      const x=sign*4.18
      tub(0xbc512b,x,.33,z,.47,.62,.32)
      tub(0xf48748,x,.59,z,.53,.15)
      if(z===-3.6) continue
      plant(b,x,.63,z)
    }
    for(let i=0;i<4;i++){
      const x=(4.55+i*.3)*sign,z=-5-i*1.77
      tub(wood,x,1.5,z,.22,3.1)
      ball(i%2?0x3b9353:0x6cb341,x,3.34,z,1.55,1.85)
      ball(0x95ca54,x+.32,4.42,z,1.12)
    }
  }
  for(let i=-5;i<=5;i++){
    box(i%2?0xffaa67:0xf4ae82,i*2,1.15,-10.4,2,3+i%3,.9)
    box(0xee7053,i*2,2.75+(i%3)/2,-10.4,2,.35,1.3)
    box(0x7d6054,i*2,2,-9.91,.6,.68,.13)
  }
  // Wooden cart, split serving window, hanging menu boards and a striped canopy.
  box(wood,0,1.53,-4.16,6.9,3.1,.26)
  for(let i=-8;i<=8;i++) box(i%2?0xbf6037:0xcc6d3d,i*.404,1.5,-3.98,.39,3,.14)
  box(teal,0,.58,-2.26,6.89,1.16,1)
  for(let i=-7;i<=7;i++)box(0x17a598,i*.44,.6,-1.75,.39,.84,.08)
  for(const y of [.12,1.18])box(honey,0,y,-2.25,7.1,.19,1.27)
  for(const x of [-3.28,3.28]){
    box(wood,x,2.16,-2.36,.24,4.32,.25)
    box(honey,x,2.16,-2.2,.11,4.32,.07)
    for(const y of [1.39,2.55])box(cream,x,y,-2.36,.29,.2,.29)
    box(0x184b44,x*.68,2.06,-3.7,1.38,1.44,.16)
    for(let j=0;j<4;j++)box(j?cream:0xffc84b,x*.68,2.54-j*.28,-3.6,j?.74:1,.068,.04)
    for(let j=0;j<4;j++) bowl(b,x*.88,1.24+j*.1,-2.41)
  }
  for(let j=-5;j<=5;j++){
    const x=j*.678,c=j%2===0?cream:red
    box(c,x,4.56,-3.11,.682,.14,3.47,.32)
    box(c,x,3.86,-1.46,.682,.42,.16)
    ball(c,x,3.65,-1.46,.34,.2,.09)
  }
  box(wood,0,5.33,-2.58,5.95,1.49,.24)
  box(0xffb03d,0,5.33,-2.44,5.76,1.32,.09)
  box(red,0,5.33,-2.37,5.66,1.22,.07)
  for(const x of [-2.62,2.62])for(const y of [4.95,5.33,5.71])ball(cream,x,y,-2.3,.08)
  tub(0x778a95,1.87,1.58,-2.2,.64,.65,.58)
  tub(0xdce2d7,1.87,1.91,-2.2,.68,.1)
  tub(0xb85c26,1.87,1.97,-2.2,.57,.04)
  for(let i=0;i<8;i++)ball(0xf5ca89,1.87+.4*Math.sin(i),2,-2.2+.37*Math.cos(i),.13)
  for(const x of [-2.35,-2.05,-1.75]){
    tub(x===-2.05?red:0xec9220,x,1.48,-2.12,.125,.44)
    tub(cream,x,1.77,-2.12,.055,.19,.136)
  }
  return b.bake()
}
export function tableUnit(){
  const b=builder(), {ball,tub,box}=b
  ball(0xe3aa71,0,.012,-.27,1.19,.025,1.56)
  tub(wood,0,.4,0,.22,.8)
  tub(wood,0,.82,0,1,.16)
  tub(honey,0,.92,0,1,.07)
  box(red,0,.967,0,.55,.03,1.94)
  tub(0x179789,.43,1.17,-.24,.19,.39,.15)
  box(cream,.43,1.5,-.24,.038,.47,.038,0,.18)
  tub(wood,0,.23,-.92,.25,.46)
  tub(teal,0,.52,-.92,.48,.15)
  return b.bake()
}
/** Meja panjang ramping khas warung bakso tenda (6 kursi: 3 sisi kiri + 3 sisi kanan). */
export function longTableUnit(){
  const b=builder(), {box,tub}=b
  // Alas bayangan hangat & 3 pasang kaki kayu
  box(0xe3aa71,0,.012,0,2.25,.025,5.15)
  for (const dz of [-1.85, 0, 1.85]) {
    box(wood,-.34,.42,dz,.12,.84,.12)
    box(wood,.34,.42,dz,.12,.84,.12)
  }
  // Daun meja panjang ramping (lebar 0.92 agar 6 kursi kanan-kiri 100% di luar daun meja)
  box(wood,0,.86,0,.92,.12,4.95)
  box(honey,0,.935,0,.86,.05,4.88)
  box(red,0,.972,0,.32,.025,4.78)
  for (const dz of [-1.7, 0, 1.7]) {
    tub(0x179789,0,1.14,dz,.11,.28,.09)
    box(cream,0,1.38,dz,.028,.30,.028,0,.12)
  }
  // 6 bangku kursi di sisi KIRI (-0.85) & KANAN (+0.85) untuk 3 baris (z = -1.7, 0, +1.7)
  for (const dz of [-1.7, 0, 1.7]) {
    for (const dx of [-.85, .85]) {
      tub(wood,dx,.23,dz,.20,.46)
      tub(teal,dx,.50,dz,.40,.14)
    }
  }
  return b.bake()
}
export type ActorRig = {
  group: T.Group
  torso: T.Mesh
  eyes: T.Mesh
  happyEyes: T.Mesh
  leftHand: T.Mesh
  rightHand: T.Mesh
  clone(): ActorRig
}
function assembleRig(torsoSrc:T.Mesh,eyesSrc:T.Mesh,happySrc:T.Mesh,handSrc:T.Mesh,cloneMeshes:boolean):ActorRig{
  const torso=cloneMeshes?torsoSrc.clone():torsoSrc
  const eyes=cloneMeshes?eyesSrc.clone():eyesSrc
  const happyEyes=cloneMeshes?happySrc.clone():happySrc
  const leftHand=cloneMeshes?handSrc.clone():handSrc
  const rightHand=handSrc.clone()
  torso.position.set(0,0,0)
  torso.rotation.set(0,0,0)
  torso.scale.set(1,1,1)
  torso.visible=true
  eyes.position.set(0,1.092,.431)
  eyes.rotation.set(0,0,0)
  eyes.scale.set(1,1,1)
  eyes.visible=true
  happyEyes.position.set(0,1.095,.433)
  happyEyes.rotation.set(0,0,0)
  happyEyes.scale.set(1,1,1)
  happyEyes.visible=false
  leftHand.position.set(-.34,.49,.112)
  leftHand.rotation.set(0,0,0)
  leftHand.scale.set(1,1,1)
  leftHand.visible=true
  rightHand.position.set(.34,.49,.112)
  rightHand.rotation.set(0,0,0)
  rightHand.scale.set(1,1,1)
  rightHand.visible=true
  const group=new T.Group()
  group.add(torso,eyes,happyEyes,leftHand,rightHand)
  return {
    group,
    torso,
    eyes,
    happyEyes,
    leftHand,
    rightHand,
    clone:()=>assembleRig(torsoSrc,eyesSrc,happySrc,handSrc,true)
  }
}
export function actorRig(index:number,npc=false):ActorRig{
  const b=builder(),chef=index<0
  const skin=[0xfcb779,0xcb7746,0xe9a96d][Math.abs(index)%3]
  const npcPalette=[0x14b8a6,0xf97316,0xeab308,0x3b82f6,0xa855f7,0xec4899,0x22c55e,0x6366f1]
  const top=chef?cream:npc?npcPalette[Math.abs(index)%npcPalette.length]:[0xf1533d,0x078b91,0x9954be,0x4280c2,0xf9ac32][Math.abs(index)%5]
  b.tub(top,0,.55,0,.305,.52,.36)
  for(const x of [-.34,.34]) b.ball(top,x,.68,0,.146,.18)
  b.ball(skin,0,1.12,0,.493,.47,.456)
  b.ball(dark,0,1.32,-.081,.52,.37,.462)
  for(const x of [-.171,.171]) b.ball(0xf28265,x*1.61,1,.366,.07,.035,.032)
  b.ball(dark,0,.97,.43,.068,.022,.021)
  if(chef){
    b.box(red,0,.54,.28,.46,.44,.11)
    b.tub(cream,0,1.58,0,.471,.21)
    for(const x of [-.29,0,.29])b.ball(cream,x,1.76,0,.27,.28,.433)
  }else{
    b.ball(top,0,1.51,-.03,.51,.254,.46)
    b.ball(top,0,1.434,.36,.42,.063,.285)
  }
  const eb=builder()
  for(const x of [-.171,.171]) eb.ball(dark,x,0,0,.05,.068,.034)
  const hb=builder()
  for(const x of [-.171,.171]){
    hb.box(dark,x-.024,0,0,.058,.022,.034,0,.28)
    hb.box(dark,x+.024,0,0,.058,.022,.034,0,-.28)
  }
  const hnd=builder()
  hnd.ball(skin,0,0,0,.134)
  return assembleRig(b.bake(),eb.bake(),hb.bake(),hnd.bake(),false)
}
export function actor(index:number,npc=false):T.Mesh{
  const b=builder(),chef=index<0
  const skin=[0xfcb779,0xcb7746,0xe9a96d][Math.abs(index)%3]
  const npcPalette=[0x14b8a6,0xf97316,0xeab308,0x3b82f6,0xa855f7,0xec4899,0x22c55e,0x6366f1]
  const top=chef?cream:npc?npcPalette[Math.abs(index)%npcPalette.length]:[0xf1533d,0x078b91,0x9954be,0x4280c2,0xf9ac32][Math.abs(index)%5]
  b.tub(top,0,.55,0,.305,.52,.36)
  for(const x of [-.34,.34]){
    b.ball(top,x,.68,0,.146,.18)
    if(!chef || x<0)b.ball(skin,x,.49,.112,.134)
  }
  b.ball(skin,0,1.12,0,.493,.47,.456)
  b.ball(dark,0,1.32,-.081,.52,.37,.462)
  for(const x of [-.171,.171]){
    b.ball(dark,x,1.092,.431,.05,.068,.034)
    b.ball(0xf28265,x*1.61,1,.366,.07,.035,.032)
  }
  b.ball(dark,0,.97,.43,.068,.022,.021)
  if(chef){
    b.box(red,0,.54,.28,.46,.44,.11)
    b.tub(cream,0,1.58,0,.471,.21)
    for(const x of [-.29,0,.29])b.ball(cream,x,1.76,0,.27,.28,.433)
  }else{
    b.ball(top,0,1.51,-.03,.51,.254,.46)
    b.ball(top,0,1.434,.36,.42,.063,.285)
  }
  return b.bake()
}
export function meal(){
  const b=builder()
  bowl(b,0,0,0)
  return b.bake()
}

export function kitchenTools(){
  // Both arm and ladle are built along +Y for positioning between two joints.
  const arm=builder(),hand=builder(),ladle=builder(),cloth=builder(),glints=builder()
  arm.tub(cream,0,.5,0,.102,1,.13)
  hand.ball(0xcb7746,0,0,0,.137)
  ladle.ball(0xc4d9db,0,0,0,.19,.093,.17)
  ladle.tub(0xffeada,0,.42,0,.034,.84)
  ladle.tub(wood,0,.86,0,.057,.39)
  cloth.box(0x14cbcd,0,0,0,.56,.076,.4)
  for(const x of [-.2,.2]) cloth.box(cream,x,.04,0,.048,.012,.4)
  for(const x of [-.74,0,.74]){
    const y=x===0?.21:0
    glints.ball(0xffe566,x,y,0,.066,.23,.06)
    glints.ball(cream,x,y,0,.155,.055,.05)
  }
  return {arm:arm.bake(),hand:hand.bake(),ladle:ladle.bake(),cloth:cloth.bake(),glints:glints.bake()}
}
