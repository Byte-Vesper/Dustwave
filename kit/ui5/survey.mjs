const icons={exit:'⇥',device:'▣',cache:'▤',danger:'⚠',zone:'◇',site:'＋'}
const blocked=/^(locked|blocked|sealed|closed|jammed)$/
export function firingLine(e,esc){
 if(!e?.field)return ''
 return '<div class="rangePlot"><small>FROM OPPOSITION · '+esc([e,...(e.others||[])].filter(x=>x.hp).map(x=>x.name).join(' / '))+'</small><div>'+
  ['Close','Medium','Long','Extreme'].map((label,i)=>'<div><b>'+label+'</b>'+Object.entries(e.field.positions).filter(([,p])=>p.range===i).map(([k,p])=>'<span>'+esc(k)+'<small>'+(p.screened?'Blocked':p.hidden?'Hidden':p.cover?'Cover':'Clear')+'</small></span>').join('')+'</div>').join('')+'</div></div>'
}
export function surveyHTML(g,esc){
 const s=g.survey
 if(!s)return ''
 const marker=(n,i)=>'<button type="button" data-cmd="survey" data-key="'+i+'" class="mark'+(blocked.test(n.status)||n.type==='danger'?' warn':'')+'"><span>'+icons[n.type]+' '+esc(n.name)+'</span><small>'+esc([n.status,...n.occupants].join(' · '))+'</small>'+(n.near.length?'<small>↳ '+esc(n.near.join(' / '))+'</small>':'')+(n.type==='exit'&&!n.near.length?'<small>░ Destination unknown</small>':'')+'</button>'
 const rooms=s.nodes.filter(n=>n.type==='zone'),used=new Set()
 const clusters=rooms.map(room=>{
  const nearby=s.nodes.filter(n=>n.type!=='zone'&&!used.has(n)&&n.near.includes(room.name))
  nearby.forEach(x=>used.add(x))
  return '<div class="room">'+marker(room,s.nodes.indexOf(room))+(nearby.length?'<div class="branch">'+nearby.map(n=>marker(n,s.nodes.indexOf(n))).join('')+'</div>':'')+'</div>'
 }).join('')
 const more=s.nodes.filter(n=>n.type!=='zone'&&!used.has(n))
 return '<section class="unit recon"><h3>Local survey</h3>'+firingLine(g.enemy,esc)+
 '<div class="locators">'+Object.entries(s.positions).map(([k,v])=>'<div><b>'+esc(k)+'</b> '+esc(v)+'</div>').join('')+'</div>'+
 (s.nodes.length?'<p class="hint">Tap a landmark to inspect it or draft an action. Lines show observed connections.</p><div class="blueprint">'+clusters+(more.length?'<small>OTHER CONTACTS</small><div class="unplaced">'+more.map(n=>marker(n,s.nodes.indexOf(n))).join('')+'</div>':'')+'</div>':'<p class="hint">No local features confirmed yet. Explore in Game to chart this area.</p>')+
 (s.battles.length?'<details><summary>Encounter history · '+s.battles.length+'</summary>'+s.battles.map(b=>'<p>R'+b.round+' · '+esc(b.name)+' · '+esc(b.status)+'</p>').join('')+'</details>':'')+'</section>'
}
export function inspectSite(api,i,go){
 const {g,state}=api.current(),n=g.survey.nodes[i],esc=api.esc
 if(!n)return
 const what='the '+n.name+(n.room?' in the '+n.room:'')
 const choices=[['Inspect','I inspect '+what+' from here for details and hazards.']]
 if(!['destroyed','emptied','cleared'].includes(n.status)){
  if(n.type==='zone'||n.type==='exit'&&!blocked.test(n.status))choices.push(['Approach','I move carefully toward '+what+', checking the way is clear.'])
  if(n.type==='cache'&&!blocked.test(n.status))choices.push(['Search','I search '+what+' for useful supplies.'])
  if(n.status==='locked'&&n.type!=='device')choices.push(['Lockpick','I try to pick the lock on '+what+'.'])
  if(n.type==='device')choices.push(['Use device','I examine the controls and try to access '+what+'.'])
  if(n.type==='danger'&&n.status!=='disarmed')choices.push(['Disarm','I look for a way to safely disable '+what+'.'])
  if(/sealed|blocked|jammed/.test(n.status))choices.push(['Repair','I try to repair the mechanism on '+what+'.'])
 }
 const can=!g.enemy&&!g.pending&&!g.turn.retry&&!g.turn.mine&&!state.busy
 api.modal(n.name,'<p>R'+n.round+' · '+esc(n.status)+'</p><p>'+esc(n.quote)+'</p>'+(n.near.length?'<p>Linked · '+esc(n.near.join(' / '))+'</p>':'')+
 (can?'<label>Plan an action<select name="pick">'+choices.map(([label],j)=>'<option value="'+j+'">'+label+'</option>').join('')+'</select></label><small>You can edit this before you ready up.</small>':'<small>Finish your current turn to draft an action.</small>'),can?'Draft in Game':'',({pick})=>{
  if(api.current().g.turn.id!==g.turn.id)throw Error('The turn changed. Open the map again.')
  document.getElementById('dialog').close()
  api.compose(choices[Number(pick)][1],go)
  return false
 })
}
