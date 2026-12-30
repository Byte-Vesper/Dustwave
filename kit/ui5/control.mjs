const $=id=>document.getElementById(id)
export function controls({current,modal:openModal,guarded,esc,toast,phoneCall}){
 const button=(id,label,key='')=>'<button type="button" data-control="'+id+'" data-value="'+esc(key)+'">'+esc(label)+'</button>'
 const note=s=>'<p class="hint">'+esc(s)+'</p>'
 const freshNames=state=>'<div class="fields135" data-literal>'+state.room.profiles.map((p,i)=>'<label>'+esc(p.name)+' plays<input maxlength="30" autocomplete="off" name="hero'+i+'" placeholder="'+esc(p.name)+'"></label>').join('')+'</div>'
 const field=(name,title,n=45)=>'<label>'+title+'<input required name="'+name+'" maxlength="'+n+'" autocomplete="off"></label>'
 const choices=(name,title,arr,active)=>'<label>'+title+'<select name="'+name+'">'+arr.map(([id,text])=>'<option value="'+id+'" '+(active===id?'selected':'')+'>'+text+'</option>').join('')+'</select></label>'
 const date=time=>time?new Date(time).toLocaleString():'Original save'
 const group=(title,content)=>'<div class="controlGroup"><h3>'+title+'</h3>'+content+'</div>'
 const selectRow=(type,id,title,small)=>'<button type="button" data-control="'+type+'" data-value="'+esc(id)+'"><b>'+esc(title)+'</b><small>'+esc(small)+'</small></button>'
 const stamp=text=>'<div class="saveStamp">'+esc(text)+'</div>'
 const panel=(label,title,detail,extra='')=>'<div class="savePanel">'+stamp(label)+'<strong>'+esc(title)+'</strong>'+(detail?note(detail):'')+extra+'</div>'
 const other=who=>who==='Seat1'?'Seat2':'Seat1'
 function reason(g,state){
  if(state.busy)return 'Wait for the GM reply.'
  if(g.turn.retry)return 'Resolve the saved turn first.'
  if(g.pending)return 'Finish the pending roll.'
  if(g.enemy)return 'Finish combat first.'
  if(g.turn.submitted.length)return 'Round '+g.turn.round+' has a submitted action.'
  if(Object.keys(g.offers).length)return 'Close the open trade first.'
  return ''
 }
 function nextStep(g,state){
  const {turn,table,pending}=g,actor=state.who
  if(state.busy)return 'The GM is replying.'
  if(pending||g.enemy||turn.retry)return table.recap.next
  if(turn.submitted.length===1)return turn.submitted.includes(actor)?'Your action is in. Waiting for '+other(actor)+'.':other(actor)+' is ready. Plan your action in Game.'
  return table.recap.next
 }
 function recapPanel(g,state){
  const {table:t,turn}=g,q=g.casebook.quests.find(x=>x.id===g.casebook.tracked)
  const goal=q?panel('★ Tracked quest',q.name,q.next||q.text):g.adventure?.goal?panel('Current objective',g.adventure.title,g.adventure.goal):''
  return '<div class="saveView"><div id="recapStatus">'+panel(t.name+' · Round '+turn.round,nextStep(g,state),'')+goal+'</div>'+
   stamp('Last time')+'<div class="lastScene">'+note(t.recap.last||'Your first recap will appear after play begins.')+'</div>'+button('sessions','Session log ›','recap')+'</div>'
 }
 const searchBar=(label,value='')=>'<div class="saveSearch"><input id="archiveQuery" type="search" autocomplete="off" maxlength="90" placeholder="'+esc(label)+'" aria-label="'+esc(label)+'" value="'+esc(value)+'"><button type="button" hidden>Clear</button></div>'
 const empty='<p hidden class="noRecords" role="status">No matches. Try a different search.</p>'
 function wireSearch(update){
  const input=$('archiveQuery')
  if(!input)return
  const clear=input.nextElementSibling,rows=[...$('body').querySelectorAll('[data-archive]')]
  const opened=rows.map(r=>r.open)
  function filter(){
   const query=input.value.trim().toLowerCase()
   const n=/^(?:r(?:ound)?\s*)?(\d+)$/.exec(query)?.[1]
   let found=0
   for(const [i,row] of rows.entries()){
    const inRange=n&&+n>=+row.dataset.start&&+n<=+row.dataset.end
    const match=!query||inRange||(!n||!row.dataset.start)&&row.textContent.toLowerCase().includes(query)
    row.hidden=!match
    if(row.tagName==='DETAILS')row.open=query?!!match:opened[i]
    if(match)found++
   }
   clear.hidden=!input.value
   $('body').querySelector('.noRecords').hidden=!!found||!query
   update?.(input.value)
  }
  input.oninput=filter
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}}
  clear.onclick=()=>{input.value='';filter();input.focus()}
  filter()
 }
 function logPanel(cards,state){
  const entries=cards.map((c,i)=>{
   const title=c.number?'Session '+c.number:'Earlier play'
   const range=c.start===c.end?'Round '+c.start:'Rounds '+c.start+'–'+c.end
   const events=c.events.map(e=>'<div class="roundLine"><b>R'+e.round+'</b>'+note(e.text)+'</div>').join('')
   return '<details class="sessionFile" data-archive data-start="'+c.start+'" data-end="'+c.end+'" '+(i?'':'open')+'><summary><span>'+title+(!c.closed?'<em>Live</em>':'')+'</span><small>'+range+'</small></summary>'+
    onAir(c,esc)+(c.next?'<div class="sessionGoal">'+stamp(c.number?'Still ahead':'Archive')+note(c.next)+'</div>':'')+
    (c.changes.length?stamp('What changed')+'<ul>'+c.changes.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+
    (events?stamp('By round')+events:'')+'</details>'
  }).join('')
  return '<div class="saveView">'+(cards.length?searchBar('Search by round, person or event')+entries+empty:note('Your first entry appears after a resolved turn.'))+
   (state.admin&&cards.length&&!cards[0].closed?button('endSession','Close this session'):'')+
   note('A new session starts after six rounds or a four-hour break. Find older rounds in Journal.')+'</div>'
 }
 let vaultTab='Saved',queries={},vaultTop=0
 const currentList=state=>stored&&stored.boot===state.boot&&stored.rev===state.rev
 function showVault(g,state,returning){
  const {admin}=state,t=g.table
  const tabs=admin?['Saved','New','Restore']:['Saved','New']
  if(!tabs.includes(vaultTab))vaultTab='Saved'
  const nav='<nav class="saveTabs" aria-label="Campaign sections">'+tabs.map(k=>'<button type="button" data-control="vaultTab" data-value="'+k+'" aria-pressed="'+(vaultTab===k)+'">'+k+'</button>').join('')+'</nav>'
  const lock=reason(g,state)||(stored.locked?'Finish the current turn first.':'')
  const banner=panel('Playing · Round '+g.turn.round,t.name,Object.values(g.players).map(p=>p.name).join(' + '))+
   (lock?'<div class="saveHold">'+(vaultTab==='Restore'?'A restore can replace an unfinished turn.':esc(lock)+' Browse only.')+'</div>':'')
  const row=(cmd,id,title,detail)=>'<button type="button" data-control="'+cmd+'" data-value="'+esc(id)+'" class="saveRow" data-archive><span><b>'+esc(title)+'</b><small>'+esc(detail)+'</small></span><span class="saveArrow" aria-hidden="true">›</span></button>'
  const list=(label,html,fallback)=>html?searchBar(label,queries[vaultTab])+html+empty:note(fallback)
  let content
  if(vaultTab==='Saved'){
   const games=stored.tables.filter(x=>x.id!==t.id).map(x=>row('switchTable',x.id,x.name,'Round '+x.round+' · '+x.party.join(' + '))).join('')
   content=stamp('Other campaigns')+list('Search saves or characters',games,'No other saves yet. Open New to browse adventures.')
  }else if(vaultTab==='New'){
   content=(admin&&!lock?button('newTable','Create a custom campaign'):'')+stamp(stored.adventures.some(a=>a.chapters)?'Installed adventures':'Your adventures')+
    list('Search adventures',stored.adventures.map(a=>row('adventure',a.id,a.title,a.description)).join(''),'No adventures installed.')+note('Each adventure starts a separate save for both players.')
  }else{
   content=button('checkpoint','Save a restore point')+stamp('Restore points')+
    list('Search name, date or round',stored.points.map(x=>row('restorePoint',x.id,x.label+' · Round '+x.round,date(x.time)+' · '+x.entries+' entries')).join(''),'No restore points yet.')+
    note('The last 24 automatic saves rotate. Named saves and pre-restore copies stay available.')
  }
  openModal(admin?'Campaigns & saves':'Campaigns','<div class="saveView">'+banner+nav+content+'</div>')
  wireSearch(value=>{queries[vaultTab]=value})
  if(returning)$('body').scrollTop=vaultTop
 }
 let stored=null,initial=true
 function refresh(g){
  if($('dialog').open&&$('recapStatus')){
   const active=document.activeElement?.dataset.control
   $('body').innerHTML=recapPanel(g,current().state)
   if(active==='sessions')$('body').querySelector('[data-control=sessions]').focus({preventScroll:true})
  }
  const key='return-'+g.table.id,now=Date.now()
  let last
  try{last=Number(localStorage.getItem(key));localStorage.setItem(key,String(now))}catch{}
  if(initial&&last&&now-last>4*3600000&&!$('dialog').open&&g.log.length>1&&!document.hidden)show('recap')
  initial=false
 }
 async function show(action,id){
  // Always rebuild the parent from current data. Do not restore old confirmation handlers.
  const parent=['stashCharacter','switchCharacter'].includes(action)?button('slots','‹ Slots'):
   ['adventure','newTable','switchTable','restorePoint','checkpoint'].includes(action)?button('vault','‹ Campaigns','back'):
   action==='endSession'?button('sessions','‹ Sessions'):''
  const modal=(title,content,label,submit)=>openModal(title,content,label,submit,parent)
  const {g,state}=current()
  if(!g)return
  const t=g.table,me=g.players[state.who]
  if(action==='sessions'){
   openModal('Session log',logPanel(g.sessions||[],state),'',null,button('recap','‹ Recap'))
   wireSearch()
   return
  }
  if(action==='endSession'){
   const lock=reason(g,state)
   if(lock)return modal('Close this session?',note(lock))
   return modal('Close this session?',note('The next completed round will start a new entry. Your campaign stays open.'),'Close session',()=>guarded('endSession',{tableId:t.id}))
  }
  if(action==='recap')return modal('Recap',recapPanel(g,state))
  if(action==='settings'){
   return modal('Game master',choices('mode','Narration',[['quick','Quick · one narration pass'],['balanced','Balanced · director and narrator'],['careful','Careful · also review continuity']],t.mode)+note('Balanced and Careful give Qwen a private story notebook. Careful checks the draft against known facts and the dice. Extra passes take longer.')+
    choices('pace','Encounter pressure',[['gentle','Gentle'],['normal','Normal'],['dangerous','Dangerous']],t.pace)+note('Fights scale with health, weapons and training. Fixed rules difficulties stay the same.')+
    '<label>Established facts · one per line<textarea name="canon" rows="5" maxlength="2600" placeholder="The relay is still powered.">'+esc(t.canon.join('\n'))+'</textarea></label>'+note('Up to 12 public facts, 220 characters each. Leave out private clues.'),'Save settings',d=>guarded('gmSettings',d))
  }
  if(action==='vault'){
   const returning=id==='back'
   if(!returning){vaultTab='Saved';queries={};vaultTop=0}
   const boot=state.boot,rev=state.rev
   modal('Campaigns','<p id="fetchSaves" role="status">Opening campaigns…</p>')
   const pending=$('fetchSaves')
   let list
   try{list=await phoneCall(state.admin?'vault':'campaigns')}
   catch(error){if($('fetchSaves')===pending)pending.textContent=error.message;return}
   if(!$('dialog').open||$('fetchSaves')!==pending)return
   if(current().state.rev!==rev||current().state.boot!==boot||!state.admin&&(list.rev!==rev||list.boot!==boot)){
    pending.textContent='The table changed. Reopen Campaigns for the latest saves.'
    return
   }
   stored={...list,boot,rev}
   return showVault(g,state,returning)
  }
  if(action==='vaultTab'){
   if(!currentList(state)){vaultTab=id;return show('vault','back')}
   vaultTab=id
   return showVault(g,state,false)
  }
  if(['adventure','newTable','switchTable','restorePoint','checkpoint'].includes(action)){
   if(!currentList(state))return toast('The table changed. Reopen Campaigns.')
   if(!state.admin&&!['adventure','switchTable'].includes(action))return
   vaultTop=$('body').scrollTop
  }
  if(action==='adventure'){
   const a=stored.adventures.find(a=>a.id===id)
   if(!a)return
   const lock=reason(g,state)||(stored.locked?'Finish the current turn first.':'')
   const intro=panel('New adventure',a.title,a.description)+
    (id==='starter'?note('17 lessons · Tap Lesson in Game or Map to try an origin idea, team up or review a roll. Combat offers tactical tips. Finish together for your graduation recap. Hunger, thirst and sleep timers pause in this save.'):'')+
    (a.id==='winter'?note('Winter origins are in Stats → Manage → Create character after you start. Travel and camps are on Map.'):'')+
    (a.chapters?note('Table adventure · '+a.chapters+' scenes. The host confirms each completed objective.') :state.admin?note(a.book+' · pp. '+a.pages):'')
   if(lock)return modal('Adventure preview',intro+'<div class="saveHold">'+esc(lock)+' Reopen Campaigns to start.</div>')
   let name=a.title.slice(0,45)
   for(let i=2;stored.tables.some(x=>x.name.toLowerCase()===name.toLowerCase());i++)name=a.title.slice(0,39)+' ('+i+')'
   modal('Start adventure',intro+'<label>Save name<input name="name" required maxlength="45" value="'+esc(name)+'"></label>'+
    (id==='starter'?choices('party','Starting characters',[['fresh','Level 1 tutorial pair'],['current','Copy both current characters']],'fresh'):choices('party','Starting characters',[['current','Copy both current characters'],['fresh','Fresh starter sheets']],'current'))+
    '<div id="fresh135" data-literal>'+(id==='starter'?choices('builds','Tutorial roles',[['medic-first','Player 1 · Brotherhood / 2 · Vault'],['vault-first','Player 1 · Vault / 2 · Brotherhood']],'medic-first'):'')+freshNames(state)+'</div><div id="partyPreview" data-literal aria-live="polite"></div>'+note('Both players switch to a new save. '+t.name+' stays saved at round '+g.turn.round+'.'),
    'Start adventure',d=>guarded(state.admin?'newTable':'playCampaign',{mode:'start',tableId:t.id,adventure:id,name:d.name,party:d.party,builds:d.builds,characters:[d.hero0,d.hero1]}))
   // Dismissing the phone keyboard must not switch both players.
   $('body').querySelector('[name=name]').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.target.blur()}}
   const select=$('modal').elements.party
   const roles=$('modal').elements.builds
   const explain=()=>{
    const fresh=select.value==='fresh'
    $('fresh135').hidden=!fresh
    const [a,b]=state.room.profiles.map(p=>p.name)
    const first=roles?.value==='vault-first'?b:a,second=first===a?b:a
    $('partyPreview').textContent=fresh?id==='starter'?first+' · Brotherhood of Steel field medic, Healer, laser pistol. '+second+' · Vault Dweller, Hacker, 10mm pistol. Blank character names use player names. Each player keeps their own gender.':'Both players start with new sheets. No gear or levels carry over.':'Both characters keep their health, equipment and levels. The shared stash stays behind.'
   }
   if(roles)roles.onchange=explain
   select.onchange=explain;explain()
   return
  }
  if(action==='checkpoint')return modal('Save a restore point',field('label','Save name',50),'Save point',d=>guarded('checkpoint',d))
  if(action==='newTable')return modal('New campaign',field('name','Campaign name')+freshNames(state)+'<label>Opening premise · optional<textarea rows="4" name="premise" maxlength="650" placeholder="A broken radio warns of a storm…"></textarea></label>'+note('Blank starts the guided Dead Air story. A custom opening uses Qwen in the same valley. Both players switch together. Your current campaign stays saved.'),'Start campaign',d=>guarded('newTable',{...d,characters:[d.hero0,d.hero1]}))
  if(['switchTable','restorePoint'].includes(action)){
   const restore=action==='restorePoint',x=(restore?stored.points:stored.tables).find(s=>s.id===id)
   if(!x)return
   const lock=reason(g,state)||(stored.locked?'Finish the current turn first.':'')
   const intro=panel((restore?'Restore point':'Resume')+' · Round '+x.round,restore?x.label:x.name,x.party.join(' + '))+
    (restore?note(date(x.time)+' · '+x.entries+' entries'):'')
   if(lock&&(!restore||state.busy))return modal(restore?'Restore preview':'Save preview',intro+'<div class="saveHold">'+esc(lock)+' Reopen Campaigns to switch.</div>')
   const warning=restore?'This replaces both players’ progress in '+t.name+', including any unfinished turn. A copy of round '+g.turn.round+' is saved first.':'Both players will leave '+t.name+' at round '+g.turn.round+'. Your progress saves automatically.'
   return modal(restore?'Restore both players?':'Switch campaigns?',intro+note(warning),state.admin?'Confirm':'Switch both players',()=>state.admin?guarded(action,{id}):guarded('playCampaign',{mode:'resume',tableId:t.id,id}))
  }
  if(action==='slots'){
   return modal('Character slots',group('Playing · '+esc(me.name),note('Save a copy of this character and pack for this campaign. Switching swaps your active character with the chosen slot.')+button('stashCharacter','Save character copy'))+group('Your slots · '+t.slots.length+' / 12',t.slots.map(s=>selectRow('switchCharacter',s.id,s.label,s.name+' · Level '+s.level)).join('')||note('No characters saved yet.')))
  }
  if(action==='stashCharacter')return modal('Save '+me.name,field('label','Slot name',32),'Save character',d=>guarded('stashCharacter',{label:d.label,confirm:me.name}))
  if(action==='switchCharacter'){
   const slot=t.slots.find(s=>s.id===id)
   return modal('Play as '+slot.name+'?',note(me.name+' will move into the selected slot with their current gear.'),'Switch character',()=>guarded('switchCharacter',{slot:id,confirm:me.name}))
  }
  if(action==='phone'){
   const secure=window.isSecureContext&&'serviceWorker' in navigator
   const canPush=secure&&'PushManager' in window&&'Notification' in window&&!state.admin
   return modal('Phone setup',group('Home Screen',note('In Safari, open Share → Add to Home Screen. Launch Dustwave from its icon and approve that browser once if asked.'))+
    group('Microphone',note(secure&&navigator.mediaDevices?.getUserMedia?'Hold the microphone in Game, then release to transcribe.':'Use the trusted HTTPS phone address for hold-to-talk. Keyboard dictation is available here.'))+
    group('Partner alerts',note('Opt in to a short notification when your partner submits an action. No story or action text is sent to the push service.')+(canPush?button('alerts',state.alerts?'Turn off alerts':'Enable alerts'):note('Use the installed Home Screen app over HTTPS on a supported phone.'))))
  }
  if(action==='alerts'){
   const enabled=!state.alerts
   if(enabled&&await Notification.requestPermission()!=='granted')throw Error('Notification permission was not granted.')
   const registration=await navigator.serviceWorker.ready
   let subscription=await registration.pushManager.getSubscription()
   if(enabled&&!subscription){
    const key=state.pushKey.replace(/-/g,'+').replace(/_/g,'/')
    const bytes=Uint8Array.from(atob(key.padEnd(Math.ceil(key.length/4)*4,'=')),c=>c.charCodeAt(0))
    subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes})
   }
   const result=await phoneCall('turnAlerts',{enabled,subscription:enabled?subscription.toJSON():null})
   if(!enabled&&subscription)await subscription.unsubscribe()
   current().state.alerts=result.enabled
   $('dialog').close();toast(enabled?'Partner alerts enabled.':'Partner alerts off.')
  }
 }
 document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-control]')
  if(el)show(el.dataset.control,el.dataset.value).catch(e=>{if($('dialog').open)$('err').textContent=e.message;else toast(e.message)})
 })
 return {refresh,show}
}
import {onAir} from './signal120.mjs'
