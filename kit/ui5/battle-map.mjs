import {foes,attackProfile} from './items.mjs'
import {shotDistance} from './field-rules.mjs'
const lanes=['Left','Center','Right'],ranges=['Close','Medium','Long','Extreme']
export function boardHTML(g,who,esc,interactive=true){
 const e=g.enemy
 if(!e)return ''
 const field=e.field,pos=field.positions[who],list=foes(e)
 const name=(x,i)=>'<button type="button" data-do="enemyInfo-'+i+'" class="counter"><b>▸ '+esc(x.name)+'</b><small>'+x.hp+' HP · '+ranges[shotDistance(pos,x)]+'</small><small>'+[x.boss?'★ '+(x.phase?'Phase II':'Boss'):'',x.cover?'Cover':'',x.suppressed?'Pinned':'',x.flanked?'Flanking':''].filter(Boolean).join(' · ')+'</small></button>'
 return '<section class="fireboard"><div class="firebar"><b>Firing lanes</b><span>'+(field.dark?'Dark · ':'')+'Cover '+(field.coverHP??'—')+'</span></div><div class="lanes">'+
 lanes.map(lane=>'<div><strong>'+lane+'</strong>'+list.map((x,i)=>x.hp&&(x.lane||'Center')===lane?name(x,i):'').join('')+
 Object.entries(field.positions).filter(([k,p])=>e.order.includes(k)&&(p.flank||'Center')===lane).map(([k,p])=>'<div class="friendly"><b>'+esc(k)+'</b><small>'+[p.overwatch?'Watching':'',p.suppressed?'Pinned':'',p.cover?'Cover':'',p.hidden?'Hidden':'',p.screened?'Blocked':''].filter(Boolean).join(' · ')+'</small></div>').join('')+'</div>').join('')+
 '</div><small>Range from '+esc(who)+' · Tap an opponent for options.</small>'+
 (field.report?.lines?.length?'<details><summary>Round '+field.report.round+' highlights</summary>'+field.report.lines.map(x=>'<p>'+esc(x)+'</p>').join('')+(interactive&&!field.report.call?'<button type="button" data-do="battleVoice">Ask Qwen to call the round</button>':'')+(field.report.call?'<p>'+esc(field.report.call)+'</p>':'')+'</details>':'')+'</section>'
}
export function salvageHTML(g,esc){
 if(!g.bodies?.length||g.enemy)return ''
 return '<section class="remains"><h3>Search the fallen</h3><small>Recovered gear goes to shared loot.</small>'+g.bodies.map(x=>'<button type="button" data-do="bodyLoot-'+esc(x.id)+'" '+(x.searched?'disabled':'')+'>'+esc(x.name)+' · R'+x.round+' · '+(x.searched?'Searched':'Search')+'</button>').join('')+'</section>'
}
export function battleAction(action,{current,esc,modal,guarded,btn,roll}){
 const {g,state}=current(),e=g.enemy,who=state.who,p=g.players[who],w=attackProfile(p)
 if(action.startsWith('bodyLoot-')){
  const id=action.slice(9),body=g.bodies?.find(x=>x.id===id)
  if(body&&!body.searched)modal('Search '+body.name+'?','<p>Move remaining equipment and ammunition into shared loot once.</p>','Search now',()=>guarded('searchBody',{id}))
  return true
 }
 if(!e)return false
 const pos=e.field.positions[who],ready=e.turn===who&&!state.busy&&!g.pending&&!e.second
 if(action.startsWith('enemyInfo-')){
  const index=Number(action.split('-')[1]),f=foes(e)[index]
  if(!f?.hp)return true
  const actions=[]
  if(e.turn===who&&!state.busy&&!pos.screened&&(w.melee?shotDistance(pos,f)===0:p.ammo>0))actions.push(btn('focusFire-'+index,'Attack this target','primary'))
  if(ready&&!pos.screened&&!w.melee&&!w.thrown&&w.rate&&p.ammo>=2&&!f.suppressed)actions.push(btn('pinFire-'+index,'Suppress · 2 rounds'))
  if(ready&&['Raider','Soldier','Heavy'].includes(f.role)&&!f.boss&&!f.sourcePage&&!f.refused)actions.push(btn('talkDown-'+index,'Negotiate · Speech D'+(f.hp*2<=f.maxHP||f.morale==='Shaken'?1:3)))
  modal(f.name,'<p>'+esc([f.role,f.lane,ranges[shotDistance(pos,f)],f.morale].filter(Boolean).join(' · '))+'</p><p>'+esc(f.weapon||f.kit)+' · '+f.hp+'/'+f.maxHP+' HP · DR '+f.dr+(f.kit==='Melee'?'':' · '+f.rounds+' shots')+'</p><p>'+esc(f.cover?'In cover. Attack from a different side lane to bypass protection.':'Exposed.')+'</p><div class="battleButtons">'+actions.join('')+'</div>')
  return true
 }
 if(action==='battleVoice'){
  modal('Call the last round','<p>Qwen will briefly pause play to describe recorded events. No dice, time or supplies are spent.</p>','Ask Qwen',()=>guarded('roundCall',{round:e.field.report.round}))
  return true
 }
 const [kind,id]=action.split('-')
 if(kind==='focusFire'){roll(Number(id));return true}
 const mode=({pinFire:'suppress',talkDown:'negotiate',battleWatch:'overwatch',battleIsolate:'hazard'})[kind]
 if(!mode)return false
 const target=id==null?'':foes(e)[Number(id)]?.name
 const detail={suppress:'Spend two rounds. Force the target out of cover and give them +1 difficulty on their next attack.',negotiate:'One CHA + Speech attempt. A surrender ends their part in combat without a kill or loot.',overwatch:'Hold your shot. Fire one round on the next visible enemy turn if able. No ammunition is used until you react.',hazard:'INT + Repair D2 to isolate the hazard for this encounter.'}
 modal(target||'Tactical action','<p>'+esc(detail[mode])+'</p><small>This uses your main action.</small>','Confirm action',()=>guarded('tactic',{mode,index:id==null?undefined:Number(id)}))
 return true
}
