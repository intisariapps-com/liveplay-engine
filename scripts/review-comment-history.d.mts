export function reviewHistory(file:string,mode?:string):Promise<{
  mode:string;selected:number;invalid:number;skipped:number;outcomes:Record<string,number>;
  terms:{term:string;comments:number}[];reviewRequired:boolean
}>
