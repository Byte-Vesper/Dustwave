// The whole short runs in this tab. Only explicit links can navigate away.
const get=id=>document.getElementById(id)
const game=get('game'),main=get('main'),dialog=get('dialog')
const [one,two]=seats
const cards=radioCards()
let round,lead,helper,mode,screen,player,stamp,locked=false
function die(sides){
 const n=new Uint32Array(1),bound=2**32-2**32%sides
 do{crypto.getRandomValues(n)}while(n[0]>=bound)
 return n[0]%sides+1
}
const glyph=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const name=key=>key===one?'Player 1':'Player 2'
const duo=()=>mode==='duo'
const move=(action,title,more='',mark='',primary=false)=>
 '<button type="button" class="option'+(primary?' primary':'')+'" data-do="'+action+'">'+(mark?glyph(mark):'')+
 '<span><b>'+title+'</b>'+(more?'<small>'+more+'</small>':'')+'</span>'+glyph('next')+'</button>'
const button=(id,title,primary=true,mark='next')=>'<button type="button" class="'+(primary?'primary':'secondary')+'" data-do="'+id+'">'+title+(mark?glyph(mark):'')+'</button>'
const view=k=>round.view(k,!duo())
const send=(who,op,values={})=>round.run(who,{op,demo:!duo(),id:stamp,...values})
const count=n=>n+(n===1?' success':' successes')
const actionPoints=n=>n+(n===1?' action point':' action points')
function display(html,phase=0){
 const p=round&&view(lead)
 main.classList.toggle('playing',!!p)
 main.classList.toggle('night',p?.chapter===2)
 main.classList.toggle('walking',!!p?.onFoot)
 main.classList.toggle('yard',screen==='yard'&&p.fight.gun>0)
 main.classList.toggle('noMast',p?.fight?.mast===0)
 main.classList.toggle('dawn',screen==='end'||screen==='review')
 const title=screen==='crew'?'Meet the crew':'Scene 0'+(p?.fight?3:p?.chapter)+' / 03'
 const labels=screen==='crew'?(duo()?['Rowan','Finch']:['Solo']):p?.fight?['Radio','Fight','Dawn']:p?.chapter===2?['Plan','Roll','Result','Decide']:['Plan','Roll','Result']
 if(p?.fight)phase=screen==='yard'?Number(!!p.fight.call):2
 get('reset').hidden=!p
 const steps=p?'<div class="steps"><span>'+title+'</span><div class="meter">'+labels.map((label,i)=>
  '<span '+(phase===i?'class="now" aria-current="step"':'')+'><i></i>'+label+'</span>').join('')+'</div></div>':''
 game.innerHTML=steps+html
 if(p)game.focus({preventScroll:true})
 window.scrollTo(0,0)
}
function home(){
 round=null;mode=null;screen='start'
 display('<div class="intro"><div><div class="meta">1–2 players<i></i>8 minutes<i></i>2d20</div>'+
  '<h2>Can you save the convoy?</h2><p class="copy">Three cases of medicine. A broken bridge. Two communities counting on you. Pick your backgrounds, deliver the last doses and defend the valley’s only radio mast.</p></div>'+
  '<div class="stack">'+move('solo','Play solo','Lead Rowan and Finch.','single',true)+move('duo','Pass &amp; play','Two players share this device.','crew')+'</div></div>')
}
function start(kind){
 mode=kind
 let index=0
 round=makeSession({seats,scenes,combine,score,die,check,randomId:()=>String(++index)})
 begin()
}
let revealStep
const cases=n=>n+' '+(n===1?'case':'cases')
const party=p=>'<div class="stock"><span>Cargo</span><b>'+cases(p.cargo)+'</b>'+(p.ap&&!p.bridge?'<span>· '+p.ap+' AP</span>':'')+'</div>'
const promise=p=>'<div class="promise"><div class="kicker">'+glyph('eye')+'Your promise</div>'+p.promise+'</div>'
const who=p=>'<div class="who">'+(duo()?name(player):'Solo')+' · '+(p.lead?'You lead':'You assist')+party(p)+'</div>'+cards.roster(p,player)
const task=(m,i)=>move('plan'+i,m.label,'<span class="consequence">'+m.effect+'</span>'+m.skill+' · '+m.target+' or less'+(m.bonus?' (+2)':'')+' · '+(m.difficulty?'Need '+count(m.difficulty):'Assist'))
function begin(){
 lead=view(one).lead?one:two
 helper=lead===one?two:one
 stamp=view(lead).id
 const next=view(lead).crew.people.find(c=>!c.background)
 if(next){
  screen='crew';player=next.seat
  display(cards.intro(view(player),player,move,duo()),Number(player===two))
  return
 }
 if(duo())handoff(lead,'brief')
 else plan(lead)
}
function handoff(who,step){
 player=who;screen='cover';revealStep=step
 const icon=step==='vote'||step==='review'?'eye':'crew'
 const caption=step==='review'?'Private outcome':step==='vote'?'Private decision':step==='brief'?(view(lead).chapter===1?'First up':'Roles swapped'):who===helper?'Scout report':'Support move hidden'
 const text=step==='review'?'Check your own promise.':step==='vote'?'Choose who gets the medicine.':who===lead?'You lead this scene.':'You assist this time.'
 display('<div class="center">'+glyph(icon)+'<p class="kicker">'+caption+'</p>'+
  '<h2>Hand to '+name(who)+'</h2><p class="copy">'+text+' Let the other player look away before you continue.</p>'+
  button('reveal','I’m '+name(who)+' · Continue')+'</div>',step==='review'||step==='vote'?3:0)
}
const sent=()=>'<div class="received">'+glyph('signal')+'<span><b>Tip sent</b> · Your promise stays private.</span></div>'
const signal=p=>move('signal','Send radio tip',p.tip,'signal')
const incoming=p=>p.signal?'<div class="received">'+glyph('signal')+'<span><b>From your partner</b><br>'+p.signal+'</span></div>':''
const clue=p=>cards.voice(p.voice)+'<div class="clue"><div class="kicker">'+glyph('eye')+'Field note</div><p>'+p.clue+'</p></div>'
function brief(){
 const p=view(player)
 screen='brief'
 display('<div class="split"><section>'+who(p)+'<h2>'+p.title+'</h2><p class="copy">'+p.opening+'</p>'+clue(p)+'</section>'+
  '<section class="stack">'+promise(p)+'<h3>What should your partner hear?</h3>'+signal(p)+
  button('quiet','Keep the tip private',false,'')+'<p class="note">'+p.link+' You’ll choose your move after your partner.</p></section></div>')
}
function plan(w){
 player=w;screen='plan'
 const p=view(w)
 const relay=p.sent?(!p.linked?sent():''):signal(p)
 display('<div class="split"><section>'+who(p)+'<h2>'+p.title+'</h2><p class="copy">'+p.opening+'</p>'+clue(p)+
  (duo()&&p.lead?'<details><summary>My promise</summary>'+promise(p)+'</details>':promise(p))+'</section>'+
  '<section class="stack">'+incoming(p)+relay+
  (p.linked?'<p class="eyebrow">Tips exchanged · '+(p.chapter===1?'Ferry located':'Courier located')+'</p>':'<p class="note">'+p.link+'</p>')+
  '<h3>'+(p.lead?'Choose your approach':'Choose how to help')+'</h3>'+
  p.moves.map(task).join('')+
  '<p class="note">'+(p.lead?'Your partner’s die counts if you score. A 20 can alert the patrol.':'Your action takes effect even if your assist die misses.')+'</p></section></div>')
}
function choose(i){
 send(player,'plan',{choice:i})
 if(duo()&&player===helper)return handoff(lead,'plan')
 ready()
}
function ready(){
 screen='ready'
 const p=view(lead),{action:a,aid}=p.joint
 const assist='<div class="received"><span><b>'+aid.label+'</b><br>'+aid.effect+'</span></div>'
 display('<div class="split"><section><div class="who">'+(duo()?'Both players · Look together':'Your plan is ready')+party(p)+'</div>'+
  '<h2>'+a.label+'</h2><p class="copy">'+a.effect+'</p>'+cards.roster(p,helper)+assist+
  '<span class="stat">'+a.skill+' · Need '+count(a.difficulty)+'</span>'+
  '<p class="hint">Each lead die at '+a.target+' or below scores one. A '+a.double+' or below scores two. The assist die counts if you score at least once.</p></section>'+
  '<section class="stack">'+(!duo()?'<details><summary>Change your partner’s move</summary>'+p.aides.map((m,i)=>m.label!==aid.label?move('aid'+i,m.label,m.effect):'').join('')+'</details>':'')+
  (p.ap?'<p class="eyebrow">'+actionPoints(p.ap)+' earned at the bridge</p><p>One buys an extra die. Practice points expire after this scene.</p>':'<p class="eyebrow">'+(duo()?name(lead)+' rolls for both of you':'Roll for the team')+'</p>')+
  button('roll','Roll 2d20 + assist'+(p.ap?' · Free':''),true,'die')+
  (p.ap?button('extra','Roll 3d20 + assist · 1 AP',false,'die'):'')+(!duo()?button('rethink','Change my plan',false,''):'')+'</section></div>',1)
}
function scoreCard(label,face,hits){
 return '<div class="die'+(hits?'':' quiet')+'"><small>'+label+'</small><b>'+face+'</b><em>'+(hits==null?'Unused':hits?'+'+hits:'Miss')+'</em></div>'
}
function results(){
 screen='result'
 const p=view(lead),r=p.result,h=r.assist,done=p.chapter===2
 const earned=!done&&r.gain?'You earned '+actionPoints(r.gain)+'. You can spend one in the next scene.':''
 const dice=r.dice.map((n,i)=>scoreCard(i===2?'Bonus':'Lead '+(i+1),n,r.points[i])).join('')+scoreCard('Assist',h.face,h.leadHits?h.counted:null)
 const line=!h.leadHits?'The lead scored zero, so the assist couldn’t count.':
  !h.counted?'The assist missed its target of '+h.target+'.':
  h.leadHits<r.action.difficulty&&r.ok?'Your partner’s assist turned a miss into a success.':'Your partner added '+count(h.counted)+'.'
 const summary=done?'The last shipment':r.outcome.truck?'Across the bridge':'On foot from here'
 display('<div class="split"><section><div class="who">'+(done?'Nightjar clinic':'The broken span')+party(r.outcome)+'</div><h2>'+summary+'</h2><p class="copy">'+r.story+'</p>'+
 cards.voice(p.voice)+cards.bonds(p)+'<p class="eyebrow">'+r.outcome.trace+'</p>'+(earned?'<p class="stat">'+earned+'</p>':'')+'</section>'+
 '<section class="stack"><h3>'+(r.ok?'Passed':'Missed')+' · '+count(r.hits)+'</h3><div class="dice">'+dice+'</div>'+
 '<p>'+line+'</p><details><summary>How did the dice add up?</summary>'+
 '<p>Lead · '+r.action.skill+'. '+r.target+' or less scores one. '+r.action.double+' or less scores two.</p>'+
 '<p>Assist · '+r.aid.skill+'. '+h.target+' or less scores one. '+r.aid.double+' or less scores two. The lead must score first.</p>'+
 '<p>'+count(h.leadHits)+' from the lead + '+h.counted+' from the assist = '+r.hits+'. You needed '+r.action.difficulty+'.</p>'+
 (r.spent?'<p>You spent one action point on the third die.</p>':'')+
 (r.comp?'<p>A 20 brought a complication into the story, even if the team passed.</p>':'')+'</details>'+
  (done?button('decide','Decide who gets the medicine'):button('advance',duo()?'Swap roles · To the clinic':'Continue to the clinic'))+'</section></div>',2)
}
function ballot(){
 screen='vote'
 const p=view(player),v=p.decision,r=p.result.outcome
 display('<div class="split"><section><div class="who">'+(duo()?name(player)+' · Private vote':'Your call')+party(r)+'</div>'+
  '<h2>Who gets the medicine?</h2><p class="copy">The ward needs every dose. So do the families at Dry Creek. You have until dawn to decide.</p>'+
  promise(p)+'<p class="hint">'+(duo()?'Both of you must agree. Your choice stays hidden until both votes are in.':'Your radio operator leaves this decision to you.')+'</p></section>'+
  '<section class="stack">'+v.choices.map((m,i)=>move('vote'+i,m.label,m.cost)).join('')+
  (v.blocked?'<p class="note">'+v.blocked+'</p>':'')+
  (v.conflict?button('discuss','Keep my vote',false,''):'')+'</section></div>',3)
}
function vote(choice){
 const prior=view(player).decision
 if(prior.pick!==choice)send(player,'vote',{choice,revision:prior.revision})
 const v=view(lead).decision
 if(view(lead).fight)return yard()
 if(v.conflict)return discuss()
 handoff(two,'vote')
}
function yard(){
 screen='yard'
 display(cards.yard(view(one),one,move,duo()))
}
function actInYard(id){
 const f=view(one).fight
 send(duo()?f.actor:one,id.startsWith('strike')?'strike':'backing',{choice:Number(id.at(-1)),revision:f.version})
 yard()
}
function discuss(){
 screen='discuss'
 const rows=seats.map((k,i)=>{
  const v=view(k).decision,route=v.choices[v.pick]
  return '<section class="stack"><div class="eyebrow">'+name(k)+' chose</div><h3>'+route.label+'</h3><p class="copy">'+route.cost+'</p>'+
   button('change'+i,name(k)+' · Reconsider',false,'')+'</section>'
 })
 display('<div class="who">Both players · Look together</div><h2>Two votes. One convoy.</h2><p class="copy">Discuss what matters to each of you. Either player can revise their own vote. Both must choose the same route.</p><div class="split tally">'+rows.join('')+'</div>',3)
}
function personal(p){
 return '<div class="promise"><div class="kicker">'+glyph('eye')+(p.decision.kept?'Promise kept':'Promise broken')+'</div>'+p.promise+'</div>'
}
function review(){
 screen='review'
 display('<div class="center"><h2>'+name(player)+'</h2>'+personal(view(player))+button('return','Back to the shared ending')+'</div>',3)
}
function ending(){
 screen='end'
 const p=view(lead),r=p.result.outcome,f=p.decision.final
 display('<div class="split"><section><div class="who">Last Light · Complete</div><h2>'+f.title+'</h2><p class="copy">'+f.text+'</p>'+
  '<div class="counts"><span>Dry Creek<b>'+cases(f.creek)+'</b></span><span>Nightjar<b>'+cases(f.ward)+'</b></span></div>'+
  (duo()?'<div class="replay">'+button('review0','P1 · Promise',false,'eye')+button('review1','P2 · Promise',false,'eye')+'</div>':personal(p))+'</section>'+
  '<section class="stack">'+cards.dawn(p)+'<details><summary>Your route</summary><div class="trail"><p><b>'+r.bridge+'</b> · '+r.bridgeTrace+'</p><p><b>'+r.path+'</b> · '+r.trace+(r.lost?' · Lost a case':'')+'</p></div></details>'+
  '<a class="primaryLink" target="_blank" rel="noreferrer" href="'+get('full').href+'">Play the full game '+glyph('next')+'</a>'+
  '<p class="note">Dead Air adds separate phones and saved campaigns. Host it on a computer with Docker.</p><div class="replay">'+button('again','Play again',false,'restart')+button('home','Change mode',false,'')+'</div></section></div>',3)
}
function info(reset){
 get('detail').innerHTML=reset?'<h2 id="helpTitle">Restart Last Light?</h2><p>This clears the current practice run on this device.</p>'+button('confirm','Start over',false,'restart'):
 '<h2 id="helpTitle">How to play</h2><p><strong>Three scenes, one team.</strong> Play solo or pass the device to a friend. Pick a background to raise the target on your strongest skills. Read your own clue and promise. Exchange both radio tips in a scene to find a new option. Each helper move has an effect even if its die misses.</p>'+
 '<p><strong>Roll low.</strong> The lead rolls two twenty-sided dice. Each result at or below the target is a success. Very low rolls count twice.</p>'+
 '<p><strong>Help your partner.</strong> The assist die counts only if the lead scores. A 20 adds trouble, even on a successful roll.</p>'+
 '<p><strong>Spend a point.</strong> Extra successes in the first scene give you action points. One buys a third lead die at the clinic.</p>'+
 '<p><strong>Agree on a destination.</strong> Save at least two cases and exchange both clinic tips for a chance to split the shipment. Votes stay private until both are in. If they differ, talk and vote again.</p>'+
 '<p><strong>Hold the mast.</strong> People you helped can return the favor. Finch chooses backup. Rowan acts first, then Finch if the gun is still firing. The delivery stands even if the mast falls.</p>'+
 '<p>This short runs in this tab. Refreshing starts over. For a saved game on two phones, use the full download.</p>'
 dialog.showModal()
}
document.addEventListener('click',event=>{
 const b=event.target.closest('[data-do]')
 if(!b||locked||!b.isConnected)return
 const id=b.dataset.do
 if(id==='help'||id==='reset')return info(id==='reset')
 if(id==='confirm'){dialog.close();home();return}
 if(dialog.open)return
 locked=true
 try{
  if(screen==='start'&&(id==='solo'||id==='duo'))start(id)
  else if(screen==='crew'&&/^job[01]$/.test(id)){send(player,'background',{choice:Number(id.at(-1))});begin()}
  else if(screen==='yard'&&/^(strike[012]|backing[0123])$/.test(id))actInYard(id)
  else if(screen==='yard'&&id==='dawn')ending()
  else if(screen==='cover'&&id==='reveal'){
   if(revealStep==='brief')brief()
   else if(revealStep==='vote')ballot()
   else if(revealStep==='review')review()
   else plan(player)
  }
  else if(screen==='brief'&&['signal','quiet'].includes(id)){
   if(id==='signal')send(player,'signal')
   handoff(helper,'plan')
  }
  else if(screen==='plan'&&id==='signal'){send(player,'signal');plan(player)}
  else if(screen==='plan'&&/^plan[012]$/.test(id))choose(Number(id.at(-1)))
  else if(screen==='ready'&&/^aid[01]$/.test(id)){send(lead,'aid',{choice:Number(id.at(-1))});ready()}
  else if(screen==='ready'&&id==='rethink'){send(lead,'withdraw');plan(lead)}
  else if(screen==='ready'&&(id==='roll'||id==='extra')){send(lead,'roll',{extra:Number(id==='extra')});results()}
  else if(screen==='result'&&id==='advance'){send(lead,'again');if(duo())send(helper,'again');begin()}
  else if(screen==='result'&&id==='decide'){player=one;if(duo())handoff(one,'vote');else ballot()}
  else if(screen==='vote'&&/^vote[012]$/.test(id))vote(Number(id.at(-1)))
  else if(screen==='vote'&&id==='discuss')discuss()
  else if(screen==='discuss'&&/^change[01]$/.test(id))handoff(seats[Number(id.at(-1))],'vote')
  else if(screen==='end'&&/^review[01]$/.test(id))handoff(seats[Number(id.at(-1))],'review')
  else if(screen==='review'&&id==='return')ending()
  else if(screen==='end'&&id==='again')start(mode)
  else if(screen==='end'&&id==='home')home()
 }finally{locked=false}
})
// Leave a privacy screen, not a private clue, when the browser goes into the background.
function hideCard(){
 if(duo()&&['plan','brief','vote','review'].includes(screen)){if(dialog.open)dialog.close();handoff(player,screen)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hideCard()})
window.addEventListener('pagehide',hideCard)
home()
