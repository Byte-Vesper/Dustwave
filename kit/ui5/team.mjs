import {testTarget} from './items.mjs'

// Core pp. 16–17. A helper never rescues a pool with no successes.
export const critical=(p,skill)=>p.tags.includes(skill)?Math.max(1,p.ranks[skill]):1
export const score=(face,target,crit)=>face<=crit?2:face<=target?1:0
export function aidRoll(p,aid,face){
 const {skill,attr}=aid,target=testTarget(p,attr,skill)
 const comp=face===20||face===19&&!!p.traits?.includes('Heavy Handed')&&['Unarmed','Melee Weapons'].includes(skill)
 return {...aid,target,face,hits:score(face,target,critical(p,skill)),complications:Number(comp)}
}
export function combine(lead,aid,difficulty){
 const counted=lead.hits>0?aid.hits:0,hits=lead.hits+counted
 return {...lead,hits,comp:lead.comp+aid.complications,ok:hits>=difficulty,gain:Math.max(0,hits-difficulty),assist:{...aid,counted,leadHits:lead.hits}}
}
function distribution(p,a,k){
 const counts=[0,0,0],target=testTarget(p,a,k),crit=critical(p,k)
 for(let i=1;i<=20;i++)counts[score(i,target,crit)]++
 return counts.map(n=>n/20)
}
// Enumerate success totals instead of sampling. The preview consumes no dice.
export function chances(p,a,k,d,helper,aid){
 const face=distribution(p,a,k),support=aid?distribution(helper,aid.attr,aid.skill):[1]
 let pool=[1]
 const results=[]
 for(let n=1;n<=5;n++){
  const next=Array(pool.length+2).fill(0)
  pool.forEach((v,i)=>face.forEach((w,j)=>next[i+j]+=v*w))
  pool=next
  if(n===1)continue
  let prob=0
  pool.forEach((v,i)=>support.forEach((w,j)=>{if(i+(i?j:0)>=d)prob+=v*w}))
  results.push(Math.max(0,Math.min(1,prob)))
 }
 return results
}
export function percent(n){
 if(n<1e-12)return '0%'
 if(n>1-1e-12)return '100%'
 if(n<.01)return '<1%'
 if(n>.99)return '>99%'
 return Math.round(100*n)+'%'
}
