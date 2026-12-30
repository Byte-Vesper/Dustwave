// The whole short runs in this tab. Only explicit links can navigate away.
const get=id=>document.getElementById(id)
const game=get('game'),main=get('main'),dialog=get('dialog')
const [one,two]=seats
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
 get('reset').hidden=!p
 const steps=p?'<div class="steps"><span>Scene 0'+p.chapter+' / 02</span><div class="meter">'+['Plan','Roll','Result'].map((label,i)=>
  '<span '+(phase===i?'class="now" aria-current="step"':'')+'><i></i>'+label+'</span>').join('')+'</div></div>':''
 game.innerHTML=steps+html
 if(p)game.focus({preventScroll:true})
 window.scrollTo(0,0)
}
function home(){
 round=null;mode=null;screen='start'
 display('<div class="intro"><div><div class="meta">1–2 players<i></i>3 minutes<i></i>2d20</div>'+
  '<h2>Can you save the convoy?</h2><p class="copy">A truck carrying medicine is headed for a broken bridge. Use your radio to warn the crew and get the cargo to the clinic before the ice melts.</p></div>'+
  '<div class="stack">'+move('solo','Play solo','A radio operator will help you.','single',true)+move('duo','Pass &amp; play','Two players share this device.','crew')+'</div></div>')
}
function start(kind){
 mode=kind
 let index=0
 round=makeSession({seats,scenes,combine,score,die,check,randomId:()=>String(++index)})
 begin()
}
function begin(){
 lead=view(one).lead?one:two
 helper=lead===one?two:one
 stamp=view(lead).id
 if(duo())handoff(lead)
 else plan(lead)
}
function handoff(who){
 player=who;screen='cover'
 const isLead=who===lead
 display('<div class="center">'+glyph('crew')+'<p class="kicker">'+(isLead?(view(lead).chapter===1?'First up':'Roles swapped'):'Lead move hidden')+'</p>'+
  '<h2>Hand to '+name(who)+'</h2><p class="copy">'+(isLead?'You lead this scene.':'You assist this time.')+' Let the other player look away before you reveal your clue.</p>'+
  button('reveal','I’m '+name(who)+' · Show clue')+'</div>')
}
function plan(who){
 player=who;screen='plan'
 const p=view(who)
 display('<div class="split"><section><div class="who">'+(duo()?name(who)+' · ':'Solo · ')+(p.lead?'You lead':'You assist')+'</div>'+
  '<h2>'+p.title+'</h2><p class="copy">'+p.opening+'</p>'+
  '<div class="clue"><div class="kicker">'+glyph('eye')+(duo()?'Your private clue':'Your clue')+'</div><p>'+p.clue+'</p></div></section>'+
  '<section class="stack"><h3>'+(p.lead?'Choose your approach':'Choose how to help')+'</h3>'+
  p.moves.map((m,i)=>move('plan'+i,m.label,m.skill+' · Roll '+m.target+' or less<br>'+(p.lead?'Need '+count(m.difficulty):'One assist die'))).join('')+
  '<p class="note">'+(duo()?'Talk it over. Your move stays hidden until both of you are ready.':'Lower rolls are better. Your partner adds one die.')+'</p></section></div>')
}
function choose(i){
 send(player,'plan',{choice:i})
 if(duo()&&player===lead)return handoff(helper)
 ready()
}
function ready(){
 screen='ready'
 const p=view(lead),a=p.moves[p.mine]
 // One-device play shows both plans only after both people have selected.
 const help=duo()?view(helper).moves[view(helper).mine]:null
 display('<div class="split"><section><div class="who">'+(duo()?'Both players · Look together':'Your plan is ready')+'</div>'+
  '<h2>'+a.label+'</h2><p class="copy">'+(help?name(helper)+' will help. '+help.label+'.':'Your radio operator will roll one assist die.')+'</p>'+
  '<span class="stat">'+a.skill+' · Need '+count(a.difficulty)+'</span>'+
  '<p class="hint">Each lead die at '+a.target+' or below scores one success. A '+a.double+' or below scores two. Your assist counts if the lead scores at least once.</p></section>'+
  '<section class="stack">'+(p.ap?'<p class="eyebrow">'+actionPoints(p.ap)+' earned at the bridge</p><p>Spend one for an extra die or keep the free roll. Practice points expire after this scene.</p>':'<p class="eyebrow">'+(duo()?name(lead)+' rolls for both of you':'Roll for the team')+'</p>')+
  button('roll','Roll 2d20 + assist'+(p.ap?' · Free':''),true,'die')+
  (p.ap?button('extra','Roll 3d20 + assist · 1 AP',false,'die'):'')+'</section></div>',1)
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
 const summary=done?(r.ok?'Delivery made':'A long night ahead'):(r.ok?'Across the bridge':'On foot from here')
 display('<div class="split"><section><div class="who">'+(done?'Last Light complete':'The broken span')+'</div><h2>'+summary+'</h2><p class="copy">'+r.story+'</p>'+
 (earned?'<p class="stat">'+earned+'</p>':'')+'</section>'+
 '<section class="stack"><h3>'+(r.ok?'Passed':'Missed')+' · '+count(r.hits)+'</h3><div class="dice">'+dice+'</div>'+
 '<p>'+line+'</p><details><summary>How did the dice add up?</summary>'+
 '<p>Lead · '+r.action.skill+'. '+r.target+' or less scores one. '+r.action.double+' or less scores two.</p>'+
 '<p>Assist · '+r.aid.skill+'. '+h.target+' or less scores one. '+r.aid.double+' or less scores two. The lead must score first.</p>'+
 '<p>'+count(h.leadHits)+' from the lead + '+h.counted+' from the assist = '+r.hits+'. You needed '+r.action.difficulty+'.</p>'+
 (r.spent?'<p>You spent one action point on the third die.</p>':'')+
 (r.comp?'<p>A 20 brought a complication into the story, even if the team passed.</p>':'')+'</details>'+
 (done?'<a class="primaryLink" target="_blank" rel="noreferrer" href="'+get('full').href+'">Play the full game '+glyph('next')+'</a>'+
 '<p class="note">Dead Air adds separate phones and saved campaigns. Host it on a computer with Docker.</p><div class="replay">'+button('again','Play again',false,'restart')+button('home','Change mode',false,'')+'</div>':
 button('advance',duo()?'Swap roles · To the clinic':'Continue to the clinic'))+'</section></div>',2)
}
function info(reset){
 get('detail').innerHTML=reset?'<h2 id="helpTitle">Restart Last Light?</h2><p>This clears the current practice run on this device.</p>'+button('confirm','Start over',false,'restart'):
 '<h2 id="helpTitle">How to play</h2><p><strong>Two scenes, one team.</strong> Play solo with a simulated helper or pass the device to a friend. Read your own clue, then decide what to tell your partner.</p>'+
 '<p><strong>Roll low.</strong> The lead rolls two twenty-sided dice. Each result at or below the target is a success. Very low rolls count twice.</p>'+
 '<p><strong>Help your partner.</strong> The assist die counts only if the lead scores. A 20 adds trouble, even on a successful roll.</p>'+
 '<p><strong>Spend a point.</strong> Extra successes in the first scene give you action points. One buys a third lead die in the final scene.</p>'+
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
  else if(screen==='cover'&&id==='reveal')plan(player)
  else if(screen==='plan'&&/^plan[01]$/.test(id))choose(Number(id.at(-1)))
  else if(screen==='ready'&&(id==='roll'||id==='extra')){send(lead,'roll',{extra:Number(id==='extra')});results()}
  else if(screen==='result'&&id==='advance'){send(lead,'again');if(duo())send(helper,'again');begin()}
  else if(screen==='result'&&id==='again')start(mode)
  else if(screen==='result'&&id==='home')home()
 }finally{locked=false}
})
// Leave a privacy screen, not a private clue, when the browser goes into the background.
function hideCard(){
 if(duo()&&screen==='plan'){if(dialog.open)dialog.close();handoff(player)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hideCard()})
window.addEventListener('pagehide',hideCard)
home()
