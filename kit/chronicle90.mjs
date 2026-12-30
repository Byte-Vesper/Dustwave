export const achieved=()=>false,tutorialEvidence=()=>{},chapterBrief=()=>({}),noteChapter=()=>{}
export function fieldJournal(g){
 const a=g.table.adventure,h=a.chronicle||{}
 const notes=Object.values(h.sites||{}).map(x=>({title:x.title,visits:x.visits.length,notes:x.notes.filter(n=>!g.duo.amendments?.some(y=>y.entry===n.entry&&y.target==='Story'))}))
 const ending=a.done?[
  ...[0,1].map((i)=>{const k=['Seat1','Seat2'][i],name=g.players[k].name
   const proof=a.outcomes?.findLast(o=>o.evidence.toLowerCase().includes(k.toLowerCase())||o.evidence.toLowerCase().includes(name.toLowerCase()))
   return [name,proof?.evidence||('Reached the end at level '+g.players[k].level+' with '+g.players[k].hp+' HP.')] }),
  ['Aftermath',a.outcomes?.at(-1)?.evidence],...Object.entries(h.standing||{}).map(([name,value])=>[name,'Standing '+value])
 ].filter(x=>x[1]):[]
 return {notes,standing:h.standing||{},ending}
}

