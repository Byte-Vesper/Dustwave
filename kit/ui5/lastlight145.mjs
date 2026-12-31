// No free text, names from the table or user HTML enter these cards.
// Each screen is drawn from the shared story and the viewer's seat.
export function radioCards(){
 function portrait(key){
  const look={
   rowan:['#dca472','#72b6a6','#e4bb76','M21 45Q16 31 27 19L42 13 55 16 65 29 59 39 50 30 30 36 27 51Z'],
   finch:['#995a40','#da9d54','#7fc4bc','M21 44Q12 39 19 27Q15 16 26 15Q35 4 43 11Q57 5 61 17Q75 23 62 39L54 30 46 33 37 28 27 44Z'],
   nix:['#be754f','#dc7353','#e2bb79','M18 43Q15 13 40 11Q65 10 66 39L51 28 28 36 27 49Z'],
   mae:['#754638','#76b297','#fff0d0','M21 48Q7 32 24 17T57 17Q71 18 63 46L55 38 53 27Q36 39 26 34L27 52Z'],
   ruth:['#c28b62','#ceb783','#80bfb0','M18 52Q10 12 41 12T63 45L56 34 43 26 26 33 22 48Z'],
   crew:['#eca25d','#9ad4a2','#eca25d','']
  }[key]
  if(!look)return ''
  const [skin,tone,paper,hair]=look
  const start='<svg class="llface" viewBox="0 0 84 92" aria-hidden="true" stroke="none" fill="none"><rect width="84" height="92" fill="#142426"/>'+
   '<circle cx="42" cy="44" r="35" fill="'+paper+'"/><path d="M0 33H84M0 38H84M0 43H84M0 48H84M0 53H84M0 58H84" stroke="#132729" opacity=".22"/>'
  if(key==='crew')return start+'<path d="M10 77 42 20l32 57H10Z" fill="#102322"/><path d="M42 37v21m0 5v5" stroke="'+tone+'" stroke-width="6"/></svg>'
  const details={
   rowan:'<path d="M16 33Q17 10 41 10L57 16 65 28 55 26 40 28Z" fill="#28635a"/><path d="m21 28 41-7 14 4-41 7Z" fill="#162f34"/><path d="m26 54 12 6 14-3 5-6-7 14-9 3-11-5Z" fill="#5c392c"/>',
   finch:'<g stroke="#152527" stroke-width="4"><path d="M15 41Q14 11 40 10T66 42"/><rect x="12" y="36" width="11" height="19" rx="4" fill="#e2a447"/><path d="M17 54q1 13 25 7" fill="none"/></g><rect x="38" y="58" width="8" height="5" rx="2" fill="#1a2927"/>',
   nix:'<path d="M15 38 63 27 67 40 18 47Z" fill="#2b3533"/><path d="m28 36 15-3 3 11-15 2zm21-4 11-1 1 11-10 1Z" fill="#ffc76d" stroke="#191e25" stroke-width="3"/><path d="M16 60 51 69 64 57 60 78 35 83Z" fill="#b2422c"/>',
   mae:'<path d="M18 27 14 14 32 8 61 14 59 27Q37 20 18 27Z" fill="#88b69e"/><path d="M31 16h12m-6-6v12" stroke="#1e4337" stroke-width="4"/><path d="m12 76 13-10 16 25-19-6zm59 0L58 66 45 91l17-6Z" fill="#f2e7c2"/>',
   ruth:'<path d="M13 46Q5 18 31 10T65 36L56 34 45 24 33 31 24 33Z" fill="#ece0c6"/><g fill="none" stroke="#233332" stroke-width="2"><circle cx="37" cy="42" r="7"/><circle cx="56" cy="41" r="6"/><path d="M44 40h6M21 39l9 3"/></g><path d="M31 52l5 3m17-4-1 4" stroke="#573a2d"/>'
  }[key]
  return start+'<path d="M0 92 10 72 33 63H52L75 74 84 92" fill="'+tone+'"/>'+
   '<path d="M26 64 42 86 57 65 51 61H32Z" fill="#152828"/><path d="M32 47 30 64 43 76 53 64 50 47Z" fill="'+skin+'"/>'+
   '<path d="M29 52 49 61 34 68Z" fill="#182023" opacity=".5"/><path d="M23 29Q25 17 42 18T60 34L59 48 54 60 45 66 33 62 25 52Q18 53 18 44L23 43Z" fill="'+skin+'"/>'+
   '<path d="M23 31 44 23 38 37 35 51 42 64 31 59 23 49Z" fill="#301b23" opacity=".22"/>'+
   '<path d="'+hair+'" fill="#1a2629"/><path d="m31 38 8-2m12 0 7 1m-24 5h5m13-1h4m-11 1 2 7-4 1m-5 5q7 3 13-1" fill="none" stroke="#1a2426" stroke-width="2" stroke-linecap="round"/>'+
   details+'<path d="M0 87h84M0 90h84" stroke="#142426" opacity=".5"/></svg>'
 }
 const actor=(p,seat)=>p.crew.people.find(c=>c.seat===seat)
 const head=(c,small=c.job)=>'<div class="llhead">'+portrait(c.key)+'<div><div class="lltag">'+small+'</div><strong>'+c.name+'</strong></div></div>'
 function voice(c,quote=true){
  return '<div class="llvoice">'+portrait(c.key)+'<div><div class="lltag">'+c.name+' · '+c.job+'</div><p>'+(quote?'“'+c.line+'”':c.line)+'</p></div></div>'
 }
 function intro(p,seat,button,shared){
  const me=actor(p,seat),pal=p.crew.people.find(c=>c.seat!==seat)
  const seatName=p.demo?'Solo':p.crew.people[0]===me?'Player 1':'Player 2'
  const help=p.demo?'You direct both characters in the finale. Your partner takes the other background.':'Pick your own background. Both of you can take the same one.'
  return '<div class="llgrid llmeet"><div class="llstack"><div class="llcrew">'+head(me,seatName+' · '+me.job)+
   '<p>'+me.intro+'</p><details class="llnotes"><summary>On the radio</summary><q>'+me.line+'</q><p><b>'+pal.name+'</b> · '+pal.intro+'</p><q>'+pal.line+'</q></details></div>'+
   '<div class="llpartner">'+portrait(pal.key)+'<span>Partner · '+pal.name+'<br><small>'+(pal.background||pal.job)+'</small></span></div></div>'+
   '<div class="llstack">'+(me.background?'<h3>'+me.background+'</h3><p role="status">Waiting for '+pal.name+' to choose a background on the other device.</p>'+button('reselect','Change background'):
    '<h3>Choose your background</h3>'+p.crew.jobs.map((m,i)=>button('job'+i,m.label,m.detail)).join('')+
    '<p class="llhint">'+help+'</p>')+
    '<p class="llhint">Higher targets make rolls easier. These characters are just for Last Light.'+(shared?' Both players can look.':'')+'</p></div></div>'
 }
 function roster(p,seat){
  const c=actor(p,seat)
  return '<div class="llpilot">'+portrait(c.key)+'<span>'+c.name+' · '+c.background+'</span></div>'
 }
 function bonds(p){
  return p.contacts.length?'<details class="llnotes"><summary>People who remember you · '+p.contacts.length+'</summary>'+
   p.contacts.map(c=>'<div class="llcontact">'+portrait(c.key)+'<div><strong>'+c.name+' · '+c.bond+'</strong><p>'+c.why+'</p></div></div>').join('')+'</details>':''
 }
 function meters(f){
  const stat=(text,n,max,suffix)=>'<div><span>'+text+'</span><strong>'+n+'<small> / '+max+'</small></strong><div class="llmeter">'+Array.from({length:max},(_,i)=>i<n?'<b></b>':'<i></i>').join('')+'</div><small>'+suffix+'</small></div>'
  return '<div class="llstats">'+stat('Yard gun',f.gun,4,'HP · '+f.armor+' DR')+stat('Mast',f.mast,f.maxMast,'HP left')+stat('Ammo',f.ammo,f.call?.key==='ruth'?4:2,'Rounds')+'</div>'
 }
 function receipt(p,row){
  const {roll,counter,move}=row
  function pool(r,foe=false){
   const marked=r.dice.map(v=>'<b class="'+(v>r.target?'llmiss':'')+'">'+v+'</b>').join('')
   const d=r.damage
   return '<div class="llpool">'+marked+'<span>'+(r.ok?'Hit':'Miss')+' · '+r.hits+'/'+r.diff+' successes</span></div>'+
    (d?'<p>'+d.dice.length+' damage dice ['+d.dice.join(', ')+'] · '+d.raw+' damage'+(foe?'':' − '+p.fight.armor+' armor')+' = '+d.total+'</p>':'')+
    (r.comp?'<p class="llwarn">'+(foe?'The gun overheats on a 20 and loses 1 HP.':counter?'Your 20 adds one damage die to return fire.':'You rolled a 20, but the gun can’t return fire.')+'</p>':'')
  }
  return '<div class="llreceipt"><div class="lltag">'+actor(p,row.actor).name+' · '+move.label+'</div>'+pool(roll)+
    '<p>'+(roll.ok&&!move.cd?'Power cut. ':'')+'Gun '+row.prior+' → '+row.gun+' HP · '+row.ammo+' rounds left</p>'+
    (counter?'<div class="lltag">Return fire · Target 13</div>'+pool(counter,true)+'<p>Mast '+row.shield+' → '+row.mast+' HP</p>':'<p>Gun offline. No return fire.</p>')+'</div>'
 }
 function lesson(){
  return '<details class="llnotes"><summary>How combat works</summary>'+
   '<p>Each crew member gets one turn. Rowan goes first. The gun shoots back after each move if it still has HP. Survive both turns or disable it to keep the mast on the air.</p>'+
   '<p>Roll two d20s. Each die at or under your target scores one success. A 1 or 2 counts twice. Difficulty is the number of successes you need.</p>'+
   '<p>Spend ammo even on a miss. Each damage die scores 1 on a 1, 5 or 6, 2 on a 2 and nothing on 3 or 4. Damage resistance (DR) absorbs that much damage per hit. This lesson uses no weapon effects.</p>'+
   '<p>The gun hits on a 13 or less. Your 20 adds one die to its four damage dice. Its own 20 makes it overheat and lose 1 HP. The medicine stays safe either way.</p></details>'
 }
 function yard(p,seat,button,shared){
  const f=p.fight,c=actor(p,f.actor),can=shared||p.demo||seat===f.actor
  const prior=f.log.at(-1)
  const name=c&&(p.demo||!shared?c.name:(c===p.crew.people[0]?'Player 1 · Rowan':'Player 2 · Finch'))
  let left='',right=''
  if(!f.call){
   left='<div class="lltag">Delivery agreed · '+f.destination+'</div><h2>Hold the frequency</h2>'+
    '<p>'+f.beat+'</p><p>Keep the mast standing for two turns or shut down the gun.</p>'+
    meters(f)+'<p class="llhint">'+(f.armor===2?'The patrol reinforced the gun. Its armor absorbs 2 damage per hit.':'The road stayed quiet. The gun’s armor absorbs 1 damage per hit.')+'</p>'
   right='<div class="lltag">'+name+' · Radio</div><h3>'+(can?'Who will you call?':'Waiting for Finch to call for help')+'</h3>'+
    p.contacts.map((n,i)=>n.ok&&can?button('backing'+i,'Call '+n.name,n.why+' '+n.gift+'.'):
     '<div class="llcontact">'+portrait(n.key)+'<div><strong>'+n.name+' · '+n.bond+'</strong><p>'+n.why+(n.ok?' '+n.gift+'.':'')+'</p></div></div>').join('')+
    (can?button('backing3','Stack the crates yourselves','Reinforce the mast for +1 HP. No call needed.'):'')
  }else{
   const last=f.finished
   const label=last?(!f.mast?'Mast down':!f.gun?'Gun offline':'Mast defended'):'Turn '+(f.log.length+1)+' of 2'
   left='<div class="lltag">'+(last?'Combat report':'Defend the radio mast')+'</div><h2>'+label+'</h2>'+meters(f)+
    (prior?'<p>'+f.beat+'</p>'+receipt(p,prior):voice(f.call,f.call.key!=='crew'))+
    (f.log.length>1?'<details class="llnotes"><summary>First turn</summary>'+receipt(p,f.log[0])+'</details>':'')
   if(last)right='<h3>'+f.ending.title+'</h3><p>'+f.ending.line+'</p>'+button('dawn','See your ending','Find out who kept their promises.')+lesson()
   else{
    right='<div class="lltag">'+name+' · '+c.background+'</div><h3>'+(can?'Take your turn':'Waiting for '+c.name)+'</h3>'+
     '<p class="llhint">Roll 2d20. Each die at or below the target scores once. A 1 or 2 scores twice. The gun fires back if it survives.</p>'+
     f.choices.map((m,i)=>{
      const cost=m.ammo?m.ammo+' round'+(m.ammo===1?'':'s')+' · '+m.cd+' damage dice':'No ammo · Ignore armor and end the fight on a hit'
      const tip=m.skill+' · '+m.target+' or less · Need '+m.difficulty+(m.difficulty===1?' success':' successes')+' · '+cost
      if(!m.available)return '<div class="llhint">'+m.label+' · Need '+m.ammo+' rounds</div>'
      return can?button('strike'+i,m.label,tip):'<p class="llhint"><b>'+m.label+'</b> · '+tip+'</p>'
     }).join('')+lesson()
   }
  }
  return '<div class="llgrid"><div class="llstack">'+left+'</div><div class="llstack">'+right+'</div></div>'
 }
 function dawn(p){
  const ep=p.fight.ending
  return '<div class="llstack"><div class="lltag">After the last transmission</div><p>'+ep.line+'</p>'+
   ep.notes.map(n=>voice(n,false)).join('')+'<div class="lltag">What the crew left behind</div>'+ep.crew.map((t,i)=>'<p><b>'+p.crew.people[i].name+'</b><br>'+t+'</p>').join('')+'</div>'
 }
 return {intro,roster,voice,bonds,yard,dawn}
}
