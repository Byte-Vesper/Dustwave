// Keep unsent input in this browser tab. A draft never crosses a seat,
// campaign or character boundary, and is never submitted by reconnecting.
export function drafts(box,resize){
 let key='',active='',turn='',round=0,cache={}
 const load=()=>{
  try{
   const saved=JSON.parse(sessionStorage.getItem(key))
   if(saved&&Date.now()-saved.at<12*3600000)return saved
  }catch{}
  return {}
 }
 function persist(){
  if(!key)return
  try{
   if(!cache.action&&!cache.chat)sessionStorage.removeItem(key)
   else sessionStorage.setItem(key,JSON.stringify({...cache,at:Date.now()}))
  }catch{}
 }
 function store(){
  if(!key||!active)return
  cache[active]=box.value
  if(active==='action'){cache.turn=turn;cache.round=round}
  persist()
 }
 function write(value){
  box.value=value
  store();resize()
 }
 function park(){
  if(!key)return
  store();cache.parked=true;persist()
  key='';active='';turn='';cache={};box.value=''
 }
 function reset(){
  try{if(key)sessionStorage.removeItem(key)}catch{}
  key='';active='';turn='';cache={};box.value=''
 }
 function sync(g,s){
  const id='dustwave.input.'+JSON.stringify([g.table.id,s.who,g.players[s.who].name])
  const next=(s.ready&&!g.pending&&!g.enemy&&!g.turn.mine&&!g.turn.retry)?'action':'chat'
  const changed=id!==key
  if(changed){
   if(key)reset()
   key=id;cache=load()
  }
  const oldTurn=turn
  turn=g.turn.id;round=g.turn.round
  if(g.turn.mine||g.turn.retry||cache.round!==round||changed&&!cache.parked&&cache.turn!==turn){
   delete cache.action
   persist()
  }
  if(changed&&cache.parked){delete cache.parked;cache.turn=turn;persist()}
  if(changed||active!==next||turn!==oldTurn){
   active=next
   box.value=typeof cache[active]==='string'?cache[active]:''
   resize()
  }
 }
 box.addEventListener('input',store)
 return {sync,reset,park,store,write,
  get kind(){return active},
  get chat(){return cache.chat||''},
  set chat(v){cache.chat=v;if(active==='chat')box.value=v;persist()},
  clear(kind,text){
   if(cache[kind]?.trim()!==text)return
   cache[kind]='';persist()
   if(active===kind){box.value='';resize()}
  }
 }
}

export function heading(g,s){
 const other=s.who==='Seat1'?'Seat2':'Seat1'
 const own=g.turn.mine,partner=g.turn.submitted.includes(other)
 const who=g.pending?.who||g.enemy?.turn
 const online=!!s.phoneOnline?.[other]||!!s.present?.[other]
 let task='Plan your action'
 if(s.busy)task=s.stage||'Qwen is responding'
 else if(g.turn.retry)task=s.lastError||'Your turn is saved'
 else if(g.pending?.offer)task=who===s.who?'Choose the cost or failure':who+' chooses the outcome'
 else if(g.pending)task=(who===s.who?'Your roll':who+' rolls')+' · '+g.pending.skill+' D'+g.pending.diff
 else if(g.enemy)task=who===s.who?'Your turn · Attack or pass':who+' to act'
 else if(own)task='Ready · Waiting for '+other
 else if(partner)task=other+' is ready'
 else if(!s.ready)task=g.mode==='ai'?'Qwen paused':'Choose a path'
 return {task,other,online,partner,own:!!own,mine:who===s.who}
}

export function logReader({feed,list,latestBtn,unreadBtn,readout,onLatest}){
 let last=0,count=0,seen='',before='',newScene=false
 const hidden=()=>document.hidden||!feed.clientHeight
 function clear(){
  count=0;newScene=false;unreadBtn.classList.remove('unreadGame')
  readout.textContent='Latest'
 }
 function reset(){clear();last=0;seen='';before=''}
 function update(g,follow,html){
  const id=g.log.at(-1)?.id||0
  if(g.table.id!==seen||id<last){reset();seen=g.table.id}
  const fresh=last?g.log.filter(r=>r.id>last):[]
  if(fresh.length&&(!follow||hidden())){
   count+=fresh.length
   newScene||=fresh.some(r=>r.kind==='story')
   readout.textContent=(newScene?'New scene':'Latest')+' · '+count
   latestBtn.hidden=false
   if(hidden())unreadBtn.classList.add('unreadGame')
  }
  last=id
  if(html===before)return
  before=html
  const anchor=!follow&&feed.clientHeight?[...list.children].find(el=>el.getBoundingClientRect().bottom>feed.getBoundingClientRect().top):null
  const pos=anchor?.getBoundingClientRect().top
  const expanded=[...list.querySelectorAll('details[open]')].map(d=>d.closest('[data-log]')?.dataset.log)
  list.innerHTML=html
  for(const row of fresh.slice(-5)){
   if(row.kind!=='roll')continue
   const el=list.querySelector('[data-log="'+row.id+'"]')
   if(el&&localStorage.getItem('dw.vibrate')==='yes')navigator.vibrate?.(32)
   if(el&&localStorage.getItem('dw.dice')!=='no')el.classList.add(/takes \d+ damage/i.test(row.text)?'impactNow':'rollNow')
  }
  for(const d of list.querySelectorAll('details'))if(expanded.includes(d.closest('[data-log]')?.dataset.log))d.open=true
  const keep=anchor&&list.querySelector('[data-log="'+anchor.dataset.log+'"]')
  if(keep)feed.scrollTop+=keep.getBoundingClientRect().top-pos
 }
 function scene(id){
  const story=list.querySelectorAll('.storyText')
  const target=id==null?story[story.length-1]:list.querySelector('[data-log="'+Number(id)+'"]')
  if(!target)return onLatest()
  feed.scrollTop+=target.getBoundingClientRect().top-feed.getBoundingClientRect().top-8
 }
 return {update,clear,reset,scene}
}
