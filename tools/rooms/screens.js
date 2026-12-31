const at=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})
const note=s=>'<p class="hint">'+s+'</p>'
const split=(a,b)=>'<div class="split"><section>'+a+'</section><section class="stack">'+b+'</section></div>'
const callout=s=>'<div class="received">'+glyph('signal')+'<span>'+s+'</span></div>'
const prompt=(id,text,primary=true)=>button(id,text,primary,'')
function entry(join){
 const description=join?'Take the radio as Finch Hale. Help Rowan get three cases of medicine across a broken bridge before dawn.':
  'Take the wheel as Rowan Pike. Invite one friend to play Finch Hale on another phone. The bridge is out and the medicine has to get through.'
 return split('<div class="meta">2 players<i></i>8 minutes<i></i>Online</div><h2>'+(join?'Your convoy is waiting':'One convoy, two radios')+'</h2><p class="copy">'+description+'</p>',
  prompt(join?'join':'create',join?'Join as Finch':'Create private room')+
  note(join?'Join only if you know the sender. This link works once. Keep this tab open to hold your seat.':
   'No accounts or downloads. You’ll get a single-use invitation. Keep this tab open to hold your seat.')+
  '<details><summary>What’s saved?</summary><p>The room service keeps your shared adventure and both players’ choices for up to two hours of play. Your partner only sees what the game reveals. Each device keeps its seat key in this tab. You can reload here, but a new browser can’t recover your seat.</p></details>')
}
function lobby(s,link){
 const expired=s.until<=Date.now()
 return split('<div class="meta">Rowan Pike<i></i>Host</div><h2>'+(expired?'Link expired':'Invite your co-pilot')+'</h2>'+
  '<p class="copy">Send the link privately. The first person to tap Join takes Finch’s seat. The story starts here when they arrive.</p>'+
  callout('Waiting for Finch · Room closes at '+at(s.expires)),
  (!expired&&link?
   (navigator.share?prompt('share','Share invitation'):'')+prompt('copy','Copy invite link',!navigator.share)+
   '<label class="manual">Private link · valid until '+at(s.until)+'<input id="link" readonly spellcheck="false"></label>':'')+
   prompt('replace',expired||!link?'Make a new link':'Replace link',expired||!link)+(!expired&&link?note('Replacing cancels the previous invitation.'):''))
}
function plans(p,seat,pal){
 const me=cards.roster(p,seat),status='<div class="who">'+(p.lead?'You lead':'You assist')+party(p)+'</div>'
 if(p.both){
  const {action,aid}=p.joint
  return split(status+'<h2>'+action.label+'</h2><p class="copy">'+action.effect+'</p>'+callout('<b>'+aid.label+'</b><br>'+aid.effect),
   '<h3>Both moves locked</h3>'+note('Need '+count(action.difficulty)+'. Each lead die at '+action.target+' or below scores one. A '+action.double+' or below scores two. The assist counts if the lead scores.')+
   (p.lead?button('roll','Roll 2d20 + assist',true,'die')+(p.ap?button('extra','Roll 3d20 + assist · 1 AP',false,'die'):''):callout('Waiting for '+pal+' to roll for both of you.')))
 }
 const choice=(m,i)=>move('plan'+i,m.label,m.effect+' '+m.skill+' · '+m.target+' or less'+(m.bonus?' (+2)':'')+' · '+(p.lead?'Need '+count(m.difficulty):'Assist'))
 const tips=(p.signal?callout('<b>From '+pal+'</b><br>'+p.signal):'')+(p.sent?'':move('signal','Send radio tip',p.tip,'signal'))+
  note(p.linked?'Both tips shared · '+(p.chapter===1?'Ferry located':'Courier located'):(p.sent?'Tip sent. ':'')+p.link)
 const options=p.mine===null?tips+'<h3>'+(p.lead?'Choose your approach':'How will you help?')+'</h3>'+
  (p.partner?note(pal+' has locked a move.'):'')+p.moves.map(choice).join(''):
  '<h3>'+p.moves[p.mine].label+'</h3>'+callout('Waiting for '+pal+'. Your move is hidden until both plans are ready.')+prompt('withdraw','Change my plan',false)
 return split(status+'<h2>'+p.title+'</h2>'+me+'<p class="copy">'+p.opening+'</p>'+cards.voice(p.voice)+
  '<div class="clue"><div class="kicker">'+glyph('eye')+'Private field note</div><p>'+p.clue+'</p></div>'+promise(p),options)
}
function decision(p,pal){
 const v=p.decision,pick=v.pick
 let html=v.partnerVoted?note(pal+' has voted.'):''
 if(v.conflict)html=callout('You chose “'+v.choices[pick].label+'”. '+pal+' chose “'+v.choices[v.other].label+'”. Discuss it together. Either player can change their vote.')
 if(pick!==null&&!v.conflict)html='<h3>'+v.choices[pick].label+'</h3>'+callout('Your vote is private until '+pal+' votes.')+prompt('undoVote','Withdraw vote',false)
 else html+=v.choices.map((m,i)=>i===pick?'':move('vote'+i,(i===v.other?'Agree · ':'')+m.label,m.cost)).join('')+(v.blocked?note(v.blocked):'')
 return split('<div class="who">Private vote'+party(p.result.outcome)+'</div><h2>Who gets the medicine?</h2><p class="copy">The ward needs every dose. So do the families at Dry Creek. Agree on a destination before dawn.</p>'+promise(p),html)
}
function scene(s){
 const {play:p,seat}=s,pal=seat===one?'Finch':'Rowan'
 if(!p.crew.ready)return ['Meet the crew',cards.intro(p,seat,move,false)]
 if(p.fight){
  if(!p.fight.finished||dawn!==p.id)return ['03 · Nightjar yard',cards.yard(p,seat,move,false)]
  const v=p.decision,f=v.final
  return ['Dawn',split('<h2>'+f.title+'</h2><p class="copy">'+f.text+'</p>'+note('Dry Creek · '+cases(f.creek)+' / Nightjar · '+cases(f.ward))+
   promise(p)+note(v.kept?'Promise kept':'Promise broken')+cards.bonds(p),
   cards.dawn(p)+(p.replay?callout('Waiting for '+pal+' to play again.'):(p.partnerReplay?callout(pal+' wants to play again.'):'')+prompt('again','Play again together')))]
 }
 const chapter='0'+p.chapter+' / 03'
 if(!p.result)return [chapter+' · '+(p.both?'Roll':'Plan'),plans(p,seat,pal)]
 if(p.chapter===2&&(voting===p.id||p.decision.pick!==null))return ['02 · Delivery',decision(p,pal)]
 const next=p.chapter===2?prompt('decide','Decide who gets the medicine'):
  p.replay?callout('Waiting for '+pal+' to continue.'):prompt('again','Swap roles · To the clinic')
 return [chapter+' · Result',resultCard(p,next)]
}
