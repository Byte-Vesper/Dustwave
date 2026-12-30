import {ids} from './table-options.mjs'
import {form140,review140,report140,file140,save140} from './feedback140.mjs'
const $=id=>document.getElementById(id)
export function friends({state,modal,esc,problem,phoneCall}){
 let last=null,serial=0,clock,feedback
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
  show('First session','<section><small>Friends & family · 14.0</small><b>'+esc('Welcome, '+player)+'</b>'+
   paragraph('One player takes the lead. The other can help. Try a practice roll, then play Dead Air together.')+'</section>'+
   (s.admin?btn('phones',linked?'Phone access':'Connect two phones',linked?'Match device labels and approve each player':'Optional · the computer can play as Player 1'):'')+
   btn('duo','Practice together','Last Light · two players, one roll, no AI needed')+
   btn('solo','Practice on my own','Learn the dice with a simulated partner')+
   btn('how','Play Dead Air',s.ready?'Plan together with the local GM':'Use guided choices without a model')+
   btn('feedback','Give feedback','Review a private file before sharing it')+
   (s.admin?btn('tests','Check player setups','Run the automated playtester'):''),
   'Back to game',()=>true,'')
 }
 function how(){
  const s=state()
  show('Playing Dead Air','<section><small>Game · Read the scene</small><b>Who goes first?</b>'+
   paragraph(s.ready?'Both of you can act. Plan privately and tap Ready. The local GM takes over after both actions are in.':'Pick one of the story choices together. One player taps it for the party. Try answering the phone at the gate.')+'</section>'+
   '<h3>When a test comes up</h3>'+paragraph('The named player rolls. A low number is good. If the result asks for a decision, that player makes it before play continues.')+
   '<h3>Keep in touch</h3>'+paragraph('Chat is public. Journal holds private discoveries. Read your notes and decide what to tell your partner.')+
   tip('Your host can connect a local model using the Qwen button. Open the table name or your name to return to First session.'),
   'Open game',()=>true)
 }
 function showDice(r){
  const die=(label,face,total)=>'<span>'+label+'<strong>'+face+'</strong><em>'+(total==null?'Unused':total===0?'Miss':'+'+total)+'</em></span>'
  return '<div class="roll140">'+r.dice.map((v,i)=>die('Lead '+(i+1),v,r.points[i])).join('')+
   die('Assist',r.assist.face,r.assist.leadHits?r.assist.counted:null)+'</div>'
 }
 function draw(p){
  const demo=p.demo?'Solo practice':'Two-player practice',r=p.result
  const step=r?3:p.both?2:1
  const line='<div class="step140">'+['Plan','Roll','Result'].map((x,i)=>'<span class="'+(i<step?'on':'')+'">'+(i+1)+' '+x+'</span>').join('')+'</div>'
  let text=line+'<div class="signal140">'+demo+' · '+(p.lead?'You lead':'You assist')+'</div>'
  if(!r){
   text+=paragraph('A convoy is driving toward a broken bridge in a dust storm. You have a radio, a frayed cable and seconds to warn them.')+
    '<section class="clue140"><small>Only you can see this</small>'+paragraph(p.clue)+'</section>'
   if(p.mine===null){
    text+=tip(p.lead?'Choose a plan. Your partner can add a die. Tell them what you found.':'Pick a way to help. You contribute one die if the lead gets a success.')+
      p.moves.map((m,i)=>btn('plan'+i,m.label,m.skill+' · '+m.target+' or lower · '+(p.lead?'Need '+m.difficulty:'One die'))).join('')
    if(p.partner)text+='<div role="status">Your partner is ready.</div>'
   }else{
    text+='<section><small>Your plan</small><b>'+esc(p.moves[p.mine].label)+'</b></section>'
    if(!p.both){
     text+='<div role="status">Waiting for your partner. On their device, open First session → Practice together.</div>'+btn('withdraw','Change my plan')
    }else if(p.lead){
     const pick=p.moves[p.mine]
     text+=tip('You need '+pick.difficulty+(pick.difficulty===1?' success.':' successes.')+' Each die at '+pick.target+' or below scores one. A '+pick.double+' or below scores two. Your partner rolls with you.')+
      '<button type="button" class="primary" data-beta="roll">Roll 2d20 + assist</button>'
    }else text+='<div role="status">Both plans are ready. The lead rolls for the team.</div>'
   }
   text+=tip('Practice stays separate. Your campaign, supplies and private journal won’t change.')
  }else{
   const lead=r.assist.leadHits
   text+='<section><small>'+esc(r.action.skill)+' · Difficulty '+r.action.difficulty+'</small>'+
    '<b>'+(r.ok?'Passed':'Missed')+' · '+r.hits+' '+(r.hits===1?'success':'successes')+'</b>'+showDice(r)+
    paragraph('Lead · '+r.action.label)+tip(r.target+' or less scores one. '+r.action.double+' or less scores two.')+
    paragraph('Assist · '+r.aid.label)+tip(r.assist.target+' or less scores one. '+r.aid.double+' or less scores two.')+'</section>'+
    tip((lead?r.assist.counted?'The lead scored, so your team gets the assist too.':'The assist roll was above its target.':'The lead missed both dice, so the assist can’t count.')+
     (r.gain?' In a campaign this would earn '+r.gain+' party action '+(r.gain===1?'point.':'points.'):'')+(r.comp?' Rolling a 20 adds a complication.':''))+
    paragraph(r.story)+(p.replay?'<div role="status">Waiting for your partner to agree to another roll.</div>':
     btn('again',p.demo?'Practice again':p.partnerReplay?'Accept role swap':'Swap roles and practice again',p.demo?'':p.partnerReplay?'Your partner wants to try the other role':'Both players confirm before switching'))+btn('feedback','Give feedback')
  }
  show('Last Light','<div id="drill140" hidden></div>'+text,null,null)
 }
 async function practice(op='read',demo=false,choice){
  clearTimeout(clock)
  const req=++serial,marker=$('body').firstElementChild
  const reply=await phoneCall('practice140',{op,demo,id:last?.id,choice})
  if(serial!==req||!$('dialog').open||marker!==$('body').firstElementChild)return
  const p=reply.practice
  if(!p)throw Error('Reopen First session.')
  if(!last||JSON.stringify(last)!==JSON.stringify(p))draw(p)
  last=p
  if(!p.demo)clock=setTimeout(()=>{if($('dialog').open&&$('drill140'))practice().catch(e=>problem(e.message))},1200)
 }
 function form(){
  exit()
  show('Give feedback',form140(feedback||{}),'Review answers',d=>{
   feedback=report140(d)
   show('Review feedback',review140(feedback)+tip('Save the JSON and send it privately to the person who invited you. No need to send your save or any screenshots.')+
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
  if(/^plan[01]$/.test(action))return practice('plan',last.demo,Number(action.at(-1)))
  if(['withdraw','again','roll'].includes(action))return practice(action,last.demo)
 }
 document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-beta]')
  if(!button)return
  button.disabled=true
  try{await open(button.dataset.beta)}catch(err){problem(err.message)}
  finally{button.disabled=false}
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
