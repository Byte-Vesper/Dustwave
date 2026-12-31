// A locator may remain in the URL. Seat keys never go there. Strip invitation
// fragments immediately, before any network call (including link previews).
const namespace='dustwave15.',notice=get('notice')
const join=/^#join=([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(location.hash)
const resume=/^#room=([a-f0-9]{32})$/.exec(location.hash)
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('')
let refresh,auth,current,dawn,voting,queued,timer,offline=false,busy=false,failures=0
const link=()=>location.origin+'/#join='+auth.room+'.'+auth.invite
const message=s=>{notice.textContent=s;notice.hidden=!s}
function save(){
 try{sessionStorage.setItem(namespace+auth.room,JSON.stringify(auth))}catch{}
 history.replaceState(null,'','/#room='+auth.room)
}
function end(reason){
 if(auth)try{sessionStorage.removeItem(namespace+auth.room)}catch{}
 clearTimeout(timer)
 offline=false
 auth=current=queued=dawn=voting=null
 history.replaceState(null,'','/')
 dialog.close()
 draw()
 message(reason)
}
function draw(keep=false){
 const p=current?.play
 const focus=document.activeElement?.dataset.do
 const details=[...game.querySelectorAll('details[open] summary')].map(el=>el.textContent)
 get('room').hidden=!current
 main.classList.toggle('playing',!!p)
 main.classList.toggle('night',p?.chapter===2)
 main.classList.toggle('walking',!!p?.onFoot)
 main.classList.toggle('yard',!!p?.fight?.gun)
 main.classList.toggle('noMast',p?.fight?.mast===0)
 main.classList.toggle('dawn',!!p&&dawn===p.id)
 if(p){
  const [label,body]=scene(current)
  game.innerHTML='<div class="steps"><span>'+label+'</span><span>'+(current.seat===one?'Rowan Pike':'Finch Hale')+'</span></div>'+body
 }else if(current){
  game.innerHTML=lobby(current,auth.invite)
  if(get('link'))get('link').value=link()
 }else game.innerHTML=entry(auth?.op==='join')
 const step=!p?.crew.ready?'':p.fight?(p.fight.finished&&dawn===p.id?'end':'yard'):!p.result?(p.both?'':'opening'):
  p.chapter===2&&(voting===p.id||p.decision.pick!==null)?'':'result'
 listen.show(p,step)
 if(keep){
  for(const el of game.querySelectorAll('summary'))if(details.includes(el.textContent))el.parentElement.open=true
  if(focus)game.querySelector('[data-do="'+focus+'"]')?.focus({preventScroll:true})
 }else{
  game.focus({preventScroll:true})
  window.scrollTo(0,0)
 }
}
function syncSoon(ms){
 clearTimeout(timer)
 if(!auth||document.hidden||!current&&!queued)return
 timer=setTimeout(()=>exchange(queued||{op:'state',version:current?.version}),ms)
}
function lock(on){
 busy=on
 game.toggleAttribute('inert',on)
 get('room').disabled=on
 get('retry').hidden=!offline
}
async function exchange(action){
 if(!auth)return
 refresh?.abort()
 refresh=null
 const {room,key}=auth
 const poll=action.op==='state'
 const binding=['join','create','replace'].includes(action.op)
 clearTimeout(timer)
 const read=poll&&current&&!offline?new AbortController():null
 if(read)refresh=read
 else lock(true)
 let delay=2000
 try{
  const res=await fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({room,key,...action}),cache:'no-store',credentials:'omit',signal:read?AbortSignal.any([read.signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000)})
  if(res.status===503&&action.op==='create'&&!queued){
   const error=await res.clone().json()
   if(error.message?.startsWith('Rooms are full'))return end(error.message)
  }
  if(res.status>=500||res.status===429)throw Error()
  const data=res.status===204?null:await res.json()
  if(read?.signal.aborted)return
  failures=0
  queued=null
  if(offline||!poll)message('')
  offline=false
  if(!res.ok){
   if(res.status===404||(!current&&res.status!==409))return end(data.message)
   message(data.message)
   delay=50
   return
  }
  if(data?.closed)return end('Room closed for both players.')
  if(!data){
   if(get('link')&&current.until<=Date.now())draw()
   return
  }
  if(data.play){
   delete auth.invite
   delete auth.pending
  }else if(action.op==='replace')auth.invite=action.invite
  delete auth.op
  save()
  const before=current?.play,after=data.play
  const sameStep=poll&&before&&before.id===after?.id&&before.crew.ready===after.crew.ready&&
   before.both===after.both&&!!before.result===!!after.result&&before.fight?.version===after.fight?.version
  current=data
  if(!data.paired)delay=2400
  draw(sameStep)
 }catch{
  if(read?.signal.aborted)return
  offline=true
  if(binding||!current)queued=action
  // Game actions are never reissued automatically. Fetch the authoritative
  // state first in case a roll committed but the reply went missing.
  delay=Math.min(20000,1500*2**failures++)
  message('Signal lost. Reconnecting to check the latest move…')
 }finally{
  if(!read?.signal.aborted){
   refresh=null
   lock(offline)
   busy=false
   syncSoon(delay)
  }
 }
}
function sync(){if(!busy&&auth&&(current||queued))exchange(queued||{op:'state'})}
function help(room){
 get('detail').innerHTML=room?'<h2 id="helpTitle">Private room</h2><p>You’re playing '+(current.seat===one?'Rowan':'Finch')+'. Keep this tab open. Reload it to reconnect. The room closes at '+at(current.expires)+'.</p>'+
  (current.seat===one?'<p>Closing ends this run for both players.</p>'+prompt('close','Close room for both',false):'<p>To end early, ask Rowan to close the room.</p>'):
  '<h2 id="helpTitle">How to play</h2><p>Send the link to one friend. Keep a call open if you’d like to talk. There’s no mic or chat in the game.</p><p>Read your own notes. Share a radio tip to unlock new moves. Lock one plan each. The lead rolls for the team. Low dice are good.</p><p>Swap roles at the clinic and vote on who gets the medicine. You both have to agree. Then defend the mast in two turns.</p>'
 dialog.showModal()
}
async function share(useSheet){
 if(current.until<=Date.now())return draw()
 try{
  if(useSheet)await navigator.share({title:'Last Light · Dustwave',url:link()})
  else{await navigator.clipboard.writeText(link());message('Link copied. Send it privately to one friend.')}
 }catch(e){
  if(e.name==='AbortError')return
  get('link')?.select()
  message('Select the private link and copy it manually.')
 }
}
async function act(id){
 if(id==='help'||id==='room')return help(id==='room')
 if(id==='copy'||id==='share')return share(id==='share')
 if(id==='retry')return sync()
 if(busy){
  if(!offline)message('Syncing. Try that move again in a moment.')
  return
 }
 if(id==='create'){
  auth={room:random(16),key:random(32),invite:random(32),op:'create'}
  save()
 }
 if(id==='join'){auth.pending=true;save()}
 if(id==='create'||id==='join')return exchange({op:id,invite:auth.invite})
 if(id==='close'){dialog.close();return exchange({op:id})}
 if(id==='replace')return exchange({op:id,invite:random(32),version:current.version})
 const p=current.play
 if(id==='decide'){voting=p.id;return draw()}
 if(id==='dawn'){dawn=p.id;return draw()}
 const [,op,num]=/^([A-Za-z]+)(\d*)$/.exec(id)
 await exchange({op:op==='job'?'background':op==='extra'?'roll':op,id:p.id,seq:current.seq,
  choice:num?Number(num):undefined,extra:op==='extra'?1:0,revision:p.fight?.version??p.decision?.revision})
}
document.addEventListener('click',e=>{
 const id=e.target.closest('button')?.dataset.do
 if(id)act(id)
 else if(e.target.id==='link')e.target.select()
})
document.addEventListener('visibilitychange',()=>document.hidden?clearTimeout(timer):sync())
window.addEventListener('online',sync)
window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
function launch(){
 const id=join?.[1]||resume?.[1]
 if(location.hash)history.replaceState(null,'','/')
 if(!id)return draw()
 try{auth=JSON.parse(sessionStorage.getItem(namespace+id))}catch{}
 if(!auth&&join)auth={room:id,key:random(32),op:'join',invite:join[2]}
 if(!auth)return end('Your seat belongs to the original tab. Return there or start a new room.')
 save()
 if(auth.op==='join'&&!auth.pending)return draw()
 game.innerHTML='<h2>Reconnecting…</h2>'
 exchange(auth.op?{op:auth.op,invite:auth.invite}:{op:'state'})
}
launch()
