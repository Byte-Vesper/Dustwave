const get=id=>document.getElementById(id)
const game=get('game'),main=get('main'),dialog=get('dialog')
const [one,two]=seats
const cards=radioCards()
const glyph=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const move=(action,title,more='',mark='',primary=false)=>
 '<button type="button" class="option'+(primary?' primary':'')+'" data-do="'+action+'">'+(mark?glyph(mark):'')+
 '<span><b>'+title+'</b>'+(more?'<small>'+more+'</small>':'')+'</span>'+glyph('next')+'</button>'
const button=(id,title,primary=true,mark='next')=>'<button type="button" class="'+(primary?'primary':'secondary')+'" data-do="'+id+'">'+title+(mark?glyph(mark):'')+'</button>'
const count=n=>n+(n===1?' success':' successes')
const actionPoints=n=>n+(n===1?' action point':' action points')
const cases=n=>n+' '+(n===1?'case':'cases')
const party=p=>'<div class="stock"><span>Cargo</span><b>'+cases(p.cargo)+'</b>'+(p.ap&&!p.bridge?'<span>· '+p.ap+' AP</span>':'')+'</div>'
const promise=p=>'<div class="promise"><div class="kicker">'+glyph('eye')+'Your promise</div>'+p.promise+'</div>'
function scoreCard(label,face,hits){
 return '<div class="die'+(hits?'':' quiet')+'"><small>'+label+'</small><b>'+face+'</b><em>'+(hits==null?'Unused':hits?'+'+hits:'Miss')+'</em></div>'
}
function resultCard(p,proceed){
 const r=p.result,h=r.assist,done=p.chapter===2
 const earned=!done&&r.gain?'You earned '+actionPoints(r.gain)+'. You can spend one in the next scene.':''
 const dice=r.dice.map((n,i)=>scoreCard(i===2?'Bonus':'Lead '+(i+1),n,r.points[i])).join('')+scoreCard('Assist',h.face,h.leadHits?h.counted:null)
 const line=!h.leadHits?'The lead scored zero, so the assist couldn’t count.':
  !h.counted?'The assist missed its target of '+h.target+'.':
  h.leadHits<r.action.difficulty&&r.ok?'Your partner’s assist turned a miss into a success.':'Your partner added '+count(h.counted)+'.'
 const summary=done?'The last shipment':r.outcome.truck?'Across the bridge':'On foot from here'
 return '<div class="split"><section><div class="who">'+(done?'Nightjar clinic':'The broken span')+party(r.outcome)+'</div><h2>'+summary+'</h2><p class="copy">'+r.story+'</p>'+
 cards.voice(p.voice)+cards.bonds(p)+'<p class="eyebrow">'+r.outcome.trace+'</p>'+(earned?'<p class="stat">'+earned+'</p>':'')+'</section>'+
 '<section class="stack"><h3>'+(r.ok?'Passed':'Missed')+' · '+count(r.hits)+'</h3><div class="dice">'+dice+'</div>'+
 '<p>'+line+'</p><details><summary>How did the dice add up?</summary>'+
 '<p>Lead · '+r.action.skill+'. '+r.target+' or less scores one. '+r.action.double+' or less scores two.</p>'+
 '<p>Assist · '+r.aid.skill+'. '+h.target+' or less scores one. '+r.aid.double+' or less scores two. The lead must score first.</p>'+
 '<p>'+count(h.leadHits)+' from the lead + '+h.counted+' from the assist = '+r.hits+'. You needed '+r.action.difficulty+'.</p>'+
 (r.spent?'<p>You spent one action point on the third die.</p>':'')+
 (r.comp?'<p>A 20 brought a complication into the story, even if the team passed.</p>':'')+'</details>'+
  proceed+'</section></div>'
}
