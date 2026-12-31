import {isFypSafeText} from './anti-static.ts'

export type OtherChatIntent = 'OTHER_OFF_MENU'|'OTHER_HOW_TO'|'OTHER_GREET_BYE'|'OTHER_PRAISE'|'OTHER_RANDOM_SAFE'
export type OtherChatBucket = OtherChatIntent|'DROP_SILENT'
export type OtherChatKeyword = {bucket:OtherChatBucket;keyword:string;matchMode:'word'|'exact'|'substring'}

const normalize = (text:string) => text.normalize('NFKD').toLocaleLowerCase('id-ID').replace(/\s+/g,' ').trim()
const words = (text:string) => text.split(/[^\p{L}\p{N}]+/u).filter(Boolean)

function matches(text:string,rule:OtherChatKeyword):boolean {
  const keyword=normalize(rule.keyword)
  if(!keyword || keyword.length>80) return false
  if(rule.matchMode==='exact') return text===keyword
  if(rule.matchMode==='substring') return text.includes(keyword)
  const target=words(keyword)
  const input=words(text)
  return target.length>0 && input.some((_,index)=>target.every((part,offset)=>input[index+offset]===part))
}

/** Classifies only text that a game's command parser has already declined. */
export function classifyOtherChat(rawText:string,rules:readonly OtherChatKeyword[]=[]):OtherChatBucket {
  const text=normalize(rawText)
  if(!text || text.length>200 || (text.match(/\p{L}/gu)?.length??0)<2) return 'DROP_SILENT'
  if(/(?:https?:\/\/|www\.|\b[\w-]+\.(?:com|id|net|org)\b)/iu.test(text) || !isFypSafeText(text)) return 'DROP_SILENT'
  if(rules.some(rule=>rule.bucket==='DROP_SILENT' && matches(text,rule))) return 'DROP_SILENT'
  const custom=rules.find(rule=>rule.bucket!=='DROP_SILENT' && matches(text,rule))
  if(custom) return custom.bucket
  if(/\b(?:mie ayam|mi ayam|es teh|seblak|nasi goreng|kopi)\b/u.test(text)) return 'OTHER_OFF_MENU'
  if(/\b(?:mau ikut|ikut main|cara main|gimana main|menunya apa|mau pesan)\b/u.test(text)) return 'OTHER_HOW_TO'
  if(/\b(?:halo|hallo|hai|haii|bye|dadah|pamit)\b/u.test(text)) return 'OTHER_GREET_BYE'
  if(/\b(?:makasih|terima kasih|keren|mantap)\b/u.test(text)) return 'OTHER_PRAISE'
  return 'OTHER_RANDOM_SAFE'
}
