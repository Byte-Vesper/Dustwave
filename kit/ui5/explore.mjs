const seats=['Seat1','Seat2']
const marks={danger:'⚠',device:'▣',exit:'⇥',cache:'▤',site:'◇'}
const blocked=/^(locked|sealed|closed|jammed|blocked|welded shut|destroyed)$/
const label=z=>[z.floor,z.name].filter(Boolean).join(' / ')
const contents=o=>Object.entries(o.stock||{}).map(([k,v])=>v+' × '+k).join(', ')
const here=(m,z)=>seats.filter(k=>m.at[k]===z.id)
export function reviewButton(g,item){
 const r=g.audit?.rows.find(x=>x.entry===item.id)
 const warn=r?.reasons.length||r?.repairs.some(x=>x.available&&x.kind==='Missing loot')
 return '<button type="button" class="review82" data-cmd="auditOpen" data-key="'+Number(item.id)+'">'+(warn?'⚠ Check outcome':'Review turn')+'  ›</button>'
}
function readout(g,esc){
 const s=g.space
 if(!s)return ''
 const path=s.party?.Seat1
 return '<div class="senses112">'+Object.entries(s.players).map(([k,p])=>{
  const place=[p.floor,p.name].filter((v,i,a)=>v&&a.indexOf(v)===i).join(' / ')
  const sight=s.party?.[k]?.sight
  return '<div><b>'+esc(k)+'</b> '+esc(place||'Unconfirmed')+'<small>'+esc([p.site,p.lighting==='Unknown'?'Light unknown':p.lighting,sight?'Sight '+sight:p.vision].join(' · '))+'</small></div>'
 }).join('')+'</div>'+(path?'<p class="hint">'+esc([path.range,path.barrier,'Voice '+path.voice].filter(Boolean).join(' · '))+'</p>':'')+
 (s.contacts?.length?'<details class="sensesNotes"><summary>Who can see or hear you?</summary>'+s.contacts.map(c=>'<p>'+esc(c.name)+'<br>'+Object.entries(c.from).map(([k,v])=>esc(k+' · Sight '+v.sight+' / Voice '+v.voice)).join('<br>')+'</p>').join('')+'</details>':'')
}
export function floorPanel(g,esc){
 const m=g.interior
 if(!m)return ''
 const button=(o,i)=>'<button type="button" data-cmd="siteOpen" data-key="'+esc(o.id)+'" class="fixture'+(blocked.test(o.status)||o.type==='danger'?' caution':'')+'"><span>'+marks[o.type]+' '+esc(o.name)+'</span><small>'+esc(o.status)+(contents(o)?' · '+esc(contents(o)):'')+'</small></button>'
 const group=(z,idx)=>{
  const list=m.objects.filter(o=>o.room===(z?.id||''))
  if(!z&&!list.length)return ''
  const people=z?here(m,z):[]
  const routes=z?m.routes.filter(e=>[e.a,e.b].includes(z.id)).map(e=>{
   const dest=m.rooms.find(x=>x.id===(e.a===z.id?e.b:e.a))
   if(!dest)return ''
   const door=m.objects.find(x=>x.name===e.via&&[e.a,e.b].includes(x.room))
   return '<button type="button" class="route82" data-cmd="siteRoom" data-key="'+esc(dest.id)+'">↳ '+esc(label(dest))+'<small>'+esc([e.via,door?.status].filter(Boolean).join(' · '))+'</small></button>'
  }).join(''):''
  return '<div class="room82'+(people.length?' occupied':'')+'">'+(z?'<button type="button" class="roomLabel" data-cmd="siteRoom" data-key="'+esc(z.id)+'"><small>'+String(idx+1).padStart(2,'0')+'</small> '+esc(label(z))+'<b>'+esc(people.join(' + '))+'</b></button>':'<small>ROOM UNCONFIRMED</small>')+'<div class="fixtures">'+list.map(button).join('')+'</div>'+routes+'</div>'
 }
 const chart=m.rooms.map(group).join('')+group(null)
 return '<section class="unit station82"><h3>Interior map <small>'+m.rooms.length+' rooms</small></h3>'+readout(g,esc)+
 (chart?'<div class="plan82">'+chart+'</div>':'<p class="hint">Visible rooms and equipment appear as you explore.</p>')+
 (m.bodies.length?'<div class="remains82">Remains · '+m.bodies.map(x=>esc(x.name)+(x.searched?' (searched)':' (see Search the fallen)')).join(', ')+'</div>':'')+
 '<p class="hint">Only observed routes are shown. Tap a room or object to plan your next move.</p></section>'
}
export function explorer(api,{btn,note,line,pick,go}){
 const {modal,esc,current,guarded}=api
 return function command(cmd,key){
  const {g,state}=current(),m=g.interior,a=g.audit
  const root={tableId:g.table.id,roundId:g.turn.id}
  const draft=text=>{
   if(current().g.table.id!==g.table.id||current().g.turn.id!==g.turn.id)throw Error('Open the map again.')
   document.getElementById('dialog').close()
   api.compose(text,go);return false
  }
  if(cmd==='siteRoom'){
   const z=m.rooms.find(z=>z.id===key)
   if(!z)return
   return modal(label(z),note(z.quote)+line('Present',here(m,z).join(', ')||'Unconfirmed')+m.objects.filter(o=>o.room===z.id).map(o=>btn('siteOpen',o.name+' · '+o.status,o.id)).join('')+note('Draft only. Movement waits for the outcome.'),'Draft approach',()=>draft('I check the route and move to the '+label(z)+'.'))
  }
  if(cmd==='siteOpen'){
   const o=m.objects.find(x=>x.id===key)
   if(!o)return
   const z=m.rooms.find(z=>z.id===o.room)
   const what='the '+o.name+(z?' in the '+label(z):'')
   const actions={'Inspect':'I inspect the '+o.name+'.'}
   if(!['destroyed','emptied','cleared','disarmed'].includes(o.status)){
    if(o.type==='device')actions[o.status==='offline'||o.status==='broken'?'Repair':'Hack']=/offline|broken/.test(o.status)?'I repair '+what+'.':'I hack '+what+'.'
    if(o.type==='danger')actions['Disarm']='I disarm '+what+'.'
    if(o.status==='locked')actions.Lockpick='I pick the lock on '+what+'.'
    if(['sealed','jammed','welded shut','blocked'].includes(o.status))actions.Repair='I repair the mechanism on '+what+'.'
    if(o.type==='cache'&&!blocked.test(o.status)&&!contents(o))actions.Search='I search '+what+' for hidden contents.'
    if(o.type==='exit'&&!blocked.test(o.status))actions.Explore='I check the way through '+what+' and follow it if clear.'
   }
   const loot=contents(o),near=!o.room||m.at[state.who]===o.room
   const details=line(z?label(z):'Unplaced',o.status)+note(o.quote)+(o.requires?line('Requires',o.requires):'')+(o.access?.length?line('Access',o.access.join(', ')):'')+
   (loot?note(loot)+(!near?note('Move here to collect.'):blocked.test(o.status)?note('Open the container first.'):btn('siteTake','Collect contents',o.id,'prime')):'')+
   (o.history.length?'<details><summary>Earlier observations</summary>'+o.history.slice().reverse().map(h=>note('R'+h.round+' · '+h.quote)).join('')+'</details>':'')
   return modal(o.name,details+pick('act','Plan an action',Object.keys(actions),'Inspect'),'Draft in Game',d=>draft(actions[d.act]))
  }
  if(cmd==='siteTake'){
   const o=m.objects.find(x=>x.id===key)
   if(!o)return
   return modal('Empty '+o.name+'?',note('Move '+contents(o)+' to '+state.who+'’s pack. This empties the container for both of you.'),'Collect',()=>guarded('collectSite',{...root,area:m.area,object:o.id,entry:o.entry}))
  }
  const [entry,index]=key.split(':').map(Number),item=g.log.find(x=>x.id===entry&&x.kind==='story')
  if(!item)return
  const r=a.rows.find(x=>x.entry===entry),p=a.proposal
  const send=(op,more={})=>guarded('reviewTurn',{...root,entry,op,...more})
  const available=r?.repairs.filter(x=>x.available)||[]
  if(cmd==='auditOpen'){
   const recent=g.receipts.filter(x=>x.round===r?.round)
   const evidence=[...new Set([...(r?.lines||[]),...recent.flatMap(x=>x.lines)])]
   const proposal=p?.entry===entry?line('Requested by',p.by)+note(p.label)+(p.by!==state.who?btn('auditApprove','Review adjustment',entry,'prime'):'')+btn('auditCancel',p.by===state.who?'Withdraw request':'Decline',entry):''
   return modal('Review turn #'+entry,'<div class="audit82"><details><summary>Read scene</summary>'+note(item.text)+'</details>'+
   (r?.reasons.map(note).join('')||'')+(evidence.length?'<h3>Recorded changes</h3>'+evidence.map(note).join(''):note('No matching changes on file.'))+
   (r?.notes||[]).map(x=>line(x.kind,x.who)+note(x.note)).join('')+proposal+
   (!p?available.map(x=>btn('auditFix','Review · '+x.label,entry+':'+x.i,'prime')).join(''):'')+
   '<h3>Correct the record</h3>'+a.categories.map((v,i)=>btn('auditNote',v,entry+':'+i)).join('')+'</div>')
  }
  if(cmd==='auditFix'){
   const x=available.find(x=>x.i===index)
   if(!x)return
   return modal('Request a repair',note(x.label)+note('Your partner must confirm before the next turn. This changes only the value shown.'),'Ask partner',()=>send('propose',{index}))
  }
  if(cmd==='auditNote'){
   const kind=a.categories[index],latest=g.log.findLast(x=>x.kind==='story')
   const relevant=available.filter(x=>x.kind===kind)
   const fix=!p?relevant.map(x=>btn('auditFix',x.label,entry+':'+x.i,'prime')).join(''):''
   const where=kind==='Story contradiction'&&latest===item&&g.field.situation?pick('target','Correct',['Story',...seats],'Story'):''
   return modal(kind,fix+note('Save a shared correction for Qwen. Only a separately approved adjustment changes a sheet. Rolls are never replayed.')+where+
    '<label>What actually happened?<textarea required name="note" minlength="6" maxlength="180" rows="4"></textarea></label>','Save correction',d=>send('note',{kind,target:d.target||'Story',note:d.note}))
  }
  if(cmd==='auditApprove'&&p)return modal('Apply this adjustment?',note(p.label)+note('Both players will see the repair in the log. The turn and dice stay final.'),'Approve',()=>send('approve',{id:p.id,index:p.index}))
  if(cmd==='auditCancel'&&p)return modal('Close request?',note(p.label),'Close without changes',()=>send('dismiss',{id:p.id}))
 }
}
