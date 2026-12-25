type Point = [number, number]
export const tables:Point[] = [[-2.85,1.85],[2.8,1.85],[-2.85,6.2],[2.8,6.2]]
export function projectSeat(seat:number|null):Point {
  const [x,z]=tables[seat??0]??tables[0]
  return [x,z+1.02]
}
export function position(phase:string,seat:number|null,index:number):Point {
  switch (phase){
    case 'SPAWN':return [-6.2,.45]
    case 'EATING':
    case 'WALK_TO_SEAT':return projectSeat(seat)
    case 'ORDERING':
    case 'RECEIVING':return [0,-.64]
    case 'LEAVING':return [Math.sign(projectSeat(seat)[0])*7,projectSeat(seat)[1]+2]
    default:
      if (index < 5) return [1.8 - index * 1.1, .45]
      if (index < 10) return [2.2 - (index - 5) * 1.1, 4.05]
      return [-6.2 - (index - 10) * 1.1, .45]
  }
}
