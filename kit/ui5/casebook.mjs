import {mug} from './atlas.mjs'
import {places} from './valley.mjs'
const open=q=>q.status==='active'||q.status==='lead'
const clock=q=>q.left==null?'':q.left>0?q.left+'h left':'Deadline passed'
const locked=({g,state})=>!!(state.busy||g.pending||g.enemy||g.turn.submitted.length||g.turn.retry)
export function casebook({current,btn,note,group,esc,modal,guarded,toast,go,compose}){
 const label=(s,cls='')=>'<small class="stamp '+cls+'">'+esc(s)+'</small>'
 const text=(head,value)=>value?'<div class="intel">'+label(head)+'<p>'+esc(value)+'</p></div>':''
 const fold=(title,body)=>body?'<details class="fileFold"><summary>'+esc(title)+'</summary>'+body+'</details>':''
 const link=(record,inside,cls='')=>'<button type="button" class="fileLink '+cls+'" data-cmd="file" data-key="'+esc(record.id)+'" data-index="'+esc([record.where,record.contact,record.want,record.topic,...(record.aliases||[])].join(' '))+'">'+inside+'<span class="fileArrow" aria-hidden="true">›</span></button>'
 const summary=(q,focused)=>link(q,'<div>'+label((focused?'★ Tracking':q.type+' · '+q.status)+(clock(q)?'  /  '+clock(q):''),q.left!=null&&q.left<=3?'due':'')+'<b>'+esc(q.name)+'</b><p>'+esc(open(q)&&q.next||q.text)+'</p></div>',focused?'focused':'')
 const person=p=>link(p,mug(p.name)+'<div><b>'+esc(p.name)+'</b>'+label([p.where,'R'+p.round].filter(Boolean).join(' · '))+'<p>'+esc(p.text)+'</p></div>','personLink')
 const trail=r=>fold('History · '+r.history.length,'<ol class="trail">'+r.history.slice().reverse().map(x=>'<li>'+label('Round '+x.round+(x.status?' · '+x.status:''))+'<p>'+esc(x.text)+'</p>'+(x.change?'<div class="changed">'+esc(x.change)+'</div>':'')+'</li>').join('')+'</ol>')
 const draft=s=>btn('draftMove',s,s,'moveDraft')
 const actions=(title,options)=>{
  const {g,state}=current()
  const allowed=state.ready&&!g.pending&&!g.enemy&&!g.turn.mine&&!g.turn.retry&&!state.busy
  return '<section class="fileActions"><h3>'+esc(title)+'</h3>'+note(allowed?'Tap to draft in Game. Review before sending.':'Drafts are available when you can plan an action.')+options.map(s=>allowed?draft(s):'<p class="readOnlyMove">'+esc(s)+'</p>').join('')+'</section>'
 }
 function quest(q,b){
  const running=open(q),focus=b.tracked===q.id,busy=locked(current())
  const links=b.contacts.filter(p=>q.people.includes(p.id))
  const options=q.paths.length?q.paths:q.next?[q.next]:['Look for another way to pursue “'+q.name+'” without putting anyone in danger.','Investigate who benefits if we abandon “'+q.name+'”.']
  const context=[q.where,q.contact].filter(Boolean).join(' · ')
  return '<section class="fileHero">'+label(q.type+' / '+q.status+(focus?' / ★ Tracking':''))+'<h2>'+esc(q.name)+'</h2>'+
   (context?'<div class="filePlace">'+esc(context)+'</div>':'')+
   (q.left!=null?'<div class="timeLeft '+(q.left<=3?'urgent':'')+'">'+esc(clock(q))+' · game time</div>':'')+
   (q.detour?text('Changed circumstances · Round '+q.detour.round,q.detour.outcome):'')+
   text(running?'Next step':'Outcome',running&&q.next||q.text)+text('At stake',q.stakes)+
   (running?btn('trackQuest',focus?'Stop tracking':'Track for both players',q.id,focus?'':'prime',busy):'')+
   (busy?note('Finish the turn to change shared quests.'):'')+'</section>'+
   (running?actions('Possible approaches',options):'')+
   (links.length?'<div class="fileLinks"><h3>People involved</h3>'+links.map(person).join('')+'</div>':'')+
   fold('Background',text('Approach taken',q.taken)+text('Current record',running&&q.next&&q.text!==q.next?q.text:''))+
   trail(q)+fold('Correct shared record',note('Changes the record for both players. No rewards are granted.')+btn('resolveQuest',running?'Record outcome':'Reopen lead',q.id,'',busy))
 }
 function contact(p,b){
  const linked=b.quests.filter(q=>q.people.includes(p.id))
  const topic=p.topic||linked.find(open)?.name
  const {g}=current()
  const approach=['Try to reach '+p.name+' and ask '+(topic?'about '+topic:'what they need from us')+'.','Offer '+p.name+' a favor in exchange for information, without promising anything yet.','Compare what we know about '+p.name+' with the evidence before trusting them.']
  const bonds=['Seat1','Seat2'].map(s=>'<div><div class="bond"><strong>'+esc(g.players[s].name)+(g.players[s].name===s?'':' <small>· '+s+'</small>')+'</strong><b>'+esc(p.bonds[s])+'</b></div>'+note(p.reasons[s]||'No clear reaction yet.')+
   (p.reactions?note('Fear '+p.reactions[s].fear+'/3 · Loyalty '+p.reactions[s].loyalty+'/3'):'')+'</div>').join('')
  return '<section class="fileHero"><div class="face">'+mug(p.name)+'<div>'+label('Round '+p.round)+'<h2>'+esc(p.name)+'</h2><div class="filePlace">'+esc(p.where||'')+'</div></div></div>'+
   text('Also known as',p.aliases?.join(' / '))+'<p class="reportText">'+esc(p.text)+'</p>'+text('Wants',p.want)+text('Ask about',topic)+'</section>'+
   '<div class="bondPair">'+bonds+'</div>'+
   actions('Conversation starters',approach)+
   (linked.length?'<div class="fileLinks"><h3>Connected leads</h3>'+linked.map(q=>summary(q,b.tracked===q.id)).join('')+'</div>':'')+
   fold('What they remember',(p.memories||[]).slice().reverse().map(m=>text(m.who+' · '+m.kind+' · R'+m.round,m.quote)).join(''))+trail(p)
 }
 function list(section){
  const b=current().g.casebook
  if(section==='Contacts')return b.contacts.map(person).join('')||note('Story contacts appear after a public encounter.')
  if(section==='Signals')return b.offers.map(j=>'<button class="fileLink" type="button" data-cmd="listenJob" data-key="'+esc(j.id)+'"><div>'+label(j.place+' · '+j.hours+'h')+'<b>'+esc(j.name)+'</b><p>'+esc(j.person)+'</p></div><span class="fileArrow">›</span></button>').join('')||note('No new signals.')
  const qs=b.quests.filter(x=>open(x)===(section==='Open'))
  if(section==='Open')qs.sort((a,c)=>Number(c.id===b.tracked)-Number(a.id===b.tracked)||(a.left??Infinity)-(c.left??Infinity))
  return qs.map(q=>summary(q,q.id===b.tracked)).join('')||note(section==='Open'?(b.offers.length?'No open leads. Check Signals for optional jobs.':'No open leads yet.'):'Nothing resolved yet.')
 }
 function detail(id){
  const b=current().g.casebook,q=b.quests.find(q=>q.id===id),p=b.contacts.find(p=>p.id===id)
  return q?quest(q,b):p?contact(p,b):note('This entry is no longer available.')
 }
 function action(cmd,k){
  const {g,state}=current(),b=g.casebook
  const q=b.quests.find(q=>q.id===k)
  if(cmd==='draftMove'){
   if(!state.ready||g.pending||g.enemy||g.turn.mine||g.turn.retry||state.busy)toast('Wait for the next planning step or withdraw your action first.')
   else compose(k)
   return true
  }
  if(cmd==='listenJob'){
   const j=b.offers.find(o=>o.id===k)
   if(!j)return true
   modal(j.name,label(j.place+' · '+j.person)+text('Transmission',j.briefing)+text('At stake',j.stakes)+note('Accepting tracks this job for both players and starts a '+j.hours+'-hour clock in game time. Your other quests stay open.')+(locked(current())?note('Finish the turn before accepting a job.'):''),locked(current())?'':'Accept signal',async()=>{
    const ok=await guarded('takeJob',{id:j.id})
    if(ok)go(current().g.casebook.tracked)
    return ok
   })
   return true
  }
  if(cmd==='trackQuest'&&q){
   const pinned=b.tracked===q.id
   modal(pinned?'Stop tracking?':'Track this quest?',text('Party focus',q.name)+note('This updates both screens. Other leads stay open.'),pinned?'Unpin':'Track quest',()=>guarded('trackQuest',{id:q.id}))
   return true
  }
  if(cmd==='resolveQuest'&&q){
   modal(open(q)?'Record outcome':'Reopen lead',note(q.name)+(open(q)?'<label>Outcome<select name="status"><option value="completed">Completed</option><option value="failed">Failed</option></select></label>':'<input type="hidden" name="status" value="active">')+'<label>What changed?<textarea name="text" maxlength="300" required rows="3"></textarea></label>'+note('Both players and Qwen will see this update.'),'Save record',d=>guarded('resolveQuest',{id:q.id,...d}))
   return true
  }
  return false
 }
 function nearby(g){
  const here=places[g.world.place].name.toLowerCase()
  const records=g.casebook.quests.filter(q=>open(q)&&q.where?.toLowerCase().includes(here))
  return records.length?group('Leads here',records.map(q=>summary(q,q.id===g.casebook.tracked)).join('')):''
 }
 return {list,detail,action,nearby}
}
