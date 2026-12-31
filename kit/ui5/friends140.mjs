import {radioCards} from './lastlight145.mjs'
import {ids} from './table-options.mjs'
import {form140,review140,report140,file140,save140} from './feedback140.mjs'
const $=id=>document.getElementById(id)
export function friends({audio,state,modal,esc,problem,phoneCall}){
 const cards=radioCards()
 let last=null,serial=0,clock,feedback,dawn
 const paragraph=x=>'<p>'+esc(x)+'</p>'
 const tip=x=>'<p class="fine140">'+esc(x)+'</p>'
 const btn=(k,t,desc='')=>'<button type="button" class="pick135" data-beta="'+k+'"><span><b>'+esc(t)+'</b>'+(desc?'<small>'+esc(desc)+'</small>':'')+'</span><i aria-hidden="true">›</i></button>'
 const back='<button type="button" data-beta="welcome">‹ First session</button>'
 const show=(title,body,label,handler,extra=back)=>modal(title,'<div class="profile135 beta140" data-literal>'+body+'</div>',label,handler,extra)
 const exit=()=>{clearTimeout(clock);last=null;serial++}
 $('dialog').addEventListener('close',()=>{if(!$('dialog').open){exit();feedback=null}})
 function welcome(){
  exit()
  const s=state(),player=s.room.profiles[ids.indexOf(s.who)].name
  const linked=s.access?.address
  show('First session','<section><small>First game · 16.0</small><b>'+esc('Welcome, '+player)+'</b>'+
   paragraph('Start with Last Light. Pick your crew’s backgrounds, learn the dice and defend a radio mast. Your saved game stays separate.')+'</section>'+
   (s.admin?btn('phones',linked?'Phone access':'Connect two phones',linked?'Match device labels and approve each player':'Optional · the computer can play as Player 1'):'')+
   btn('duo','Practice together','Last Light · two screens, three scenes, about 8 minutes')+
   btn('solo','Practice on my own','Play Last Light with a simulated partner')+
   btn('how','Play Dead Air',s.ready?'Plan together with the local GM':'Use guided choices without a model')+
   btn('feedback','Give feedback','Review a private file before sharing it')+
   (s.admin?btn('tests','Check player setups','Run the automated playtester'):''),
   'Back to game',()=>true,'')
 }
 function how(){
  const s=state()
  show('Playing Dead Air','<section><small>Game · Read the scene</small><b>Who goes first?</b>'+
   paragraph(s.ready?'Both of you can act. Plan privately and tap Ready. The local GM takes over after both actions are in.':'Tap a story choice to go straight ahead, or choose Plan together. The other player can agree and assist on a test. Try answering the phone at the gate.')+'</section>'+
   '<h3>When a test comes up</h3>'+paragraph('The named player rolls. A low number is good. If the result asks for a decision, that player makes it before play continues.')+
   '<h3>Keep in touch</h3>'+paragraph('Chat is public. Journal holds private discoveries. Read your notes and decide what to tell your partner.')+
   tip('Your host can connect a local model using Guided in the header. Open the table name or your name to return to First session.'),
   'Open game',()=>true)
 }
 function showDice(r){
  const die=(label,face,total)=>'<span>'+label+'<strong>'+face+'</strong><em>'+(total==null?'Unused':total===0?'Miss':'+'+total)+'</em></span>'
  return '<div class="roll140">'+r.dice.map((v,i)=>die('Lead '+(i+1),v,r.points[i])).join('')+
   die('Assist',r.assist.face,r.assist.leadHits?r.assist.counted:null)+'</div>'
 }
 const cases=n=>n+(n===1?' case':' cases')
 const promise=p=>'<section class="clue140"><small>'+(p.decision?.final?p.decision.kept?'Promise kept':'Promise broken':'Your private promise')+'</small>'+paragraph(p.promise)+'</section>'
 function decision(p,partner){
  const v=p.decision,r=p.result.outcome,f=v.final
  if(f)return '<section><small>Last Light complete</small><b>'+esc(f.title)+'</b>'+paragraph(f.text)+
    tip('Dry Creek · '+cases(f.creek)+' / Nightjar · '+cases(f.ward))+'</section>'+promise(p)+
    '<details><summary>Your route</summary>'+paragraph(r.bridge+' · '+r.bridgeTrace)+paragraph(r.path+' · '+r.trace+(r.lost?' · Lost a case':''))+'</details>'
  const first=v.pick===null
  let text='<h3>Who gets the medicine?</h3>'+promise(p)
  if(v.conflict)text+='<section><small>Two votes · One convoy</small>'+paragraph('You chose “'+v.choices[v.pick].label+'”.')+
    '<p>'+partner+' chose “'+esc(v.choices[v.other].label)+'”.</p>'+tip('Discuss the cost together. Either of you can change your own vote. You both have to agree.')+'</section>'
  else if(!first)return text+'<section><small>Private vote</small><b>'+esc(v.choices[v.pick].label)+'</b><div role="status">Waiting for '+partner+'. Your choice stays hidden until both votes are in.</div></section>'+btn('undoVote','Withdraw my vote')
  else if(!p.demo)text+=tip((v.partnerVoted?'Your partner has voted. ':'')+'Your choices stay hidden until you both vote. Agree on the same destination to finish.')
  return text+v.choices.map((m,i)=>v.pick===i?'':btn('vote'+i,(v.conflict&&v.other===i?'Agree · ':'')+m.label,m.cost)).join('')+(v.blocked?tip(v.blocked):'')
 }
 function draw(p){
  const drill='<div id="drill140" role="status" hidden></div>'
  const seat=state().who
  const practicePanel=html=>{
   const step=!p.crew.ready?'':p.fight?(p.fight.finished&&dawn===p.id?'end':'yard'):
    p.result?(p.decision?.pick!=null?'':'result'):p.mine===null?'opening':''
   const controls=step?'<div class="speak153"><button type="button" id="hear153">Listen</button><button type="button" data-pause153 hidden>Pause</button><button type="button" data-stop153 hidden>Stop</button><small data-voice-state role="status" hidden></small></div>':''
   show('Last Light',drill+controls+html,null,null)
   if(step)$('hear153').onclick=()=>audio.practice(p,step)
   const close=$('bottom').querySelector('[data-do=x]')
   if(close)close.textContent='Close practice'
  }
  if(!p.crew.ready)return practicePanel('<div class="signal140">Meet the crew</div>'+cards.intro(p,seat,btn,false))
  if(p.fight&&(!p.fight.finished||dawn!==p.id)){
   return practicePanel('<div class="signal140">Scene 3 of 3 · Nightjar yard</div>'+cards.yard(p,seat,btn,false))
  }
  const r=p.result,done=p.chapter===2,v=p.decision,finished=!!v?.final
  const step=v?.pick!=null?4:r?3:p.both?2:1
  const labels=done?['Plan','Roll','Result','Vote']:['Plan','Roll','Result']
  const line='<div class="step140">'+labels.map((x,i)=>'<span class="'+(i<step?'on':'')+'">'+(i+1)+' '+x+'</span>').join('')+'</div>'
  const ally=state().room.profiles[1-ids.indexOf(state().who)].name
  const partner=p.demo?'Your simulated partner':esc(ally)
  let text='<div class="signal140">Scene '+p.chapter+' of 3 · '+esc(p.title)+'</div>'+line+
    '<div class="roles141">'+(r?cases(r.outcome.cargo)+' · '+esc(r.outcome.trace):(p.lead?'You lead':'You assist')+' · '+partner+(p.lead?' assists':' leads')+' · '+cases(p.cargo))+'</div>'
  if(!r){
   if(p.mine===null){
    text+=cards.roster(p,seat)+paragraph(p.opening)+cards.voice(p.voice)+'<section class="clue140"><small>Private field note</small>'+paragraph(p.clue)+tip(p.promise)+'</section>'+
     (p.signal?'<section><small>From your partner</small>'+paragraph(p.signal)+'</section>':'')+
     (p.sent?'':btn('signal','Send radio tip',p.tip))+
     (p.linked?tip('Tips exchanged · '+(done?'Courier located':'Ferry located')):tip((p.sent?'Tip sent. Your promise stays private. ':'')+p.link))+
     '<h3>'+(p.lead?'Choose your approach':'Choose how to help')+'</h3>'+
     tip(p.lead?'Your partner’s die counts if you score. A 20 can alert the patrol.':'Your move takes effect even if your die misses. Your die counts if the lead scores.')+
     p.moves.map((m,i)=>btn('plan'+i,m.label,m.effect+' '+m.skill+' · '+m.target+' or less'+(m.bonus?' (+2)':'')+' · '+(p.lead?'Need '+m.difficulty:'One die'))).join('')
    if(p.partner)text+='<div role="status">Your partner is ready.</div>'
   }else if(!p.both){
    text+='<section><small>Your plan</small><b>'+esc(p.moves[p.mine].label)+'</b></section>'+
     '<div role="status">Waiting for your partner. On their device, open First session → Practice together.</div>'+btn('withdraw','Change my plan')
   }else{
    const {action:pick,aid}=p.joint
    text+='<section><small>Joint plan</small><b>'+esc(pick.label)+'</b>'+tip(pick.effect)+cards.roster(p,p.lead?ids[1-ids.indexOf(seat)]:seat)+'<b>'+esc(aid.label)+'</b>'+tip(aid.effect)+'</section>'
    if(p.demo)text+='<details><summary>Change your partner’s move</summary>'+p.aides.map((m,i)=>aid.label===m.label?'':btn('aid'+i,m.label,m.effect)).join('')+'</details>'
    if(p.lead)text+=tip('You need '+pick.difficulty+(pick.difficulty===1?' success.':' successes.')+' Each die at '+pick.target+' or below scores one. A '+pick.double+' or below scores two. Your partner rolls with you.')+
      (p.ap?tip('You earned '+p.ap+' practice AP at the bridge. Spend 1 for a third die on this last roll, or roll for free. Practice points expire here.'):'')+
      '<button type="button" class="primary" data-beta="roll">Roll 2d20 + assist'+(p.ap?' · Free':'')+'</button>'+
      (p.ap?'<button type="button" data-beta="bonus">Roll 3d20 + assist · 1 AP</button>':'')+
      (p.demo?btn('withdraw','Change my plan'):'')
    else text+='<div role="status">Both plans are ready. Waiting for '+partner+' to roll for the team.</div>'
   }
   text+=tip('Practice stays separate. Your campaign, supplies and private journal won’t change.')
  }else{
   const dice='<section><b>'+(r.ok?'Passed':'Missed')+' · '+r.hits+' '+(r.hits===1?'success':'successes')+'</b>'+showDice(r)+'</section>'+
    paragraph(r.story)+cards.voice(p.voice)+cards.bonds(p)+tip((r.assist.leadHits?r.assist.counted?'The assist added '+r.assist.counted+'.':'The assist roll was above its target.':'The lead scored zero, so the assist can’t count.')+
     (r.gain&&!done?' Carry '+r.gain+' practice AP into scene two.':'')+(r.comp?' A 20 added a complication.':''))+
    '<details><summary>How did the dice add up?</summary>'+
    paragraph('Lead · '+r.action.label+' · Need '+r.action.difficulty)+tip(r.target+' or less scores one. '+r.action.double+' or less scores two.')+
    paragraph('Assist · '+r.aid.label)+tip(r.assist.target+' or less scores one. '+r.aid.double+' or less scores two.')+
    (r.spent?tip('You spent 1 practice AP for the third lead die.'):'')+'</details>'
   text+=v?.pick!=null?'<details><summary>Last roll and story</summary>'+dice+'</details>':dice
   if(finished)text=decision(p,partner)+cards.dawn(p)+'<details><summary>Combat report</summary>'+cards.yard(p,seat,()=>'',false)+'</details>'
   else if(done)text+=decision(p,partner)
   if(p.replay)text+='<div role="status">Waiting for '+partner+' to confirm.</div>'
   else if(finished)text+=btn('again',p.demo?'Play again':p.partnerReplay?'Accept replay':'Replay together','Choose new backgrounds')
   else if(!done)text+=tip(p.demo?'Bring your simulated partner to the clinic.':'Both players confirm to swap roles. Your result carries over.')
   if(finished)text+=btn('feedback','Give feedback')
  }
  const next=finished||r&&!done&&!p.replay
  const nav=next?'<button type="button" data-beta="'+(done?'how':'again')+'" class="primary">'+(done?'Play Dead Air':p.demo?'To the clinic':p.partnerReplay?'Accept role swap':'Swap roles')+'</button>':''
  if(!nav)return practicePanel(text)
  show('Last Light',drill+text,null,null,back+nav)
  $('bottom').querySelector('[data-do=x]')?.remove()
 }
 // Recover by reading the server. A lost response must never replay a move,
 // spend another practice point or roll again after the phone wakes up.
 async function practice(op='read',demo=false,choice,extra=0){
  clearTimeout(clock)
  const req=++serial,marker=$('body').firstElementChild
  const stillHere=()=>serial===req&&$('dialog').open&&marker===$('body').firstElementChild
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000)
  const sync=()=>{if(serial===req&&$('dialog').open&&$('drill140'))practice('read',demo).catch(e=>problem(e.message))}
  try{
   const reply=await phoneCall('practice140',{op,demo,id:last?.id,choice,extra,revision:last?.fight?.version??last?.decision?.revision},controller.signal)
   if(!stillHere())return
   const p=reply.practice
   if(!p)throw Error('Reopen First session.')
   if(!last||!$('drill140')?.hidden||JSON.stringify(last)!==JSON.stringify(p)){
    const previous=last?.id===p.id&&last?.mine===p.mine&&!!last?.result===!!p.result&&last?.both===p.both&&
      last?.fight?.version===p.fight?.version&&last?.crew?.ready===p.crew.ready&&
      last?.decision?.pick===p.decision?.pick&&last?.decision?.revision===p.decision?.revision
    const open=previous&&$('body').querySelector('details[open]'),scroll=$('body').scrollTop
    draw(p)
    if(previous){
     if(open&&$('body').querySelector('details'))$('body').querySelector('details').open=true
     $('body').scrollTop=scroll
    }
   }
   last=p
   if(!demo)clock=setTimeout(sync,document.hidden?4500:1200)
  }catch(e){
   if(!stillHere())return
   if(!last||!$('drill140'))throw e
   const indicator=$('drill140')
   indicator.hidden=false
   indicator.innerHTML='<p>Checking the latest practice result. Your move won’t be sent again.</p><button type="button" data-beta="sync">Check now</button>'
   for(const button of $('modal').querySelectorAll('[data-beta]:not([data-beta="sync"],[data-beta="welcome"])'))button.disabled=true
   clock=setTimeout(sync,1800)
  }finally{clearTimeout(timer)}
 }
 function wake(){
  if(!document.hidden&&$('dialog').open&&$('drill140')&&last)practice('read',last.demo).catch(e=>problem(e.message))
 }
 window.addEventListener('online',wake)
 document.addEventListener('visibilitychange',wake)
 function form(){
  exit()
  show('Give feedback',form140(feedback||{}),'Review answers',d=>{
   feedback=report140(d)
   show('Review feedback',review140(feedback)+tip('Keep the JSON private. If you open a GitHub issue, describe what happened in your own words and leave out personal details.')+
    '<details><summary>View file contents</summary><textarea readonly rows="6">'+esc(file140(feedback))+'</textarea></details>',
    'Save feedback',()=>{
     save140(feedback)
     show('Feedback prepared',paragraph('Check your downloads for the feedback file. Nothing has been sent.')+btn('feedback','Review my answers'),null,null)
    },'<button type="button" data-beta="feedback">‹ Edit</button>')
  })
 }
 function open(action){
  if(action==='welcome')return welcome()
  if(action==='how')return how()
  if(action==='feedback')return form()
  if(action==='tests'){$('connect').click();$('body').querySelector('[data-do=play133]')?.click();return}
  if(action==='phones'){
   if(state().phoneOption)return $('invite').click()
   return show('Phone setup',paragraph('This host is in computer-only mode. To play from two phones, finish your turn first.')+tip('On Windows, run Start Dustwave again and choose Wi-Fi. On other systems, use the phone instructions in START HERE. Then choose Phones on the host and match the device labels.')+btn('solo','Try a solo practice roll'),null,null)
  }
  if(action==='duo'||action==='solo'){exit();return practice('read',action==='solo')}
  if(!last)return
  if(action==='dawn'&&last.fight?.finished){dawn=last.id;return draw(last)}
  if(action==='reselect')return practice('reselect',last.demo)
  if(/^job[01]$/.test(action))return practice('background',last.demo,Number(action.at(-1)))
  if(/^backing[0-3]$|^strike[0-2]$/.test(action))return practice(action.slice(0,-1),last.demo,Number(action.at(-1)))
  if(action==='bonus')return practice('roll',last.demo,undefined,1)
  if(action==='sync')return practice('read',last.demo)
  if(/^(plan|vote)[012]$|^aid[01]$/.test(action))return practice(action.slice(0,-1),last.demo,Number(action.at(-1)))
  if(['withdraw','again','roll','signal','undoVote'].includes(action))return practice(action,last.demo)
 }
 document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-beta]')
  if(!button)return
  button.disabled=true
  try{await open(button.dataset.beta)}catch(err){problem(err.message)}
  finally{if(!$('drill140')||$('drill140').hidden||['sync','welcome'].includes(button.dataset.beta))button.disabled=false}
 })
 let first=true
 return {welcome,form,phones:()=>open('phones'),arrive(){
  const s=state()
  if(!first||s.setup||!s.who||!s.room)return
  first=false
  if(s.admin||$('dialog').open||s.g.turn.round!==1||s.busy||s.g.turn.retry||s.g.enemy||s.g.pending)return
  try{
   const visit='dw140-guide-'+s.room.id+'-'+s.who
   if(localStorage.getItem(visit))return
   localStorage.setItem(visit,'seen')
  }catch{}
  welcome()
 }}
}
