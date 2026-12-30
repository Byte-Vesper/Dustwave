import {places} from './valley.mjs'
// Find the shortest known route by travel time. Never route through fog.
export function roadPath(w,to){
 if(!Object.hasOwn(places,to)||!w.discovered.includes(to)||to===w.place)return []
 const open=[{id:w.place,cost:0,path:[]}],closed=new Set()
 while(open.length){
  open.sort((a,b)=>a.cost-b.cost)
  const n=open.shift()
  if(n.id===to)return n.path
  if(closed.has(n.id))continue
  closed.add(n.id)
  for(const [id,h] of Object.entries(places[n.id].links))if(w.discovered.includes(id)&&!closed.has(id))open.push({id,cost:n.cost+h,path:[...n.path,id]})
 }
 return []
}
export function floorOf(n){
 const name=n.room||n.name
 const floor=name.match(/\b(?:B\d+|L\d+|(?:floor|level) \d+|basement|rooftop|upper|lower)\b/i)
 return floor?floor[0].toUpperCase():'Main'
}
