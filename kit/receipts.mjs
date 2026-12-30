// Public numeric changes only. Never copy private plans, model context or notes.
export function receipt(before,g){
 if(before.table.id!==g.table.id||g.log.length<before.log.length)return
 const lines=[]
 function delta(label,a,b){
  if(a!==b)lines.push(label+' · '+(a??'—')+' → '+(b??'—'))
 }
 function counts(name,a={},b={}){
  for(const id of new Set([...Object.keys(a),...Object.keys(b)]))delta(name+' · '+id,a[id]||0,b[id]||0)
 }
 for(const seat of ['Seat1','Seat2']){
  const a=before.players[seat],b=g.players[seat]
  for(const k of ['hp','rads','weapon','xp','level','fatigue','luck','injuries','hunger','thirst','sleep','radPoints'])delta(seat+' · '+k.toUpperCase(),a[k],b[k])
  if(!b.managed)delta(seat+' · ammo',a.ammo,b.ammo)
  counts(seat,a.stock,b.stock)
 }
 for(const k of ['ap','gm'])delta(k==='ap'?'Party AP':'GM AP',before[k],g[k])
 counts('Shared',before.loot,g.loot)
 const team=e=>e?[e,...e.others]:[]
 const old=team(before.enemy),now=team(g.enemy)
 for(const [i,f] of old.entries()){
  const t=now[i]
  if(t?.name===f.name){
   delta(f.name+' · HP',f.hp,t.hp)
   delta(f.name+' · rounds',f.rounds,t.rounds)
   counts(f.name,f.pack,t.pack)
  }
 }
 if(!lines.length)return
 const events=g.log.slice(before.log.length)
 const reason=events.find(x=>x.kind==='roll')||events.find(x=>x.kind==='event')
 const row={round:before.duo.round,entry:g.log.at(-1)?.id,reason:reason?.text?.split('\n')[0]?.slice(0,150)||'Table update',lines:lines.slice(0,100)}
 g.duo.receipts=[...(g.duo.receipts||[]),row].slice(-32)
}
