const deskBack='<button type="button" data-cmd="storyDesk">‹ GM desk</button>'
const el=id=>document.getElementById(id)
export function editLock(g,state){
 return state.busy?'Qwen is responding.':g.turn.retry?'A saved turn is waiting for the GM.':g.pending?'A roll is pending.':g.enemy?'Combat is active.':g.turn.submitted.length?'An action is already submitted.':Object.keys(g.offers).length?'A trade is pending.':''
}
export function turnLabel(g,state){
 const {submitted}=g.turn,other=state.who==='Seat1'?'Seat2':'Seat1'
 if(state.busy)return state.stage||'Qwen is responding'
 if(g.turn.retry)return 'Turn saved'
 if(g.pending)return 'Roll pending'
 if(g.enemy)return 'Combat in progress'
 if(submitted.length===2)return 'Both actions submitted'
 if(submitted.length)return submitted.includes(state.who)?'Waiting for '+other:other+' is ready · Your move'
 return 'Planning actions'
}
export function reportHTML(g,state,esc){
 const r=state.diagnostics
 let html='<div class="gmPane"><div class="gmSignal"><small>Round '+g.turn.round+' · '+(state.ready?'Qwen online':'Qwen offline')+'</small><strong>'+esc(turnLabel(g,state))+'</strong>'
 if(r?.active)html+='<span>'+esc(r.active.stage)+' · '+r.active.seconds+'s · attempt '+r.active.attempt+'</span>'
 if(!state.ready&&!state.busy)html+='<span>Reconnect Qwen on the host to continue.</span>'
 if(g.turn.retry&&!state.busy)html+='<span>Actions and rolls are saved. Use Retry GM in Game.'+(r?.resumable?' Matching steps will be reused.':'')+'</span>'
 html+='</div>'
 if(!r)return html+'<p>Request timings will appear after your next GM turn.</p></div>'
 html+='<h3>GM requests · Round '+r.round+'</h3>'
 if(r.route&&r.steps.length){
  const total=r.steps.reduce((n,s)=>n+(s.ms||0),0)
  html+='<div class="gmLine"><b>'+esc(r.route)+'</b><span>'+Math.round(total/1000)+'s total</span></div>'
 }
 if(r.problem)html+='<p class="gmWarn">'+esc(r.problem)+'</p>'
 if(!r.durable)html+='<p>Progress is held in memory only. The original turn is saved.</p>'
 html+=r.steps.map(s=>'<div class="gmLine"><b>'+esc(s.stage)+'</b><span>'+esc(s.result)+' · '+(s.ms/1000).toFixed(1)+'s</span></div>').join('')
 if(r.steps.length)html+='<details id="gmInputs"><summary>Request details</summary>'+r.steps.map(s=>'<p>'+esc(s.stage)+(s.attempt?' · Attempt '+s.attempt:' · Reused')+' · '+s.chars.toLocaleString()+' input characters</p>').join('')+'</details>'
 return html+'</div>'
}
export function refreshDesk(g,state){
 const hub=el('gmHub')
 if(!hub)return
 const set=(selector,value)=>{
  const node=hub.querySelector(selector)
  if(node.textContent!==value)node.textContent=value
 }
 set('small','Round '+g.turn.round+' · '+(g.gmDesk.split?'Separate scenes':'Party together'))
 set('strong',turnLabel(g,state))
 set('[data-cmd=gmReport] span',state.ready?'Qwen online':'Qwen offline')
 set('[data-cmd=correctGM] span',editLock(g,state)?'View scenes':'Review a scene')
 set('[data-cmd=storyEnd] span',g.gmDesk.proposal?'Request pending':'Campaign ending')
}
function changes(g,modal,esc){
 const rows=(g.receipts||[]).slice().reverse()
 if(!rows.length)return modal('Rules & changes','<p>Changes to character sheets, shared supplies and combat will appear here.</p>',null,null,deskBack)
 const tabs=['All','Seat1','Seat2','Table']
 modal('Rules & changes','<div class="gmPane"><input id="gmQuery" type="search" aria-label="Search recent changes" placeholder="Find an item, stat or round">'+
  '<div id="gmFilters">'+tabs.map(k=>'<button type="button" aria-pressed="'+(k==='All')+'">'+k+'</button>').join('')+'</div><small id="gmCount" role="status"></small><div id="gmRows"></div></div>',null,null,deskBack)
 let tab='All'
 const owner=line=>tabs.slice(1,3).find(name=>line.startsWith(name+' · '))||'Table'
 function lineHTML(line){
  const m=line.match(/^(.*) · ([^·]+ → [^·]+)$/)
  return '<div class="gmLine"><b>'+esc(m?m[1]:line)+'</b>'+(m?'<span>'+esc(m[2])+'</span>':'')+'</div>'
 }
 function render(){
  const term=el('gmQuery').value.trim().toLowerCase()
  let count=0
  const html=rows.map(r=>{
   const label='Round '+r.round+' · #'+r.entry
   const lines=r.lines.filter(line=>(tab==='All'||tab===owner(line))&&(label+' R'+r.round+' '+r.reason+' '+line).toLowerCase().includes(term))
   if(!lines.length)return ''
   const open=term||!count
   count+=lines.length
   return '<details'+(open?' open':'')+'><summary><small>'+label+'</small>'+esc(r.reason)+'</summary>'+lines.map(lineHTML).join('')+'</details>'
  }).join('')
  el('gmCount').textContent=count+' recent change'+(count===1?'':'s')+(tab==='Table'?' · Shared, GM and foes':'')
  el('gmRows').innerHTML=html||'<p>No matching changes. Try All or clear your search.</p>'
 }
 el('gmFilters').onclick=e=>{
  if(e.target.tagName!=='BUTTON')return
  tab=e.target.textContent
  for(const b of el('gmFilters').children)b.setAttribute('aria-pressed',b===e.target)
  render()
 }
 el('gmQuery').oninput=render
 el('gmQuery').onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
 render()
}
export function gmTools(cmd,{current,modal,guarded,esc,toast}){
 const {g,state}=current()
 if(cmd==='gmReport')return modal('GM status','<div id="gmReport">'+reportHTML(g,state,esc)+'</div>',null,null,deskBack)
 if(cmd==='receipts')return changes(g,modal,esc)
 const rows=g.log.filter(x=>['story','aside'].includes(x.kind)).reverse()
 if(!rows.length)return modal('Correct GM','<p>No narration to review yet.</p>',null,null,deskBack)
 const last=rows.find(x=>x.kind==='story'),lock=editLock(g,state)
 const form='<div class="gmPane">'+(lock?'<p class="gmWarn">'+esc(lock)+' You can read scenes now. Reopen after the turn and any trade to make changes.</p>':'')+
  '<div id="gmBrowse"><label>Recent narration<select name="entry">'+rows.map(r=>'<option value="'+r.id+'">#'+r.id+' · '+(r.kind==='aside'?'GM answer':'Scene')+' · '+esc(r.who)+' · '+esc(r.text.slice(0,55))+'</option>').join('')+'</select></label>'+
  '<div class="gmNav"><button type="button" id="olderGM">‹ Older</button><button type="button" id="newerGM">Newer ›</button></div></div>'+
  '<p id="sourceText"></p><div id="gmPrior"></div>'+
  (lock?'':'<div id="gmWrite"><label>Correct<select name="target"><option value="Story">Story detail</option><option value="Seat1">Seat1’s position</option><option value="Seat2">Seat2’s position</option></select></label>'+
  '<label>Shared note<textarea name="note" rows="3" maxlength="320" minlength="6" required placeholder="What actually happened?"></textarea></label><small id="gmLimit"></small></div><div id="gmReview" hidden></div>'+
  '<p>Both players and Qwen will see this note. Rolls, items and past turns stay as recorded.</p>')+'</div>'
 let preview=null
 modal('Correct GM',form,lock?null:'Review note',lock?null:async ()=>{
  if(!preview){
   const text=note.value.trim()
   if(text.length<6||text.length>note.maxLength)throw Error('Use 6–'+note.maxLength+' characters.')
   preview={note:text,target:target.value,entry:Number(entry.value),roundId:g.turn.id}
   el('gmReview').innerHTML='<h3>#'+preview.entry+' · '+esc(target.selectedOptions[0].textContent)+'</h3><p>'+esc(text)+'</p>'
   review(true)
   return false
  }
  const ok=await guarded('correctGM',preview)
  if(ok)toast('Correction saved for both players.')
  return ok
 },deskBack+(lock?'':'<button type="button" id="gmEdit" hidden>‹ Edit</button>'))
 const {entry,target,note}=el('modal').elements
 function review(on){
  el('gmBrowse').hidden=el('gmWrite').hidden=el('bottom').querySelector('[data-cmd=storyDesk]').hidden=on
  el('gmReview').hidden=el('gmEdit').hidden=!on
  el('bottom').querySelector('.primary').textContent=on?'Save correction':'Review note'
  el('body').scrollTop=0
  if(!on){preview=null;note.focus()}
 }
 function navigation(){
  const drafting=!!note?.value
  entry.disabled=drafting
  el('olderGM').disabled=drafting||entry.selectedIndex===rows.length-1
  el('newerGM').disabled=drafting||!entry.selectedIndex
  if(note)el('gmLimit').textContent=note.value.length+' / '+note.maxLength+(drafting?' · Clear note to switch scenes':' · 6 minimum')
 }
 function update(){
  const row=rows[entry.selectedIndex]
  el('sourceText').textContent=row.text
  el('gmPrior').innerHTML=(g.field.amendments||[]).filter(a=>a.entry===row.id).map(a=>'<aside><small>Correction · '+esc(a.who)+(a.target&&a.target!=='Story'?' · '+esc(a.target)+'’s position':'')+'</small><p>'+esc(a.note)+'</p></aside>').join('')
  if(!lock){
   target.disabled=row!==last||!g.field.situation
   if(target.disabled)target.value='Story'
   note.maxLength=target.value==='Story'?320:180
  }
  navigation()
 }
 if(!lock){
  target.onchange=update
  note.oninput=navigation
  el('gmEdit').onclick=()=>review(false)
 }
 el('olderGM').onclick=()=>{entry.selectedIndex++;update()}
 el('newerGM').onclick=()=>{entry.selectedIndex--;update()}
 entry.onchange=update
 update()
}
