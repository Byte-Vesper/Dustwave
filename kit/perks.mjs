import {readFileSync,existsSync} from 'node:fs'
const path=new URL('./books.local.json',import.meta.url)
const pages=existsSync(path)?JSON.parse(readFileSync(path,'utf8')).filter(r=>r.book==='Core'&&r.page>=59&&r.page<=73):[]
let joined='',offsets=[]
for(const {page,text} of pages){
 offsets.push({page,at:joined.length})
 joined+=text+' '
}
const headers=[...joined.matchAll(/([A-Z][A-Z ’!'\/]+?) Ranks?: (\d+) Requirements?: ((?:(?:STR|PER|END|CHA|INT|AGI|LCK|Level) \d+\+?|not a robot|None)(?:, )?)+/g)]
export const perks=headers.map(([full,raw,count,req],i)=>{
 const at=headers[i].index
 const name=raw.trim().replace(/^(PERKS LIST |DR )/,'').toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()).replace('’S','’s')
 const description=joined.slice(at+full.length,headers[i+1]?.index).trim()
 const needs=Object.fromEntries([...req.matchAll(/(STR|PER|END|CHA|INT|AGI|LCK) (\d+)/g)].map(m=>[m[1][0],+m[2]]))
 return {name,count:+count,req,needs,level:+(req.match(/Level (\d+)/)?.[1]||1),step:+(description.match(/level requirement increases by (\d+)/i)?.[1]||0),description,page:offsets.findLast(o=>o.at<=at).page}
})
export const perkInfo=Object.fromEntries(perks.map(x=>[x.name,x]))
