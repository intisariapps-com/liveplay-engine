type Point = [number, number]
/** 6 kursi makan pada 2 meja panjang kiri (x=-2.85) & kanan (x=+2.85) berjejer z=2.85, 4.55, 6.25. */
export const tables:Point[] = [
  [-2.85, 2.85], [2.85, 2.85],
  [-2.85, 4.55], [2.85, 4.55],
  [-2.85, 6.25], [2.85, 6.25]
]
export const longTableCenters:Point[] = [[-2.85, 4.55], [2.85, 4.55]]
export function projectSeat(seat:number|null):Point {
  const [x,z]=tables[seat??0]??tables[0]
  return [x,z-0.85]
}
export function position(phase:string,seat:number|null,index:number):Point {
  switch (phase){
    case 'SPAWN':return [-5.8,.75]
    case 'EATING':
    case 'WALK_TO_SEAT':return projectSeat(seat)
    case 'ORDERING':
    case 'RECEIVING':return [0,-.64]
    case 'LEAVING':return [Math.sign(projectSeat(seat)[0])*6.4,5.5]
    default:
      if (index < 5) return [1.75 - index * 1.12, index % 2 === 0 ? .55 : 1.12]
      if (index < 10) return [index % 2 === 0 ? .65 : -.65, 2.35 + (index - 5) * .75]
      return [-5.8 - (index - 10) * 1.1, .75]
  }
}
