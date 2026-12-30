const words=['GRATE','GRAPE','GRASP','GRAZE','TRACE','BRACE','BRAKE','BRAVE','BLADE','BLAME','GLADE','GRADE','TRADE','TRACK','CRATE','CRANE','DRAKE','BRAID','GRIME','PRIME','PRICE','DRIVE','DRIFT','SHIFT']
export const likeness=(a,b)=>[...a].filter((ch,i)=>b[i]===ch).length
export function challenge(skill,rng=Math.random){
 if(skill==='Lockpick'){
  const pins=Array.from({length:3},()=>1+Math.floor(rng()*7))
  let index=0
  return {guess(n){
   if(index===3)return {done:true}
   const target=pins[index]
   if(n===target)index++
   return {done:index===3,message:n===target?'Pin '+index+' set.':n<target?'Raise the pick.':'Lower the pick.',index}
  }}
 }
 const pool=words.slice(),options=[]
 while(options.length<8)options.push(pool.splice(Math.floor(rng()*pool.length),1)[0])
 const code=options[Math.floor(rng()*options.length)]
 return {options,guess(word){return {done:word===code,message:word+' · '+likeness(word,code)+'/5 in position'}}}
}

export function trial(skill,id){
 let v=45
 for(const c of id+skill)v=Math.imul(v,31)+c.charCodeAt(0)|0
 return challenge(skill,()=>((v=Math.imul(v,1664525)+1013904223|0)>>>0)/4294967296)
}
export function solved(q,id,answers){
 if(!q||!['Lockpick','Science'].includes(q.skill)||!Array.isArray(answers))return false
 const puzzle=trial(q.skill,id),lock=q.skill==='Lockpick'
 if(answers.length!==(lock?3:1))return false
 return answers.every((v,i)=>{const r=puzzle.guess(v);return lock?r.index===i+1:r.done})
}
