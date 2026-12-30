// Only the public dispatch projection is rendered here. Keep the outcome
// text, future stops, rival deadlines and locked endings on the server.
const coach='<svg class="busStamp" aria-hidden="true" viewBox="0 0 100 68" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 55h9m27 0h23m26 0h9M9 39V19Q10 9 20 9h51q8 0 11 8l7 17 5 3v12h-7M62 49H38M14 49H9V39h78M18 9l3-4h31l3 4M13 16h49v16H13zM25 16v16m12-16v16m12-16v16m19 7V16h11l7 16H68M6 21H2v10h4"/><path d="M16 43h8m56 0h10M32 62h39M9 60h8"/><circle cx="26" cy="49" r="9"/><circle cx="26" cy="49" r="2"/><circle cx="75" cy="49" r="9"/><circle cx="75" cy="49" r="2"/></svg>'
export function consequences(c){
 return [...(c.rep||[]).map(([name,n])=>name+' '+(n>0?'+':'')+n),...(c.pact||[]).map(([a,b,t])=>a+' / '+b+' · '+t)]
}
export function schedule(g,state,esc){
 const b=g.bus,k=state.who
 if(!b)return ''
 const para=s=>s?'<p>'+esc(s)+'</p>':''
 const mark=s=>'<small>'+esc(s)+'</small>'
 const name=s=>'<strong>'+esc(s)+'</strong>'
 const fold=(s,t,open=false)=>'<details'+(open?' open':'')+'><summary>'+esc(s)+'</summary>'+t+'</details>'
 const block=(t,cls='')=>'<section class="'+cls+'">'+t+'</section>'
 const button=(op,key,label,disabled=false)=>'<button type="button" data-do="bus130" data-op="'+op+'" data-key="'+esc(key)+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
 const wanted=b.vote&&b.choices.find(c=>c.key===b.vote.key)
 const effects=c=>consequences(c).map(mark).join('')
 const blocked=!!b.lock||state.busy
 const off=blocked||!!b.vote
 const mine=b.vote?.by===k
 let body='<div class="busHeader">'+coach+mark(b.ending?'FINAL TRANSMISSION':b.started?'DISPATCH  /  22 SEATS':'DEAD AIR  /  MAIN STORY')+name(b.ending||(b.started?b.chapter:'22 seats · 46 names'))+
  (b.started&&!b.ending?'<div class="busLine" aria-label="Chapter '+(b.phase+1)+' of 5">'+Array.from({length:5},(_,i)=>'<i class="'+(i<=b.phase?'on':'')+'"></i>').join('')+'</div>':'')+'</div>'
 if(b.ending){
  const play=(i)=>button('voice',String(i),'Listen')
  const tile=(c,i)=>block(mark(c.kind)+name(c.title)+para(c.text)+play(i))
  body+=block(mark('ARCHIVE  /  '+b.slides.length+' ENTRIES')+para(b.objective)+'<div class="busPlayer">'+button('voice','all','Play epilogue')+button('stop','','Stop')+'</div>')
  body+=b.slides.map((c,i)=>['People','Field record'].includes(c.kind)?fold(c.title,para(c.text)+play(i)):tile(c,i)).join('')
  return '<div class="bus130">'+body+'</div>'
 }
 body+=block((b.started?para(b.objective):para(b.open))+
  (b.started?mark('NOW  /  '+b.here+(b.contract?' · '+b.contract:'')):'')+(b.lock?para(b.lock):''),'busIntro')
 if(wanted){
  body+=block(mark(mine?'WAITING FOR YOUR PARTNER':b.vote.by+' PROPOSES')+name(wanted.title)+para(wanted.text)+effects(wanted)+
   (!mine?button('agree',b.vote.id,'Review & agree',blocked):'')+button('cancel',b.vote.id,mine?'Withdraw':'Decline',blocked),'busVote')
 }
 if(b.personal){
  const p=b.personal
  body+=block(mark('YOUR CHOICE  /  '+p.name)+name(p.title)+para(p.dilemma)+p.choices.map(c=>button('personal',c.key,name(c.title)+mark(c.text),off)).join(''))
 }
 if(!b.started){
  if(!wanted)body+=button('propose','start','Ask '+(k==='Seat1'?'Seat2':'Seat1')+' to begin',off)+para('Both players must agree.')
  return '<div class="bus130">'+body+fold('How this works',para(b.objective)+para(b.choices[0].text))+'</div>'
 }
 if(b.choices.length&&!wanted){
  body+=block((b.started?mark(b.phase===2?'CHOOSE A CONTRACT':'FINAL DISPATCH'):'')+b.choices.map(c=>button('propose',c.key,name(c.title)+mark(c.text)+effects(c),off||!b.shared)).join('')+para(b.shared?'Both players must agree.':'Travel to Switchyard to propose a decision.'))
 }
 if(b.wire.length){
  const r=b.wire.at(-1)
  body+=fold('On air · '+r.by,para(r.line)+button('report',String(b.wire.length-1),'Listen to dispatch')+button('stop','','Stop'))
 }
 if(b.rivals?.length)body+=fold('Rival plans',b.rivals.map(p=>block(name(p.name+' · '+p.faction)+para(p.goal)+
  (p.absent?mark('Out of the running'):p.outcome?mark(p.outcome):para(p.plan)+mark(p.hours+'h or '+p.rounds+' rounds left · '+p.stop)))).join(''))
 const task=t=>{
  const preview=t.here&&state.ready&&!state.busy&&!g.turn.mine&&!g.turn.retry&&!g.enemy&&!g.pending&&!g.world.road&&!b.vote
  return mark((t.side?'SIDE JOB':'MAIN ROUTE')+'  /  '+t.where)+name(t.title)+para(t.intro)+para(t.moves[0].stakes)+
   (t.here?t.moves.map((m,i)=>button('draft',t.key+'-'+i,name(m.skill+' · D'+m.difficulty)+mark(m.text),!preview)).join('')+
   (t.moves[0].modifier?mark(t.moves[0].modifier):'')+para(preview?'Tap to preview in Game. One of you leads. The other can Assist.':'Finish the current action or proposal before drafting.'):
   '<button type="button" data-do="bus130" data-op="map">View map</button>')
 }
 for(const t of b.tasks)body+=t.side?fold(t.title+' · '+t.where,task(t),t.here):block(task(t))
 if(b.links.length)body+=fold('Linked leads',b.links.map(para).join(''))
 if(Object.keys(b.paths).length)body+=fold('Personal stories',Object.entries(b.paths).map(([k,p])=>block(name(p.name+' · '+p.title)+para(p.choice)+para(b.legacies[k]?.choice))).join(''))
 body+=fold('Dispatch log · '+b.wire.length,b.wire.slice().reverse().map(r=>block(mark('R'+r.round+'  /  '+r.by)+para(r.line))).join(''))
 return '<div class="bus130">'+body+'</div>'
}
export function dispatchButton({g,state,modal,guarded,esc,toast,audio,input,device,previewAction,canPlan,current},el){
 const b=g.bus,{op,key}=el.dataset
 if(!b)return
 if(op==='map')return document.querySelector('[data-page=map]').click()
 if(op==='stop')return audio.silence()
 if(op==='report'||op==='voice'){
  const clips=key==='all'?b.slides:[b.slides?.[Number(key)]].filter(Boolean)
  const text=op==='report'?b.wire?.[Number(key)]?.line:clips?.map(c=>c.title+'. '+c.text).join('\n')
  if(text)audio.speak(text,true,'Dustwave',b.title)
  return
 }
 if(op==='draft'){
  const [task,i]=key.split('-')
  const t=b.tasks?.find(t=>t.key===task&&t.here),m=t?.moves[i]
  if(!m||!canPlan()||g.turn.mine||state.busy||b.vote)return toast('Reopen the route after this turn.')
  if(input.kind!=='action')return toast('Switch Chat to Plan in Game first.')
  const put=()=>{device.close();input.write(m.text);return previewAction()}
  const old=document.getElementById('message').value.trim()
  if(!old||old===m.text)return put()
  return modal('Replace your draft?','<p>'+esc(m.text)+'</p>','Preview',()=>{
   if(!canPlan()||g.turn.mine||state.busy||current()?.bus!==b||input.kind!=='action')throw Error('The turn changed. Reopen the route.')
   put();return false
  })
 }
 const c=op==='personal'?b.personal?.choices.find(x=>x.key===key):b.choices.find(x=>x.key===(op==='propose'?key:b.vote?.key))
 if(!c||b.lock||state.busy)return toast(b.lock||'Reopen Last Bus Out.')
 const headline=op==='cancel'?'Close this proposal?':op==='agree'?'Agree to '+c.title+'?':op==='personal'?c.title+'?':'Propose '+c.title+'?'
 const text=op==='cancel'?'The proposal closes without changing the story.':c.text
 const note=op==='cancel'?'':op==='propose'?'Your partner must confirm. The proposal expires if the scene changes.':op==='personal'?'This records your choice for both players to see.':!b.started?'This starts the story for both players.':b.phase===2?'This closes all side jobs, resolves remaining claims and sets the contract.':'This route is permanent. The table records the epilogue. Play can continue afterwards.'
 const body='<div class="bus130"><p>'+esc(text)+'</p>'+(op==='cancel'?'':consequences(c).map(a=>'<small>'+esc(a)+'</small>').join(''))+'<p>'+esc(note)+'</p></div>'
 modal(headline,body,op==='agree'?'Agree together':op==='propose'?'Propose':op==='cancel'?'Close proposal':'Confirm choice',
  ()=>guarded('bus130',{op,key,id:b.vote?.id,tableId:g.table.id,roundId:g.turn.id}))
}

