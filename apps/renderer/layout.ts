type Point = [number, number]
export const tables:Point[] = [[-2.85,1.85],[2.8,1.85],[-2.85,6.2],[2.8,6.2]]
export function projectSeat(seat:number|null):Point {
  const [x,z]=tables[seat??0]??tables[0]
  return [x,z+1.02]
}
export function position(phase:string,seat:number|null,index:number):Point {
  switch (phase){
    case 'SPAWN':return [0,15]
    case 'EATING':
    case 'WALK_TO_SEAT':return projectSeat(seat)
    case 'ORDERING':
    case 'RECEIVING':return [0,-.64]
    case 'LEAVING':return [Math.sign(projectSeat(seat)[0])*7,projectSeat(seat)[1]+2]
    default:return [index%2===0?-.39:.39,1.48+index*2.15]
  }
}
