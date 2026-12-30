import {boardHTML,salvageHTML,battleAction} from './battle-map.mjs'
import {firingLine} from './survey.mjs'
import {isWinter,winterState,covered} from './frost.mjs'
import {isRobot,selfPowered,perkRank} from './creation.mjs'
import {attackProfile,foes,info,parts,vitals} from './items.mjs'

const rangeName=['Close','Medium','Long','Extreme']
const place=p=>rangeName[p.range]+(p.cover?' · Cover':'')+(p.hidden?' · Hidden':'')
export function ammoLabel(p){
 const w=attackProfile(p)
 return w.melee?'Melee':w.thrown?p.ammo+' in pack':p.ammo+' × '+(w.ammo||'ammo')
}
export function coachHTML(g,esc){
 const cue=g.turn.lesson?.coach
 return cue?'<aside class="coach132"><strong>'+esc(cue.title)+'</strong>'+esc(cue.text)+'</aside>':''
}
export function battlePanel({$,esc,btn,field,select,modal,guarded,roll,current}){
 const number=(key,label,value,max,min=0)=>field(key,label,value,'number',max,min)
 function card(p,id,active){
  const player=!!id,max=player?vitals(p).maxHP:p.maxHP
  const name=player&&p.name!==id?id+' · '+p.name:p.name
  const detail=player?(p.frame?.wearing?'Frame · '+p.frame.charge+' charges · '+Object.values(p.frame.pieces).filter(x=>x.broken).length+' broken<br>':'')+esc(p.weapon)+' · '+esc(ammoLabel(p))+(p.rads?' · '+p.rads+' RAD':'')+(p.injuries?'<br>Injury · '+esc(p.injuries):''):
   'DEF '+p.defense+' · DR '+p.dr+(p.sourcePage?' physical / '+p.energy+' energy · TN '+p.target:'')+' · '+p.damage+' '+p.kind+' dice'
  const pos=id&&current().g.enemy?.field?.positions[id]
  const tactics=player?(pos?place(pos):'')+(p.bleeding?' · Bleeding':'')+(p.dying?(p.dying.stable?' · Stable':p.dying.critical?' · Critical':' · Dying'):''):[p.role,p.weapon||p.kit,p.stun?'Stun':'',p.rad>=100?'RAD immune':'',p.sourcePage&&p.profileId==='mariner'?'Close bite · +1 fatigue on hit':'',p.sourcePage&&p.profileId==='dragon'?'Ranged saw · 6 physical CD, Vicious, Piercing 1':'',p.phase?'Phase II':'',p.suppressed?'Suppressed':'',p.stunned?'Stunned':'',p.ongoing?'Persistent × '+p.ongoing.turns:'',p.wounds?.length?'Injured · '+p.wounds.join(', '):'',p.kit!=='Melee'?p.rounds+' shots':'',p.morale,p.cover?'In cover':''].filter(Boolean).join(' · ')
  return '<div class="fighter'+(active?' acting':'')+(!player?' hostile':'')+(!p.hp?' down':'')+'"><div><strong>'+esc(name)+'</strong><span>'+(p.hp?p.hp+'/'+max+' HP':'DOWN')+'</span></div><progress aria-label="'+esc(name)+' HP" value="'+p.hp+'" max="'+Math.max(1,max)+'"></progress><small>'+detail+(tactics?'<br>'+esc(tactics):'')+'</small></div>'
 }
 function compact(){
  const {g,state}=current(),p=g.players[state.who]
  return '<span class="loadout">'+esc(p.weapon)+' · '+esc(ammoLabel(p))+'</span><br>'+foes(g.enemy).map(t=>esc(t.name)+' '+t.hp+'/'+t.maxHP+' HP').join(' / ')
 }
 function display(){
  const {g,state}=current(),{who,busy}=state,e=g.enemy,p=g.players[who],other=who==='Seat1'?'Seat2':'Seat1',partner=g.players[other]
  const locked=busy||g.turn.retry||g.pending||g.turn.submitted.length
  const mine=e?.turn===who,dry=!attackProfile(p).melee&&!p.ammo
  const controls=[]
  const pos=e?.field.positions[who],minor=pos?.minors??Number(!!pos?.minor),canMinor=!e||minor<2&&(!minor||g.ap>0)
  const injured=t=>t.injuries||t.dying||t.hp<vitals(t).maxHP||t.bleeding||t.illness||t.dependence?.length
  if(e&&!locked&&!mine&&p.hp&&p.luck&&e.index>=0&&!e.interrupt&&!e.second&&!e.field.positions[e.turn].minor&&e.order.indexOf(who)>e.index)controls.push(btn('battleInterrupt','Act now · 1 Luck'))
  let line=e?(e.index===-1&&e.opener?'Opening turn':'Round '+e.round)+' · '+(mine?'Your turn':e.turn+' to act')+(e.second?' · Second attack':''):'Party status'
  if(e&&mine)line+=' · '+(!minor?'1 free minor':canMinor?'Extra minor costs 1 AP':'No minors left')
  if(locked)line=busy?'GM responding…':g.pending?'Resolve the skill check first':g.turn.retry?'Retry the saved turn first':'Finish or withdraw ready actions first'
  if(!locked&&(!e||mine)){
   if(e&&!dry&&!pos.screened&&!p.damaged?.includes(p.weapon))controls.push(btn('battleAttack','Attack','primary'))
   if(e&&canMinor&&!e.second&&!pos.moved)controls.push(btn('battleMove','Maneuver'))
   if(e&&!e.second&&!dry&&!pos.screened&&!attackProfile(p).melee&&!attackProfile(p).thrown)controls.push(btn('battleWatch','Overwatch'))
   if(e?.field.hazardLive&&!e.second)controls.push(btn('battleIsolate','Isolate hazard'))
   if(p.hp&&!e?.second&&(g.paths?.active?[p]:[p,partner]).some(injured))controls.push(btn('battleTreat','First aid'))
   if(!e&&p.hp)controls.push(btn('battleStart','Start combat','primary'))
   if(!e&&!g.paths?.active)controls.push(btn('battleRecord','Record shots / HP'))
   const quick=e&&!pos.quick&&perkRank(p,'Quick Draw')
   if(canMinor||quick)controls.push(btn('battleGear',quick?'Quick Draw · free':'Switch weapon'))
   if(canMinor&&(p.hp<vitals(p).maxHP||p.rads))controls.push(btn('battleAid','Use aid'))
   if(!g.paths?.active&&canMinor&&partner.hp<vitals(partner).maxHP&&p.hp)controls.push(btn('battleRescue','Help '+other))
   if(e)controls.push(btn('battlePass','Pass turn'))
   if(e?.manual)controls.push(btn('battleLeave','Break off'))
  }
  const active=e?foes(e):[]
  const danger=pos?.screened?'Sight blocked. Move to find a firing angle.':dry?'Out of ammo. Switch weapons or fight unarmed.':p.damaged?.includes(p.weapon)?'Weapon damaged. Switch weapons.':''
  const readout='<div class="battleStatus"><strong>'+esc(line)+'</strong><span>'+g.ap+' AP · '+p.luck+' Luck</span></div>'
  const summary=e?'<div class="loadout902"><div><b>'+esc(p.weapon)+'</b><span>'+p.hp+'/'+vitals(p).maxHP+' HP</span></div><small>'+esc(ammoLabel(p))+' · '+esc(place(pos))+'</small></div>':''
  const buttons=controls.length?'<div class="battleButtons commands902">'+controls.join('')+'</div>':''
  const party=card(p,who,mine)+(g.paths?.active?'':card(partner,other,e?.turn===other))
  if(!e)return readout+salvageHTML(g,esc)+party+(danger?'<small class="gold">'+esc(danger)+'</small>':'')+buttons+
   '<small>Start a fight before attacking. Record shots or HP only if automatic tracking missed a cost.</small>'
  const hazards=[e.field.noise?'Noise '+e.field.noise:'',e.field.hazardLive&&e.field.hazard?e.field.hazard+' at Close · Take cover or move':'',e.field.reinforced?'Backup arrived':'',danger].filter(Boolean)
  const critical=Object.entries(g.players).filter(([,t])=>t.dying||t.bleeding||!t.hp).map(([id,t])=>id+' · '+(t.dying?.stable?'Stable':t.dying?'Dying':!t.hp?'Down':'Bleeding'))
  const roster='<details class="more902" data-fold="roster"><summary>Combatants & initiative</summary><div class="roster902">'+
    '<small>'+e.order.map(v=>Number.isInteger(v)?esc(active[v].name):esc(v)).join(' › ')+'</small>'+party+active.map(t=>card(t)).join('')+'</div></details>'
  return readout+summary+([...critical,...hazards].length?'<div class="tacticalLine">'+esc([...critical,...hazards].join(' · '))+'</div>':'')+
   (locked?'':coachHTML(g,esc))+buttons+boardHTML(g,who,esc)+roster
 }
 function open(){modal('Combat','<section id="battlePanel">'+display()+'</section>')}
 function refresh(update){
  const {g,state}=current(),p=g.players[state.who],w=attackProfile(p)
  for(const link of document.querySelectorAll('.battleLink')){
   link.classList.toggle('engaged',!!g.enemy)
   link.querySelector('span').textContent=g.enemy&&!w.melee?'Ammo '+p.ammo:'Combat'
   link.title=p.weapon+' · '+ammoLabel(p)
  }
  if($('battlePanel')&&$('dialog').open){
   const panel=$('battlePanel'),html=display()
   if(panel.rendered!==html){
    const expanded=panel.querySelector('.fireboard details[open]')
    const roster=panel.querySelector('[data-fold="roster"][open]')
    panel.innerHTML=html;panel.rendered=html
    const details=panel.querySelector('.fireboard details')
    if(expanded&&details)details.open=true
    const next=panel.querySelector('[data-fold="roster"]')
    if(roster&&next)next.open=true
   }
  }
 }
 function start(){
  modal('Start combat', '<p>You take the opening turn. '+(current().g.paths?.active?'You fight alone until your partner joins via SOS.':'Both players will see the fight.')+' Adjust the example stats to fit the scene.</p>'+
   '<label>Opponent<input name="foeName" value="Raider" required maxlength="35"></label>'+
   '<div class="grid">'+number('count','Count',1,5,1)+number('hp','HP each',6,100,1)+number('dr','Armor DR',1,10)+number('defense','Defense',1,3,1)+number('damage','Damage dice',3,10,1)+number('initiative','Initiative',10,40)+'</div>'+
   select('kind','Damage type',['physical','energy']),'Begin fight',d=>guarded('startFight',{name:d.foeName,count:+d.count,hp:+d.hp,dr:+d.dr,defense:+d.defense,damage:+d.damage,initiative:+d.initiative,kind:d.kind}))
 }
 function record(p){
  const ranged=!attackProfile(p).melee
  modal('Record shots / HP','<p>'+esc(p.weapon)+' · '+esc(ammoLabel(p))+' · '+p.hp+'/'+vitals(p).maxHP+' HP</p>'+
   (ranged?number('shots','Ammo spent',0,Math.min(9999,p.ammo)):'')+
   number('harm',p.frame?.wearing?'Damage after DR · intact plate takes it first':'HP lost after armor',0,250)+select('part','Hit location',parts(p),parts(p)[1])+
   '<div id="costPreview" class="gold" aria-live="polite"></div><small>Only record a cost that hasn’t been deducted yet. Five or more damage or falling to zero causes an injury.</small>',
   'Apply to me',d=>guarded('recordCost',{shots:Number(d.shots||0),harm:+d.harm,part:d.part}))
  const f=$('modal').elements
  function preview(){
   const hp=Math.max(0,p.hp-Number(f.harm.value)),left=p.ammo-Number(f.shots?.value||0)
   $('costPreview').textContent='After · '+hp+' HP'+(ranged?' · '+left+' ammo':'')+(Number(f.harm.value)>=5||!hp&&p.hp?' · Injury':'')
  }
  $('body').oninput=preview;preview()
 }
 function supplies(p,patient,gear){
  const assist=p!==patient
  const ids=Object.keys(p.stock).filter(id=>{
   const i=info(id)
   if(gear)return i.group==='Weapons'&&id!==p.weapon&&(!isRobot(p)||p.arms.includes(id))
   if(isRobot(patient))return i.repair
   if(selfPowered(patient)&&(i.food||i.water))return false
   return i.heal&&(!current().g.enemy||!i.food&&!i.water)&&patient.hp<vitals(patient).maxHP||!assist&&i.cleanse&&patient.rads
  })
  if(gear&&!isRobot(p)&&p.weapon!=='Unarmed'&&!ids.includes('Unarmed'))ids.push('Unarmed')
  const title=gear?'Switch weapon':assist?'Help '+patient.name:'Use aid'
  if(!ids.length)return modal(title,'<p>No matching supplies in your pack.</p>'+btn('battle','Back to combat'))
  const labels=ids.map(id=>{
   const i=info(id)
   return id+' · '+(gear?(i.ammo?(p.stock[i.ammo]||0)+' available':'Melee'):p.stock[id]+' left')
  })
  modal(title,select('supply',gear?'Weapon':'From your pack',labels)+
   '<small>'+(gear?'Switching keeps your remaining ammo in your pack.':'Uses one item. Healing is limited by radiation and does not remove injuries.')+'</small>',
   gear?'Equip':'Use one',()=>guarded(gear?'equip':'consume',{item:ids[$('modal').elements.supply.selectedIndex],assist}))
 }
 function handle(action){
  const {g,state}=current(),p=g.players[state.who]
  if(battleAction(action,{current,esc,modal,guarded,btn,roll}))return true
  switch(action){
   case 'battle':open();break
   case 'battleInterrupt':modal('Act before your partner?','<p>Spend one Luck to move your normal turn forward. Your partner acts next.</p>','Act now',()=>guarded('interrupt',{}));break
   case 'battleMove':{
    const pos=g.enemy.field.positions[state.who]
    const moves=[['cover','Take cover · '+(g.enemy.field.coverDice||1)+' CD protection'],['hide','Hide · Sneak D'+(pos.cover?1:2)],['close','Move closer'],['fall','Fall back']].filter(([id])=>id==='close'?pos.range>0:id==='fall'?pos.range<3:id==='cover'?!pos.cover&&g.enemy.field.coverHP!==0:!pos.hidden)
    for(const lane of ['Left','Center','Right'])if(lane!==(pos.flank||'Center'))moves.push([lane,'Shift to '+lane.toLowerCase()+' lane'])
    const w=winterState(g)
    if(isWinter(g)&&w.weather==='Icy surfaces'&&!covered(w)&&pos.range)moves.push(['sprint','Sprint closer · Athletics D'+w.severity+' · ends turn'])
    modal('Maneuver','<p>'+place(pos)+(isWinter(g)&&w.terrain?' · Move costs '+w.terrain+' terrain AP':'')+'</p>'+select('move','One maneuver before attacking',moves.map(x=>x[1]))+'<small>Shift lanes to clear suppression and find a new angle. Movement leaves cover. Concealment reduces attack difficulty until you fire or get spotted. A leg injury or heavy pack requires Athletics.</small>','Maneuver now',()=>guarded('maneuver',{move:moves[$('modal').elements.move.selectedIndex][0]}));break
   }
   case 'battleTreat':{
    const targets=Object.keys(g.players).filter(s=>{if(g.paths?.active&&s!==state.who)return false;const t=g.players[s];return t.injuries||t.bleeding||t.dying||t.hp<vitals(t).maxHP||t.illness||t.dependence?.length})
    const care=s=>({'Emergency / wound first':'auto','Restore HP':'heal',...(g.players[s].illness?{'Treat infection':'infection'}:{}),...Object.fromEntries((g.players[s].dependence||[]).map(x=>['Treat '+x.name+' dependence','withdrawal/'+x.name]))})
    if(!targets.length)return
    modal('First aid',select('patient','Patient',targets)+select('care','Treatment',Object.keys(care(targets[0])))+field('spend','Use up to this much AP on success',0,'number',6)+'<small>INT + Medicine or Repair · infection or dependence D2, otherwise count injuries. +1 on yourself. Stabilization and waking take priority. The first AP wakes the patient, then +1 HP per AP. Waking a stable ally costs 1 AP in combat. Uses '+(g.enemy?'your attack.':'one minute.')+'</small>','Roll first aid',d=>guarded('firstAid',{patient:d.patient,care:care(d.patient)[d.care],spend:+d.spend}))
    const {patient,care:picker}=$('modal').elements
    patient.onchange=()=>picker.replaceChildren(...Object.keys(care(patient.value)).map(x=>new Option(x,x)))
    break
   }
   case 'battleStart':start();break
   case 'battleAttack':roll();break
   case 'battleRecord':record(p);break
   case 'battleGear':supplies(p,p,true);break
   case 'battleAid':supplies(p,p,false);break
   case 'battleRescue':supplies(p,g.players[state.who==='Seat1'?'Seat2':'Seat1'],false);break
   case 'battleLeave':modal('Break off combat?','<p>End this fight'+(g.paths?.active?' on your path':' for both players')+'. Ammo spent and injuries stay. There is no loot or XP.</p>','Leave fight',()=>guarded('withdrawFight',{}));break
   case 'battlePass':modal('Pass your turn?','<p>Opponents may attack before your next turn.</p>','Pass turn',()=>guarded('pass',{}));break
   default:return false
  }
  return true
 }
 return {open,refresh,handle,compact}
}
