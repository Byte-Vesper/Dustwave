import {tableFetch} from './table-options.mjs'
import {editLock,refreshDesk} from './gm-tools.mjs'
// Co-op controls. Only the public projection is sent to a phone.
const label=(n,e)=>[n?'R'+n:'',e?'#'+e:''].filter(Boolean).join(' · ')
const closedKey=(g,who)=>['dw.session',g.table.id,who,g.gmDesk?.session?.number,g.gmDesk?.session?.end].join('.')
export function sessionStrip(g,state){
 const desk=g.gmDesk,s=desk?.session
 if(!desk||g.enemy||g.pending||g.turn.retry||state.busy)return ''
 if(desk.proposal&&desk.proposal!==state.who)return '<button type="button" class="sessionStrip" data-cmd="storyEnd">Review your partner’s epilogue request ›</button>'
 if(!s?.closed||!s.highlights.length||sessionStorage.getItem(closedKey(g,state.who)))return ''
 return '<button type="button" class="sessionStrip" data-cmd="storySession">Session '+s.number+' complete · Previously on Dustwave ›</button>'
}
export function storyDesk(api,ui){
 const {current,modal,guarded,esc}=api
 const {btn,line,note,pick}=ui
 const block=(title,body)=>'<section class="transcriptBlock"><h3>'+esc(title)+'</h3>'+body+'</section>'
 const wrap=html=>'<div class="storyDesk">'+html+'</div>'
 const link=x=>'<article class="cause"><small>'+esc(label(x.round,x.entry)+'  /  '+x.kind)+'</small><p>'+esc(x.quote)+'</p>'+x.links.map(l=>'<div><small>↳ '+esc(label(l.round,l.entry))+(l.resolved?' · Resolved':' · Later')+'</small><p>'+esc(l.quote)+'</p></div>').join('')+'</article>'
 const recap=s=>s?block('Session '+s.number+' · R'+s.start+'–'+s.end+(s.closed?' · closed':' · in progress'),s.highlights.map(h=>line('R'+h.round,'')+note(h.text)).join('')+s.changes.map(note).join('')+(s.next?line('Next',s.next):'')):note('The first completed scene opens the session log.')
 function command(cmd,key){
  const {g,state}=current(),desk=g.gmDesk,who=state.who
  const control=(op,fields={})=>guarded('storyControl',{roundId:g.turn.id,tableId:g.table.id,op,...fields})
  const back='<button type="button" data-cmd="storyDesk">‹ GM desk</button>'
  const display=(name,body)=>modal(name,wrap(body),null,null,back)
  const lock=editLock(g,state)
  if(cmd==='storyDesk'){
   const last=desk.duties
   const jump=(key,title,detail)=>'<button type="button" data-cmd="'+key+'"><b>'+title+'</b><span>'+esc(detail)+'</span></button>'
   const html='<div id="gmHub" class="gmPane"><div class="gmSignal"><small></small><strong></strong></div>'+
    '<div class="gmJump">'+jump('gmReport','GM status','')+jump('receipts','Rules & changes','Tracking log')+jump('correctGM','Correct GM','')+jump('storyMemory','Table memory',desk.memory?.open?desk.memory.open+' open':'Positions & notes')+'</div>'+
    '<h3>Story & memory</h3><div class="studioKeys">'+btn('storySession','Session recap')+btn('storyRecall','Search history')+btn('storyThreads','Open leads · '+(desk.loops.length+desk.mysteries.length))+btn('storyLinks','Consequences')+btn('storyArc','My story')+btn('storyDirection','Story style')+'</div>'+
    (last?'<details><summary>GM roles · Round '+last.round+'</summary>'+note(last.roles.join(' › '))+(last.matches.length?note('Recalled · '+last.matches.map(x=>label(x.round,x.entry)||x.kind).join(' / ')):'')+note('Some roles run locally. GM status shows Qwen requests.')+'</details>':'')+
    '<div class="gmJump gmFinal">'+jump('storyEnd','Epilogue','')+'</div></div>'
   modal('GM desk',wrap(html))
   return refreshDesk(g,state)
  }
  if(cmd==='storyMemory'){
   const memory=desk.memory||{rows:[],open:0},scene=g.field.situation
   const notes=g.field.amendments||[]
   const places=['Seat1','Seat2'].map(k=>'<div class="memoryPlace"><b>'+k+'</b><span>'+esc(scene?.[k]||'Position unknown')+'</span></div>').join('')
   const evidence=memory.rows.map(x=>({...x,title:[x.kind,x.person].filter(Boolean).join(' · ')}))
   const corrections=notes.slice().reverse().map(x=>({...x,kind:'Correction',title:'Correction · '+x.who,quote:x.note}))
   const records=[...evidence,...corrections].sort((a,b)=>Number(!!b.actionable)-Number(!!a.actionable)||(b.round||0)-(a.round||0)||b.entry-a.entry)
   const filters=['Recent','Open','Witness','Conversation','Promise','Deception','Confidence','Unfinished','Correction']
   const form='<div class="gmPane"><div class="gmSignal"><small>Last confirmed positions</small>'+places+'</div>'+
    '<div id="memoryFilters"><input type="search" id="memoryTerm" aria-label="Search public memories" placeholder="Name or detail"><select id="memoryKind" aria-label="Memory type">'+filters.map(t=>'<option>'+t+'</option>').join('')+'</select></div>'+
    '<small id="memoryCount" role="status"></small><div id="memoryRows"></div><p class="forecastEffect">These are public accounts. A claim is not proof. Closing a reminder leaves the original record intact.</p></div>'
   display('Table memory',form)
   const el=id=>document.getElementById(id)
   function draw(){
    const term=el('memoryTerm').value.trim().toLowerCase(),kind=el('memoryKind').value
    const rows=records.filter(x=>(kind==='Recent'||kind==='Open'&&x.actionable||x.kind===kind)&&[x.seat,x.title,x.quote,'#'+x.entry].join(' ').toLowerCase().includes(term))
    el('memoryCount').textContent=rows.length+' shown · '+memory.open+' open reminder'+(memory.open===1?'':'s')
    el('memoryRows').innerHTML=rows.map((x,i)=>'<details'+(i===0?' open':'')+'><summary><small>'+esc(label(x.round,x.entry))+(x.closed?' · Closed':x.actionable?' · Open':'')+'</small>'+esc(x.title)+'</summary><p>'+esc(x.quote)+'</p>'+
     (x.actionable?(lock?'<p class="forecastEffect">'+esc(lock)+' Reopen to close this reminder later.</p>':btn('storySettle','Close reminder',x.id)):'')+'</details>').join('')||'<p>No matching public memories. New scenes and conversations add entries here.</p>'
   }
   el('memoryTerm').oninput=el('memoryKind').onchange=draw
   el('memoryTerm').onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
   draw()
   return
  }
  if(cmd==='storySettle'){
   const x=desk.memory?.rows.find(x=>x.id===key&&x.actionable)
   if(lock||!x)return api.toast(lock||'Reopen Table memory.')
   return modal('Close reminder?',wrap(note(x.quote)+note('This stops future reminders for both players. The original entry stays in the log. Quests and rewards stay unchanged.')),'Close reminder',()=>control('closeMemory',{id:x.id}),btn('storyMemory','‹ Memory'))
  }
  if(cmd==='storyDirection'){
   const styles=lock?'<div class="gmSignal"><small>Story style · '+esc(desk.separation)+' staging</small><strong>'+esc(desk.style)+'</strong></div><p class="gmWarn">'+esc(lock)+' Reopen when the table is clear to change direction.</p>':
    pick('style','Storytelling style',desk.styles,desk.style)+pick('separation','Party staging',['Auto','Together','Separate'],desk.separation)
   const tips=[['Auto','Follow confirmed floor changes.'],['Together','Keep the party in one scene.'],['Separate','Cut between both positions.']]
   return modal('Story direction',wrap('<div class="gmPane">'+styles+'<p>Style affects the writing for both players. Dice rules stay the same.</p><h3>Party staging</h3>'+tips.map(([title,text])=>'<div class="gmTip"><b>'+title+'</b><span>'+text+'</span></div>').join('')+'<p>The log stays shared. Staging resets when you leave this area.</p></div>'),lock?null:'Apply',lock?null:d=>control('direction',{style:d.style,separation:d.separation}),back)
  }
  if(cmd==='storySession'){
   if(desk.session?.closed){sessionStorage.setItem(closedKey(g,who),'1');document.querySelector('.sessionStrip')?.remove()}
   return display('Previously on Dustwave',recap(desk.session)+btn('sessions','Full session log'))
  }
  if(cmd==='storyRecall'){
   modal('Search history',wrap('<label>Person, event or idea<input name="query" maxlength="140" minlength="2" required placeholder="Who did we spare?"></label><div id="recallHits" aria-live="polite"></div>'),'Search',async d=>{
    const results=document.getElementById('recallHits')
    results.textContent='Searching public records…'
    const response=await tableFetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'recall',viewAs:who,query:d.query,tableId:g.table.id})})
    const data=await response.json()
    if(!results.isConnected||current().g.table.id!==g.table.id)return false
    if(data.error||data.tableId!==g.table.id)throw Error(data.error||'Reopen the current table.')
    results.innerHTML=data.results.map(x=>block((label(x.round,x.entry)||'Record')+' · '+x.kind,note(x.text))).join('')||note('No public evidence matched. Try another name or detail.')
    return false
   },back)
   return
  }
  if(cmd==='storyLinks')return display('Consequences',block('Surviving opponents',desk.rivals.map(x=>line(x.name,x.status+' · R'+x.round)).join('')||note('No named survivors recorded.'))+block('Recorded choices',note('Later mentions are linked by person or evidence. A link can be a lead, even when the cause is uncertain.')+(desk.choices.map(link).join('')||note('New decisions will appear here.'))))
  if(cmd==='storyThreads')return display('Loose ends',block('Quests & promises',desk.loops.map(x=>line(x.name,x.remaining!=null?x.remaining+'h left':x.age+' rounds ago')+note(x.next)).join('')||note('No open commitments.'))+block('Possible mysteries',desk.mysteries.map(link).join('')||note('No unresolved clues detected.')))
  if(cmd==='storyArc'){
   const name=g.players[who].name,events=desk.arc160||[]
   const stamp=x=>[x.session?'Session '+x.session:'',label(x.round,x.entry)].filter(Boolean).join(' · ')
   const pick=x=>'<button type="button" data-cmd="storyFocus" data-key="'+esc(x.id)+'">'+(x.focus?'Remove focus':'Keep in play')+'</button>'
   const links=events.map(x=>'<article class="cause story160"><small>'+esc(stamp(x))+'</small>'+
    '<b>'+(x.settled?'Settled':x.focus?'In focus':x.links.length?'Came back into play':x.kind==='Detail'?'A detail you noticed':x.kind==='Mystery'?'Open question':'Your part in the story')+'</b>'+
    '<p>'+esc(x.quote)+'</p>'+x.links.map(l=>'<div><small>'+esc(stamp(l))+'</small><p>'+esc(l.quote)+'</p></div>').join('')+
    (!x.settled&&!lock&&!g.paths?.active?pick(x):'')+'</article>').join('')
   const guide=events.length?'Keep one moment in play to guide the GM when it fits. Your focus stays with this character. It never submits an action.':
    'Choices, promises and clues from your completed scenes will appear here. Look for a second entry when an earlier choice makes a difference.'
   const info='<details><summary>Character details</summary>'+note(g.players[who].biography||g.players[who].background||g.players[who].origin)+btn('wPeople','My relationships')+btn('wBio','Edit biography')+'</details>'
   return display('My story',block(name,note(guide)+(lock&&events.length?note(lock):'')+links)+info)
  }
  if(cmd==='storyFocus'){
   const x=desk.arc160?.find(t=>t.id===key)
   if(!x||x.settled||lock||g.paths?.active)return command('storyArc')
   const panel=document.querySelector('#dialog .story160')
   return Promise.resolve(control('focus160',{id:x.focus?'':x.id})).then(ok=>{if(ok&&panel?.isConnected&&document.getElementById('dialog').open)command('storyArc')})
  }
  if(cmd==='storyEnd'){
   const e=desk.ending,proposed=desk.proposal,can=desk.canEnd&&e?.round!==g.turn.round-1
   const content=(e?block(e.title+' · R'+e.round,line(e.ending,'')+note(e.last))+e.seats.map(p=>block(p.name+' · Level '+p.level,p.closing?note(p.closing):note(p.text))).join('')+block('What remains',[...e.resolved,...(e.legacy||[])].filter(Boolean).map(note).join('')+note(e.loose.length?'Unfinished · '+e.loose.join(', '):'No open quests.')):'')+
    note(lock?lock+' Reopen when the table is clear to manage the epilogue.':can?'Both players must confirm the same turn. This saves a closing account from the campaign record and closes the session. You can keep playing. A new turn cancels the request.':e?'An ending is on file. You can keep playing.':'Finish a scene or reach the end of the published adventure to unlock an epilogue.')+
    (proposed&&!lock?line('Requested by',proposed)+btn('storyCancel',proposed===who?'Withdraw request':'Decline'):'')
   return modal('Campaign epilogue',wrap(content),!lock&&can&&proposed!==who?(proposed?'Confirm epilogue':'Propose epilogue'):'',!lock&&can&&proposed!==who?()=>control('ending'):null,back)
  }
  if(cmd==='storyCancel')return modal('Cancel epilogue?',note('The current session stays open.'),'Cancel request',()=>control('withdraw'))
 }
 return command
}
