import {readFileSync,existsSync} from 'node:fs'
import {winterPlayerPages} from './winter.mjs'
const file=new URL('./books.local.json',import.meta.url)
const pages=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[]
pages.push(...winterPlayerPages)
export const corePage=n=>pages.find(p=>p.book==='Core'&&p.page===n)?.text||''
const stop=new Set('the this that them those these there for with from some are have her his its our him and but let can how about who what when where which into try around you your their any has did was does using make take want will need could like look please rule rules fallout check ask seat1 seat2 turn roll test then while before after player going'.split(' '))
export function terms(s){
 return (s.toLowerCase().match(/[a-z0-9]+/g)||[]).filter(w=>(w.length>=3||['ap','dr','hp'].includes(w))&&!stop.has(w)).map(w=>w.length>4?w.replace(/s$/,''):w)
}
import {shelf} from './custom136.mjs'
function index(pages){
const chunks=[],freq=new Map()
for(const {text,...ref} of pages){
 for(let start=0;start<text.length;){
  const end=start+820>=text.length?text.length:text.lastIndexOf(' ',start+820)
  const sample=text.slice(start,end>start?end:start+820)
  const counts=new Map()
  for(const x of terms(sample))counts.set(x,(counts.get(x)||0)+1)
  for(const x of counts.keys())freq.set(x,(freq.get(x)||0)+1)
  chunks.push({...ref,text:sample,counts})
  if(start+sample.length>=text.length)break
  start+=Math.max(300,sample.length-145)
  const next=text.indexOf(' ',start)
  if(next>=0)start=next+1
 }
}
return {chunks,freq}
}
const base=index(pages)
export const library={pages:pages.length,books:[...new Set(pages.map(p=>p.book))]}
const starterRules=[]
export function search(query,limit=4,adventure){
 const words=new Set(terms(query).slice(-65))
 const phrase=query.trim().toLowerCase()
 if(!words.size)return []
 const matches=[]
 const local=shelf()
 if(local.pages.length&&!local.index)local.index=index(local.pages)
 for(const {chunks,freq} of local.index?[base,local.index]:[base])for(const c of chunks){
  let score=0,hits=0
  for(const w of words){
   const n=c.counts.get(w)
   if(!n)continue
   hits++
   score+=Math.log(1+chunks.length/freq.get(w))*n*2.3/(n+1.3)
  }
  if(!hits)continue
  if(phrase.length>=4&&c.text.toLowerCase().includes(phrase))score+=12
  if(phrase.length>=4&&c.text.includes(phrase.toUpperCase()))score+=6
  if(/stimpak|first aid|stabiliz|healing/i.test(query)&&((c.book==='Core'&&[33,34,170].includes(c.page))||(c.book==='Quickstart'&&[27,28].includes(c.page))))score*=1.9
  score*=1+Math.min(5,hits)*.22
  if(c.book==='Core')score*=1.06
  matches.push({c,score})
 }
 const best=adventure==='starter'?starterRules.filter(([pattern])=>pattern.test(query)).slice(0,Math.min(limit,2)).map(([,page,text])=>({book:'Starter Rules',page,pdf:page,text})):[]
 if(best.length>=limit)return best
 for(const {c} of matches.sort((a,b)=>b.score-a.score)){
  if(best.some(r=>r.book===c.book&&r.page===c.page))continue
  const {counts,...ref}=c
  best.push(ref)
  if(best.length>=limit)break
 }
 return best
}
export function ruleQuery(text){
 const extras=[]
 for(const [pattern,words] of [
  [/heal|wound|stabili|dying|stimpak|first aid/i,'medicine first aid healing'],
  [/shoot|fir(e|ing)|rifle|pistol|attack/i,'ranged attack ammunition difficulty'],
  [/lock|safe|door/i,'lockpick'],
  [/sneak|stealth|hide/i,'sneak opposed'],
  [/repair|fix|rebuild/i,'repair equipment'],
  [/radiat|rads/i,'radiation damage'],
  [/persuad|convince/i,'speech'],
  [/complication/i,'complication skill'],
  [/perk/i,'perk requirements']
 ])if(pattern.test(text))extras.push(words)
 return text+' '+extras.join(' ')
}
