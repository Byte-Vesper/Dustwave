import {tableFetch} from './table-options.mjs'
import {onAir} from './signal120.mjs'
import {depot} from './yard.mjs'
import {garage} from './garage.mjs'
import {community} from './community.mjs'
import {wrist,beep} from './wrist.mjs'
import {boardHTML,salvageHTML} from './battle-map.mjs'
import {surveyHTML,inspectSite} from './survey.mjs'
import {floorPanel,explorer} from './explore.mjs'
import {storyDesk} from './story-desk.mjs'
import {gmTools} from './gm-tools.mjs'
import {band,instrument,itemIcon} from './instruments.mjs'
import {conditions,shelters,features,costs,materials,paces,winterState,warm,coat,coldTest,burden} from './frost.mjs'
import {statusPortrait} from './status-art.mjs'
import {isRobot,selfPowered} from './creation.mjs'
import {sites,benches,craftSpec,repairCost,rarity,recipeBook} from './workshop.mjs'
import {genders} from './identity.mjs'
import {casebook} from './casebook.mjs'
import {attributes,letters,origins,traits,traitHelp,trinkets,total,bounds,kitFields,buildSpec,eligible,validGroup,derived,suggested,perkRank} from './creation.mjs'
import {legends,info,gun,mods,recipes,parts,weight,vitals,resistance,xpAt,catalog} from './items.mjs'

import {places,calendar,projects,danger,price,controlOf} from './valley.mjs'
import {schedule} from './bus130.mjs'
import {mapArt,mug,landscape} from './atlas.mjs'
const $=id=>document.getElementById(id)
export function terminal(api){
 const {current,esc,send,modal,toast,character,openJournal,guarded}=api
 const root=$('device'),deck=$('deck')
 let dataMode='Log',page='game',step=0,draft=null,perks=[],filter='All',mode='Pack',style='Scout',bookRequest
 const btn=(action,label,value='',cls='',disabled=false)=>'<button type="button" data-cmd="'+action+'" data-key="'+esc(value)+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>'
 const field=(id,label,v='',type='text',max=60)=>'<label>'+esc(label)+'<input name="'+id+'" type="'+type+'" value="'+esc(v)+'" '+(type==='number'?'min="0" max="'+max+'" inputmode="numeric" required':'maxlength="'+max+'"')+'></label>'
 const pick=(id,label,list,value)=>'<label>'+esc(label)+'<select name="'+esc(id)+'">'+list.map(k=>'<option '+(k===value?'selected':'')+' value="'+esc(k)+'">'+esc(k)+'</option>').join('')+'</select></label>'
 const line=(a,b)=>'<div class="statline"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>'
 const header=(eyebrow,name,body='')=>'<div class="screenTitle">'+instrument(page)+'<span>'+esc(eyebrow)+'</span><h2>'+esc(name)+'</h2>'+body+'</div>'
 const note=text=>'<p class="hint">'+esc(text)+'</p>'
 const group=(heading,body)=>'<section class="unit"><h3>'+esc(heading)+'</h3>'+body+'</section>'
 const chips=(cmd,arr,key)=>'<div class="switches">'+arr.map(k=>btn(cmd,k,k,k===key?'lit':'')).join('')+'</div>'
 const yard=depot(api,{btn,group,line,note,field,esc})
 const motors=garage(api,{btn,group,line,note,field,go:()=>navigate('game')})
 const local=community(api,{btn,note,line,group})
 const explore=explorer(api,{btn,note,line,pick,go:()=>navigate('game')})
 const storyCommand=storyDesk(api,{btn,line,note,pick})
 const pip=wrist(api,{btn,note,group,line,field,pick,perks:async()=>{await handbook();return perks}})
 let fileId='',fileSection='',fileQuery='',fileTrail=[]
 function resetFiles(id=''){
  fileId=id;fileSection='';fileQuery='';fileTrail=[]
 }
 const files=casebook({current,btn,note,group,esc,modal,guarded,toast,go:id=>{resetFiles(id);dataMode='Quests';navigate('data')},compose:value=>api.compose(value,()=>navigate('game'))})
 function openFile(id){
  const b=current().g.casebook
  if(page==='data'&&['Quests','People'].includes(dataMode)){
   fileTrail.push({id:fileId,section:fileSection,query:fileQuery,mode:dataMode,top:root.scrollTop})
   if(fileTrail.length>20)fileTrail.splice(1,1)
  }else resetFiles()
  fileId=id
  dataMode=b.quests.some(q=>q.id===id)?'Quests':'People'
  navigate('data')
 }
 function backFile(){
  const last=fileTrail.pop()
  fileId=last?.id||'';fileQuery=last?.query||'';fileSection=last?.section||''
  dataMode=last?.mode||dataMode
  draw(true)
  root.scrollTop=last?.top||0
 }
 function filePage(g,state){
  if(fileId){
   const last=fileTrail.at(-1)
   const back=last?.id?'‹ '+(last.mode==='Quests'?'Quest':'Contact'):'‹ All '+dataMode.toLowerCase()
   return '<div class="recordsHead fileHead">'+btn('backFile',back)+'<h2>'+esc(dataMode)+'</h2></div><div class="filePage">'+files.detail(fileId)+'</div>'
  }
  const b=g.casebook,isQuest=dataMode==='Quests'
  const tabs=isQuest?['Open','Closed',...(g.adventure?[]:['Signals'])]:[...(g.residents?.length?['Residents']:[]),'Contacts',...(g.adventure?[]:['Party'])]
  if(!tabs.includes(fileSection))fileSection=tabs[0]
  const counts={Open:b.quests.filter(q=>['lead','active'].includes(q.status)).length,Signals:b.offers.length}
  counts.Closed=b.quests.length-counts.Open
  const tabBar=tabs.length<2?'':'<nav class="packModes fileTabs" aria-label="'+dataMode+' sections">'+tabs.map(k=>'<button type="button" data-cmd="fileSection" data-key="'+k+'" aria-pressed="'+(fileSection===k)+'">'+k+(isQuest?'<b>'+counts[k]+'</b>':'')+'</button>').join('')+'</nav>'
  const known=()=>Object.entries(g.world.people).filter(([k,v])=>v.visits||k!=='Rusk'&&g.world.discovered.includes(v.place)).map(([k,v])=>'<div class="knownPerson">'+line(k,places[v.place].name)+note(v.role)+'</div>').join('')
  const rows=tabs.map(k=>{
   let content
   if(k==='Residents')content=local.directory(g,state.who)
   else if(k==='Party')content=group('Here with you',companions(g.world))
   else if(k==='Contacts'){
    const extra=g.adventure?'':known()
    content=files.list(k)+(extra?'<div class="knownList"><h3>Known locations</h3>'+extra+'</div>':'')
   }else content=(k==='Signals'&&b.offers.length?note('Preview a job for free. Its clock starts when you accept.'):'')+files.list(k)
   return '<section class="fileSet" data-section="'+k+'"><h3>'+k+'</h3>'+content+'</section>'
  }).join('')
  return tabBar+searchBox('findFile',isQuest?'Search all quests':'Search people and places',fileQuery)+'<div id="fileList">'+rows+'</div><div class="emptySearch hint" role="status" hidden>No matches.'+btn('clearFiles','Clear search')+'</div>'
 }
 function filterFiles(){
  const query=fileQuery.trim().toLowerCase()
  const list=$('fileList')
  list.classList.toggle('searching',!!query)
  for(const button of root.querySelectorAll('.fileTabs button'))button.setAttribute('aria-pressed',String(!query&&button.dataset.key===fileSection))
  let found=0
  for(const set of list.children){
   let matches=0
   for(const el of set.querySelectorAll('.fileLink,.folkList button,.knownPerson')){
    el.hidden=!!query&&!([el.textContent,el.dataset.index].join(' ').toLowerCase().includes(query))
    if(!el.hidden)matches++
   }
   const known=set.querySelector('.knownList')
   if(known)known.hidden=!known.querySelector('.knownPerson:not([hidden])')
   set.hidden=query?!matches:set.dataset.section!==fileSection
   found+=matches
  }
  root.querySelector('.emptySearch').hidden=!query||!!found
 }
 const specs=p=>'<div class="squares">'+letters.map(k=>'<div><small>'+k+'</small><strong>'+(k==='S'&&p.frame?.wearing&&p.frame.charge?11:p[k])+'</strong></div>').join('')+'</div>'
 const self=()=>current().g.players[current().state.who]
 const statPanel=p=>{
  const v=vitals(p)
  return [line('Health',p.hp+' / '+v.maxHP),line('Defense',v.defense),line('Initiative',v.initiative),line('Luck points',p.luck??v.luck),line('Melee dice','+'+v.melee),line('Carry limit',v.carry+' lb')].join('')
 }
 function armorLines(p){
  return '<div class="armorGrid"><strong>Location</strong><b>PHY</b><b>EN</b><b>RAD</b>'+parts(p).map(k=>'<span>'+esc(k)+'</span>'+['physical','energy','rad'].map(type=>{const dr=resistance(p,k,type);return '<b>'+(dr>=100?'∞':dr)+'</b>'}).join('')).join('')+'</div>'
 }
 async function handbook(){
  if(perks.length)return
  if(!bookRequest)bookRequest=tableFetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'handbook',viewAs:current().state.who})}).then(r=>r.json()).then(d=>{if(!d.perks?.length)throw Error('Rebuild the Core index on the PC first.');perks=d.perks}).finally(()=>bookRequest=null)
  return bookRequest
 }
 let statView='Overview'
 const statViews=['Overview','Health','Skills','Manage']
 function stats(){
  const {g,state}=current(),p=self(),v=vitals(p)
  const nav='<nav class="statModes" aria-label="Character sections">'+statViews.map(k=>'<button type="button" data-cmd="statView" data-key="'+k+'" aria-pressed="'+(statView===k)+'">'+k+'</button>').join('')+'</nav>'
  const urgent=(p.advances?btn('advance','Level up · '+p.advances+' available','','prime'):'')+(Object.values(g.players).some(t=>t.injuries||t.dying||t.bleeding||t.illness||t.hp<vitals(t).maxHP||t.dependence?.length)?btn('treat','First aid'):'')
  let content
  if(statView==='Health')content=btn('wBody','Inspect injuries')+group('Condition',line('Local time',calendar(g.world).time)+
   (g.conditions[state.who].length?'<div class="careList">'+g.conditions[state.who].map(note).join('')+'</div>':'')+
   (p.effects||[]).map(e=>line(e.name,Math.ceil(e.left/60)+' min')).join('')+
   (p.chemDoses?line('Addictive doses this session',p.chemDoses):'')+
   (p.illness?line(p.illness.name,(p.illness.incubation?Math.ceil(p.illness.incubation/60)+' min to symptoms · ':'')+Math.ceil(p.illness.left/3600)+'h to recovery'):'')+
   (p.dependence||[]).map(d=>{
    const relief=p.effects?.find(e=>e.name===d.name)
    return line(d.name,(relief?'Withdrawal in '+Math.ceil(relief.left/60)+' min':'−1 '+d.stat+' tests')+' · '+Math.ceil(d.left/3600)+'h to recovery')
   }).join('')+
   
   (p.origin==='Child of Atom'?line('Rad Sponge',(p.radPoints||0)+' / 5'):'')+line('Radiation',p.rads+' HP blocked')+(selfPowered(p)?note('No hunger or thirst · '+(isRobot(p)?'Repair to recover HP.':'No sleep required.')):line('Hunger',p.hunger)+line('Thirst',p.thirst))+line('Fatigue',p.fatigue)+(p.buff&&!p.effects?line('Temporary effect',p.buff.stat+' · '+p.buff.hours+'h'):'')+line('Carried',weight(p)+' / '+v.carry+' lb')+(state.admin?btn('adjust','Adjust conditions'):'')+note('Each fatigue reduces AP earned by 1. Every 2 fatigue costs 1 HP at scene start.'))+
   group('Resistances',armorLines(p))
  else if(statView==='Skills'){
   const ranks=Object.keys(state.skills).map(k=>line(k+(p.tags.includes(k)?' ★':''),state.skills[k]+' + '+p.ranks[k])).join('')
   content=btn('wPerks','Plan perks')+group('Training',note(p.tags.join('  ·  '))+(p.traits.length?line('Traits',p.traits.join(', ')):'')+
    [...new Set(p.perks)].map(k=>btn('perkInfo',k+'  ·  '+perkRank(p,k),k)).join('')+(p.perks.length?'':note('No perks recorded.'))+
    (state.admin?btn('xp','Award party XP'):'') )+group('Skill ranks',note('★ Tagged skill')+ranks)
  }else if(statView==='Manage'){
   content=group('Current character',btn('sheet','Edit sheet')+btn('wBio','Portrait & biography')+btn('slots','Character slots')+note('Save a copy of your character and pack in a slot before switching.'))+
    group('Identity',mug(p.portrait==null?p.name:p.name+' '+p.portrait,isRobot(p))+note(p.biography||'')+line('Origin',p.origin)+(origins[p.origin]?.book?note(origins[p.origin].description):'')+(p.modules?.length?line('Modules',p.modules.join(' · ')):'')+(p.origin==='Child of Atom'?btn('winter','Shield partner · '+(p.shieldAlly?'On':'Off'),'shield'):p.origin==='Protectron'?btn('winter','Hazard reroll · '+(p.autoHazard===false?'Off':'On'),'reroll'):'')+line('Gender',p.gender||'Unspecified')+(p.pack?line('Pack',p.pack):'')+note(p.background||'Build a new level 1 character or continue with this sheet.'))+
    group('Change character',note('Creation starts a new level 1 character. You’ll confirm before replacing this sheet.')+btn('create',draft?'Resume creation':'Create character')+(g.previous?btn('restore','Restore '+g.previous):''))
  }else content=group('Vitals','<div class="vitalReadout"><span>HP <b>'+p.hp+' / '+v.maxHP+'</b></span><span>RAD <b>'+p.rads+'</b></span></div><progress class="healthMeter" aria-label="Health" max="'+Math.max(1,v.maxHP)+'" value="'+Math.max(0,p.hp)+'"></progress><div class="bio"><div class="figureMonitor">'+statusPortrait(p)+'<span class="figureCaption">'+(isRobot(p)?'CHASSIS DIAGNOSTIC':/Brotherhood/i.test(p.origin)?'BROTHERHOOD PERSONNEL':'PERSONNEL DIAGNOSTIC')+'</span></div><div>'+statPanel(p)+'</div></div>'+specs(p)+
   '<div class="bodyStatus '+(p.injuries?'injured':'')+'"><span aria-hidden="true">'+(p.injuries?'!':'+')+'</span>'+esc(p.injuries?'Injuries · '+p.injuries:'No recorded injuries')+'</div>')+'<div class="sheetLinks">'+btn('sheet','Edit sheet')+btn('wBio','Profile')+'</div>'
  let xp='<div class="experience"><div>LVL '+p.level+'</div><progress max="'+(xpAt(p.level+1)-xpAt(p.level))+'" value="'+(p.xp-xpAt(p.level))+'"></progress><span>'+p.xp+' / '+xpAt(p.level+1)+' XP</span></div>'
  return '<div class="statsScreen"><div class="terminalBand"><span>PERSONNEL RECORD</span><span>STAT / 01</span></div>'+header(state.who+'  /  '+p.origin,p.name,xp)+
   nav+(urgent?'<div class="sheetLinks priority">'+urgent+'</div>':'')+'<div class="statPage">'+(g.motor&&statView==='Overview'?btn('motorOpen','Power armor'+(p.frame?' · '+p.frame.charge+' charges':'')+' ›','suit','motorLink'):'')+content+'</div></div>'
 }
 function stepper(kind,key,n,lo,hi,label){
  return '<div class="stepper" role="group" aria-label="'+esc(label||key)+'">'+btn(kind+'Down','−',key,'',n<=lo)+'<output>'+n+'</output>'+btn(kind+'Up','+',key,'',n>=hi)+'</div>'
 }
 function kitDefaults(){
  for(const [key,opts] of Object.entries(kitFields(draft)))if(!opts.includes(draft.picks[key]))draft.picks[key]=opts[0]
 }
 function wizard(){
  const d=draft,s=buildSpec(d),{state}=current()
  const names=['Origin','S.P.E.C.I.A.L.','Skills','Perks','Equipment','Review']
  let body='',counter=''
  if(step===0){
   const o=origins[d.origin]
   body=field('name','Character name',d.name,'text',30)+pick('gender','Gender',genders,d.gender||'Unspecified')+pick('origin','Origin',Object.keys(origins),d.origin)+note(o.description+'  ·  '+(o.book||'Core')+' p. '+o.page)+field('background','History or vault experiment',d.background,'text',450)
   if(d.origin==='Survivor')body+=group('Traits',traits.map(k=>'<div class="pickRow">'+btn('trait',(d.traits.includes(k)?'✓  ':'')+k,k,d.traits.includes(k)?'lit':'')+note(traitHelp[k])+'</div>').join('')+(d.traits.includes('Gifted')?'<div class="two">'+pick('gift0','First bonus',letters,d.gifts[0])+pick('gift1','Second bonus',letters,d.gifts[1])+'</div>':''))
  }
  if(step===1){
   const diff=s.total-letters.reduce((n,k)=>n+d[k],0)
   counter=diff+' points left'
   body=note('Apply a starting build or adjust each score. A build also resets your skill and perk choices.')+chips('style',['Scout','Medic','Bruiser'],style)+letters.map(k=>{
    const [lo,hi]=bounds(d.origin,k)
    return '<div class="adjust"><b>'+k+'</b><span>'+attributes[k]+'</span>'+stepper('attr',k,d[k],lo+Number(d.traits.includes('Gifted')&&d.gifts.includes(k)),hi)+'</div>'
   }).join('')
  }
  if(step===2){
   const diff=s.points+d.tags.length*2-total(d.ranks)
   counter=d.tags.length+'/'+s.tags+' tags · '+diff+' points'
   body=note('Tap a skill to tag it. Tags include two free ranks. Each skill starts at rank 3 or below.')+
    Object.keys(state.skills).map(k=>'<div class="adjust">'+btn('tag',(d.tags.includes(k)?'✓ ':'')+k,k,d.tags.includes(k)?'lit':'')+stepper('rank',k,d.ranks[k],d.tags.includes(k)?2:0,3)+'</div>').join('')
  }
  if(step===3){
   counter=d.perks.length+' / '+s.perks+' chosen'
   body=note('Eligible perks for your build. Tap a name to read its rule and select it.')+perks.filter(r=>eligible(d,r)||d.perks.includes(r.name)).map(r=>btn('pickPerk',(d.perks.includes(r.name)?'✓  ':'')+r.name,r.name,d.perks.includes(r.name)?'lit':'')).join('')
  }
  if(step===4){
   kitDefaults()
   body=pick('pack','Starting pack',origins[d.origin].packs,d.pack)+note((origins[d.origin].book?'Winter of Atom pp. 20–26':'Core pp. 76–81')+' · Starting quantities and tag items are rolled once when you finish.')+
   Object.entries(kitFields(d)).map(([k,opts])=>pick('pick:'+k,k[0].toUpperCase()+k.slice(1),opts,d.picks[k])).join('')
   if(['Synth Infiltrator','Brute','Skirmisher','Settler','Trader','Wanderer'].includes(d.pack))body+=field('trinket','Personal trinket',d.trinket)+btn('randomTrinket','Roll a trinket')
  }
  if(step===5){
   const v=derived(d)
   body=group(d.name,line('Origin',d.origin)+specs(d)+statPanel({...d,hp:v.maxHP})+line('Tags',d.tags.join(', '))+line('Perks',d.perks.join(', '))+line('Starting pack',d.pack)+note(Object.keys(kitFields(d)).map(k=>d.picks[k]).join(' · ')))+
    note('This replaces '+self().name+' on your seat only. A backup of that sheet is kept. Your partner and the campaign are unchanged.')
  }
  return '<div class="wizard"><div class="wizHead">'+header('New character  /  0'+(step+1)+' of 06',names[step])+'<b>'+esc(counter)+'</b></div><progress class="buildSteps" aria-label="Creation progress" max="6" value="'+(step+1)+'"></progress><div class="wizBody">'+body+'</div><div class="wizFoot">'+btn('prev',step?'Back':'Leave')+btn('next',step===5?'Create '+d.name:'Continue','','prime')+'</div></div>'
 }
 function suggest(nextStyle,origin=draft.origin){
  const d=suggested(origin,current().state.skills,nextStyle)
  d.name=draft.name;d.background=draft.background;d.gender=draft.gender
  if(origin===draft.origin){
   d.traits=draft.traits;d.gifts=draft.gifts
   if(d.traits.includes('Gifted'))for(const k of d.gifts)d[k]++
   if(d.traits.includes('Educated')){
    d.tags.push('Repair');d.ranks.Repair=3
   }
  }
  draft=d;style=nextStyle;kitDefaults()
 }
 function advancePanel(){
  const p=self(),level=p.level-p.advances+1
  const skills=Object.keys(p.ranks).filter(k=>p.ranks[k]<buildSpec(p).limit)
  const choices=perks.filter(r=>eligible({...p,level},r))
  if(!skills.length||!choices.length)return toast('No eligible advancement. Review the sheet.')
  modal('Advance to level '+level,pick('skill','Raise one skill',skills)+pick('perk','Select a perk',choices.map(r=>r.name))+'<div id="bonus"></div><p id="perkText"></p>','Apply advancement',d=>guarded('advance',d))
  const f=$('modal').elements
  function change(){
   const r=choices.find(r=>r.name===f.perk.value)
   $('perkText').textContent=r.description+' (Core p. '+r.page+')'
   $('bonus').innerHTML=r.name==='Intense Training'?pick('attr','Attribute',letters.filter(k=>p[k]<bounds(p.origin,k)[1])):r.name==='Skilled'?pick('first','Bonus skill',skills)+pick('second','Bonus skill',skills):r.name==='Tag!'?pick('first','New tag',Object.keys(p.ranks).filter(k=>!p.tags.includes(k))):''
  }
  f.perk.onchange=change;change()
 }
 function itemList(stock,from){
  const p=self(),own=from==='own',ammo=gun(p).ammo
  const equipped=id=>own&&(id===p.weapon||p.worn.includes(id))
  const favorite=id=>own&&p.favorites?.includes(id)
  const rank=id=>favorite(id)?0:equipped(id)?1:own&&id===ammo?2:3
  const keys=Object.keys(stock).filter(id=>!own||filter==='All'||(filter==='Favorites'?favorite(id):info(id).group===filter))
  return keys.sort((a,b)=>rank(a)-rank(b)||a.localeCompare(b)).map(id=>{
   const i=info(id)
   const details=i.damage?(own?gun(p,id).damage:i.damage)+' CD · '+i.skill:i.zone?'Armor · '+i.zone:i.group
   const status=own&&p.damaged?.includes(id)?'Damaged':equipped(id)?'Equipped':own&&ammo===id?'In use':''
   const label=(favorite(id)?'<em aria-label="Favorite">★</em> ':'')+esc(id)
   return '<button type="button" class="itemRow" data-cmd="'+from+'" data-key="'+esc(id)+'">'+itemIcon(i.group)+'<span><strong>'+label+'</strong><small>'+esc(details)+(status?' · <span class="itemStatus">'+status+'</span>':'')+'</small></span><b>× '+stock[id]+'</b></button>'
  }).join('')||note(filter==='Favorites'?'Tap an item and choose Favorite to pin it here.':own?'No items in this section.':'Shared loot is empty. Move items here from your pack or search an area on the map.')
 }
 function needsLabel(cost){return Object.entries(cost).map(([id,n])=>n+' × '+id).join(', ')}
 function needsMet(p,cost){return Object.entries(cost).every(([id,n])=>p.stock[id]>=n)}
 // Shared supplies use the same searchable rows as the pack. Keep queries separate.
 let supplyQueries={},deposit=false
 const supplyKey=()=>mode==='Loot'&&deposit?'Deposit':mode
 const partnerOf=who=>who==='Seat1'?'Seat2':'Seat1'
 const apart=g=>g.interior?.at?.Seat1&&g.interior.at.Seat2&&g.interior.at.Seat1!==g.interior.at.Seat2
 function movable(p,id){
  if(p.arms?.includes(id)||p.modules?.includes(id)||p.mods?.[id]?.length)return 0
  let keep=Number(p.worn.includes(id)||p.weapon===id||!!(info(id).damage&&(p.damaged?.includes(id)||p.wear?.[id])))
  const rack=p.copies?.[id]
  if(rack){
   for(const [n,x] of Object.entries(rack.spares))if(x.broken||x.wear||x.mods.length)keep=Math.max(keep,+n+1)
   if(keep)keep=Math.max(keep,rack.active+1)
  }
  return Math.max(0,Math.min(9999,p.stock[id]-keep))
 }
 const portable=p=>Object.fromEntries(Object.keys(p.stock).map(id=>[id,movable(p,id)]).filter(([,n])=>n))
 const supplySearch=(label,content)=>'<div class="supplyList">'+searchBox('findSupply',label,supplyQueries[supplyKey()]||'')+content+
  '<div class="emptySearch hint" hidden role="status">No matches.'+btn('clearSupply','Clear search')+'</div></div>'
 function filterSupply(){
  const query=$('findSupply').value.toLowerCase().trim()
  let hits=0
  for(const row of root.querySelectorAll('.supplyList .itemRow')){
   row.hidden=!(row.dataset.key+' '+row.textContent+' '+(row.dataset.ingredients||'')).toLowerCase().includes(query)
   if(!row.hidden)hits++
  }
  for(const group of root.querySelectorAll('.supplyGroup')){
   const count=group.querySelectorAll('.itemRow:not([hidden])').length
   group.hidden=!count;group.querySelector('h3 span').textContent=count
  }
  root.querySelector('.supplyList .emptySearch').hidden=hits>0||!query
 }
 function lootPanel(g,p,state){
  const left=Math.max(0,g.prizes.count-g.prizes.used.length),available=portable(p)
  const lock=g.turn.submitted.length||g.pending||g.enemy||g.turn.retry||state.busy||Object.keys(g.offers).length
  const rewards='<details class="gearFold prizes"><summary>Legendary rewards <small>'+left+' available</small></summary>'+
   note('House rule · One shared reward per GM-completed objective or victory.')+(lock&&left?note('Finish the turn or trade before claiming a reward.'):'')+
   Object.entries(legends).map(([id,x])=>{
    const claimed=g.prizes.used.some(v=>v.name===id)
    return '<div class="relic">'+line(id,claimed?'Claimed':'★')+note(x.legend)+(claimed||!left?'':btn('claimLegend','Claim for party',id,'',lock||!!g.loot[id]||Object.values(g.players).some(t=>t.stock?.[id])))+'</div>'
   }).join('')+'</details>'
  const heading='<div class="supplyTitle"><h3>'+(deposit?'From your pack':'Shared loot')+'</h3>'+btn('deposit',deposit?'‹ Shared loot':'+ Add from pack')+'</div>'
  if(deposit)return heading+note('Choose an item to share with both players.')+(Object.keys(available).length?supplySearch('Find an item to share',itemList(available,'stash')):note('No available items. Check equipment and modifications in Pack.'))
  return heading+(Object.keys(g.loot).length?supplySearch('Search shared loot',itemList(g.loot,'loot')):note('Nothing here yet. Add from your pack or search an area on the map.'))+(state.admin?btn('award','Add loot'):'')+rewards
 }
 function tradePanel(g,p,state){
  const who=state.who,peer=partnerOf(who),cash=p.stock.Caps||0,available=portable(p)
  const blocked=g.enemy||g.turn.retry||state.busy||g.pending?.offer
  const cards=[peer,who].map(seat=>{
   const o=g.offers[seat]
   if(!o)return ''
   const mine=seat===who,short=o.price-cash
   const balance=cash-o.price+(o.item==='Caps'?o.qty:0)
   return '<section class="barter"><h3>'+esc(mine?'Offered to '+peer:'From '+peer)+'</h3><strong>'+esc(o.qty+' × '+o.item)+'</strong>'+
    line(o.price?'Total price':'Gift',o.price+' caps')+
    (mine?btn('decline','Cancel offer',seat,'',blocked):
     (short>0?note('You need '+short+' more caps.'):line('After trade',balance+' caps left'))+
     '<div class="exchangeActions">'+btn('decline','Decline',seat,'',blocked)+btn('accept',o.price?'Pay '+o.price+' caps':'Accept gift',seat,'prime',blocked||apart(g)||short>0)+'</div>')+'</section>'
  }).join('')
  if(blocked||apart(g))return cards+note(blocked?'Finish the current action before trading.':'Meet in the same room to trade.')
  if(g.offers[who])return cards+note('Waiting for '+peer+'. Cancel your offer to make another.')
  return cards+'<div class="supplyTitle"><h3>Offer to '+esc(peer)+'</h3></div>'+
   (Object.keys(available).length?supplySearch('Find an item to offer',itemList(available,'transfer')):note('No available items. Check equipment and modifications in Pack.'))
 }
 function movePanel(id,cmd){
  const {g,state}=current(),p=self(),i=info(id),price=cmd==='transfer',take=cmd==='loot',peer=partnerOf(state.who)
  const max=take?Math.min(9999,g.loot[id]||0):movable(p,id)
  if(!max)return toast('Check the current stack and equipped items.')
  const direction=take?'Shared loot → Your pack':price?'Your pack → '+peer:'Your pack → Shared loot'
  const tools=[1,Math.floor(max/2),max].filter((n,j,a)=>n&&a.indexOf(n)===j)
  const quick=max<2?'':'<div class="splitStack">'+tools.map(n=>'<button type="button" data-count="'+n+'">'+(n===1?'One':n===max?'All · '+max:'Half · '+n)+'</button>').join('')+'</div>'
  const err=g.enemy||g.turn.retry||state.busy||g.pending?.offer?'Finish the current action first.':price&&g.offers[state.who]?'Close your current offer in Trade first.':price&&apart(g)?'Meet in the same room to trade.':''
  modal(id,'<div class="movePanel">'+note(direction)+field('qty','Quantity · '+max+' available',1,'number',max)+quick+
   (price?field('price','Total caps · 0 for a gift',0,'number',9999):'')+'<div id="movePreview" aria-live="polite"></div>'+(err?note(err):'')+'</div>',
   err?'':price?'Make offer':take?'Take':'Share',async d=>{
    const result=await guarded(price?'offer':take?'take':'drop',{item:id,qty:+d.qty,...(price?{price:+d.price}:{})})
    if(result&&page==='items'&&cmd==='stash'&&deposit){deposit=false;supplyQueries.Loot='';draw(true)}
    return result
   })
  const panel=$('body').querySelector('.movePanel'),qty=panel.querySelector('[name=qty]'),total=panel.querySelector('[name=price]')
  qty.min=1
  const preview=()=>{
   const n=Number(qty.value),cost=Number(total?.value||0),held=p.stock[id]||0,v=vitals(p)
   const left=(p.stock[id]||0)-n
   qty.setCustomValidity(!take&&left>0&&p.copies?.[id]?.active>=left?'Switch to copy #1 or move the entire stack.':'')
   const valid=qty.validity.valid&&(!total||total.validity.valid)
   const after=held+(take?n:-n)+(price&&id==='Caps'?cost:0)
   const load=Math.round((weight(p)+(take?1:-1)*i.weight*n)*10)/10
   $('movePreview').innerHTML=valid?line(price?'If accepted':'In your pack',held+' → '+after)+
    (price?line('You receive',cost?cost+' caps':'Gift · no payment'):line('Shared loot',(g.loot[id]||0)+' → '+((g.loot[id]||0)+(take?-n:n))))+
    (i.weight?line('Carry weight',load+' / '+v.carry+' lb')+(load>v.carry?note('Over carry limit.'):''):''):note(qty.validity.customError?qty.validationMessage:'Check the quantity'+(price?' and total price':'')+'.')
  }
  panel.oninput=preview
  for(const el of panel.querySelectorAll('[data-count]'))el.onclick=()=>{qty.value=el.dataset.count;preview()}
  preview()
 }
 function workOrder(g,p,id,repair){
  const job=repair?{station:info(id).group,minutes:30,diff:rarity(id),skill:'Repair',available:benches(g).includes(info(id).group)}:craftSpec(g,p,id)
  const cost=repair?repairCost(id):recipeBook(g,recipes)[id],spare=repair&&!p.copies?.[id]&&p.stock[id]>1
  const missing=Object.entries(cost).filter(([k,n])=>(p.stock[k]||0)<n).map(([k,n])=>(n-(p.stock[k]||0))+' × '+k)
  return {...job,id,repair,cost,missing,spare,ready:job.available&&(!missing.length||spare)}
 }
 function benchLock(g,p,state){
  if(g.turn.retry||state.busy||g.turn.submitted.length||g.enemy||g.pending)return 'Finish the current turn before using a bench.'
  if(Object.keys(g.offers).length)return 'Finish the trade before using a bench.'
  return p.hp?'':'Recover HP before using a bench.'
 }
 function benchPanel(g,p,state){
  const repairs=[...new Set([...(p.damaged||[]),...Object.keys(p.wear||{}).filter(k=>p.wear[k])])].filter(id=>p.stock[id]&&['Weapons','Armor'].includes(info(id).group))
  const jobs=[...repairs.map(id=>workOrder(g,p,id,true)),...Object.keys(recipeBook(g,recipes)).map(id=>workOrder(g,p,id,false))]
  const lock=benchLock(g,p,state)
  const rows=(title,list)=>!list.length?'':'<section class="supplyGroup"><h3>'+title+' · <span>'+list.length+'</span></h3>'+list.map(j=>{
   const detail=j.station+' · '+j.skill
   const problem=!j.available?'Needs '+j.station+' bench':j.missing.length?j.spare?'Use a matching spare':'Need '+j.missing.join(', '):''
   return '<button type="button" class="itemRow jobRow" data-cmd="'+(j.repair?'repair':'craft')+'" data-key="'+esc(j.id)+'" data-ingredients="'+esc(Object.keys(j.cost).join(' ')+' '+j.station)+'">'+itemIcon(info(j.id).group)+
    '<span><strong>'+(j.repair?'Repair ':'')+esc(j.id)+(j.qty>1?' × '+j.qty:'')+'</strong><small>'+detail+' · D'+j.diff+' · '+j.minutes+' min</small>'+(problem?'<small class="missing">'+esc(problem)+'</small>':'')+'</span><b aria-hidden="true">›</b></button>'
  }).join('')+'</section>'
  return '<div class="benchHere">'+line('Here',benches(g).join(' · ')||'No workstations')+(lock?note(lock):'')+'</div>'+
   supplySearch('Search recipes or materials',rows(lock?'Supplies ready':'Ready here',jobs.filter(j=>j.ready))+rows('Missing materials',jobs.filter(j=>j.available&&!j.ready))+rows('Other benches',jobs.filter(j=>!j.available)))
 }
 function reviewWork(g,p,state,id,repair){
  const j=workOrder(g,p,id,repair),lock=benchLock(g,p,state)
  const ok=j.ready&&!lock,verb=repair?'Repair':'Craft'
  const reason=!j.available?'Needs a '+j.station+' bench.'+(g.adventure?'':' Switchyard has every bench.'):!j.ready?'Missing '+j.missing.join(', ')+'.':lock
  const requiresSpare=!!(ok&&j.spare&&j.missing.length)
  const spare=requiresSpare?note('Repair consumes one spare '+id+' on success. You do not have enough scrap.'):ok&&j.spare?'<label><input type="checkbox" name="spare"> Scrap a spare instead · −1 difficulty (minimum D0)</label>':''
  const options=spare+'<label id="optRoll"><input name="rollZero" type="checkbox"> Roll at D0 for AP and risk complications</label><label><input name="fast" type="checkbox"> Spend 2 AP if available to halve base time on success</label>'+note('Complications add time.'+(['Cooking','Chemistry'].includes(j.station)?' Failure consumes ingredients.':''))
  modal(verb+' '+id+(j.qty>1?' × '+j.qty:''),'<div class="jobReview">'+line(j.station,j.minutes+' min')+(j.boosted?note('Ammo press · includes 2 extra units.'): '')+'<div id="jobTest"></div><h3>In pack / needed</h3><div id="bill"></div>'+(ok?options:note(reason))+'</div>',ok?(requiresSpare?'Repair with spare':verb):'',ok?d=>guarded(repair?'repair':'craft',{item:id,spare:requiresSpare||!!d.spare,fast:!!d.fast,rollZero:!!d.rollZero}):null)
  const spareBox=$('body').querySelector('[name=spare]')
  const render=()=>{
   const using=requiresSpare||spareBox?.checked,diff=Math.max(0,j.diff-Number(!!using))
   $('jobTest').innerHTML=line('INT + '+j.skill,'D'+diff)
   $('bill').innerHTML=Object.entries(using?{[id]:1}:j.cost).map(([k,n])=>line(k,(p.stock[k]||0)+' / '+n+(n>(p.stock[k]||0)?' · short':''))).join('')
   if(ok){
    $('bottom').querySelector('.primary').textContent=using?'Repair with spare':verb
    $('optRoll').hidden=!!diff;if(diff)$('optRoll').querySelector('input').checked=false}
  }
  if(spareBox)spareBox.onchange=render
  render()
 }
 function items(){
  const p=self(),{state,g}=current(),w=gun(p),v=vitals(p)
  let inner=''
  if(mode==='Pack'){
   const groups=['All','Favorites',...Array.from(new Set(Object.keys(p.stock).map(id=>info(id).group))).sort()]
   if(!groups.includes(filter))filter='All'
   const gear='<details class="gearFold loadoutFold"><summary><span>'+esc(p.weapon)+'</span><small>'+esc(w.ammo?p.ammo+' left':p.damage+' CD')+'</small></summary>'+
    line('Damage',p.damage+' CD')+line(w.ammo||'Melee',w.ammo?p.ammo+' left':'+'+v.melee+' dice')+
    note(p.worn.join(' · ')||'No worn items')+(!isRobot(p)&&p.weapon!=='Unarmed'?btn('unequip','Go unarmed'):'')+'</details>'
   inner='<div class="packTop">'+gear+'<button type="button" data-cmd="packTools" aria-expanded="'+toolsOpen+'" aria-controls="packTools">Tools '+(toolsOpen?'−':'+')+'</button></div>'+
    '<div id="packTools" '+(toolsOpen?'':'hidden')+'>'+pip.dock('items')+'</div>'+
    '<div class="packSearch">'+searchBox('findItem','Search pack',findItem)+'<select aria-label="Item category" id="pickGroup">'+groups.map(k=>'<option '+(filter===k?'selected':'')+'>'+esc(k)+'</option>').join('')+'</select></div>'+
    '<div class="stockList">'+itemList(p.stock,'own')+'</div><div role="status" hidden class="emptySearch hint">No matches in this category.'+btn('resetPack','Show all items')+'</div>'+
    '<details class="gearFold"><summary>Personal notes</summary>'+note(p.gear)+btn('sheet','Edit notes')+'</details>'
  }else if(mode==='Loot')inner=lootPanel(g,p,state)
  else if(mode==='Trade')inner=tradePanel(g,p,state)
  else inner=benchPanel(g,p,state)
  const tabs=['Pack','Loot','Trade','Craft'].map(id=>{
   const count=id==='Trade'?Object.keys(g.offers).length:id==='Loot'?Object.keys(g.loot).length:0
   return '<button type="button" data-cmd="mode" data-key="'+id+'" aria-pressed="'+(mode===id)+'">'+id+(count?'<b>'+count+'</b>':'')+'</button>'
  }).join('')
  return header((p.stock.Caps||0)+' caps  /  '+weight(p)+' of '+v.carry+' lb','Inventory','<progress class="carryGauge" aria-label="Carried weight" value="'+Math.min(weight(p),v.carry)+'" max="'+v.carry+'"></progress>')+
   '<nav class="packModes" aria-label="Inventory sections">'+tabs+'</nav>'+inner
 }
 function inspect(id,from){
  const p=self(),i=info(id)
  if(from==='loot')return movePanel(id,from)
  const modList=Object.entries(mods).filter(([k,m])=>!i.thrown&&m.type===(i.skill||i.group))
  const buttons=[]
  if((i.damage&&(!isRobot(p)||p.arms?.includes(id)))||i.zone&&isRobot(p)===(i.zone==='all'))buttons.push(btn('equip',p.worn.includes(id)?'Remove armor':'Equip',id,'prime'))
  if(i.group==='Aid'&&isRobot(p)===!!i.repair&&(!selfPowered(p)||!(i.food||i.water)))buttons.push(btn('consume','Use one',id,'prime'))
  if(i.zone&&p.origin==='Super Mutant'&&!id.startsWith('Raider ')&&!p.fitted?.includes(id))buttons.push(btn('fit','Fit armor · 1 steel, 1 cloth',id))
  if(movable(p,id))buttons.push(btn('transfer','Offer to partner',id),btn('stash','Move to shared loot',id))
  else if(p.mods?.[id]?.length||p.damaged?.includes(id)||p.wear?.[id]||p.copies?.[id])buttons.push(note('Check fittings, condition and selected copy before sharing.'))
  const modRows=modList.map(([name,m])=>{
   const on=p.mods[id]?.includes(name)
   return '<div class="craft">'+line(name,on?'Installed':m.perk||'Basic')+note(on?'Remove for one common scrap.':needsLabel(m.needs))+btn(on?'removeMod':'modify',on?'Remove':'Install',name,'',!on&&(!needsMet(p,m.needs)||m.perk&&perkRank(p,m.perk)<m.rank))+'</div>'
  }).join('')
  const detail=i.damage?(i.legend?note(i.legend):'')+line(i.skill,gun(p,id).damage+' CD')+line('Ammunition',i.ammo||'None'):i.zone?line('Protection',i.physical+' physical · '+i.energy+' energy · '+i.rad+' rad'):note(['heal','food','water','repair','cleanse','shield','buff','risk'].filter(k=>i[k]).map(k=>({heal:'Healing',food:'Food',water:'Water',repair:'Repair',cleanse:'Rad removal',shield:'Rad protection',buff:'Boost',risk:'Risk'})[k]+' '+i[k]).join(' · '))
  modal(id,'<div class="itemDetail" data-item="'+esc(id)+'">'+pip.detail(p,id)+line(i.group,'× '+p.stock[id])+line('Weight',Math.round(i.weight*p.stock[id]*10)/10+' lb'+(p.stock[id]>1?' · '+i.weight+' each':''))+detail+buttons.join('')+(modRows?'<details class="fittings"><summary>Weapon & armor mods</summary>'+modRows+'</details>':'')+'</div>','')
 }
 function valley(g){
  const {artifact,trader:m,road}=g.life||{},w=g.world
  const encounter=road?group('On the road',note(road.prompt)+road.options.map((x,i)=>btn('roadChoice',x,i)).join('')+note('Or describe your own plan in Game.')):''
  const find=artifact?group('Local record',artifact.body?line(artifact.title,'Recovered')+note(artifact.body):btn('readFind','Read · '+artifact.title)):''
  const route=m?group('Kit Bell · Caravan',line(places[m.place].name,(m.leaves-w.hour)+'h until departure')+(m.place===w.place?line('Caravan',m.stock.Caps+' caps')+line('Your pack',(self().stock.Caps||0)+' caps')+Object.entries(m.stock).filter(([id])=>id!=='Caps').map(([id,n])=>btn('caravanBuy',id+' × '+n+' · '+price(m,id,0,true)+' caps each',id)).join('')+btn('caravanSell','Sell to Kit'):note('Kit trades for twelve hours at each stop. Check Radio for the next stop.'))):''
  return encounter+find+(route?'<details class="gearFold"><summary>Caravan · '+esc(places[m.place].name)+'</summary>'+route+'</details>':'')
 }
 function personal(g){
  const {situation:s,path,decisions}=g.field||{},p=self()
  const lead=p.origin==='Brotherhood of Steel'?'I check for Brotherhood markings and consider what I should report to my superior.':p.origin==='Survivor'?'I look for trail signs my family would recognize and check who has been through here.':'I look for a clue tied to my past and explain how I recognize it.'
  const notes=(path||[]).slice().reverse().map(x=>line('Round '+x.round,p.name)+note(x.text)).join('')
  const scene=s?group('In the scene',[['Seat1','Seat1'],['Seat2','Seat2'],['nearby','Within reach'],['hazard','Danger']].map(([k,title])=>s[k]?line(title,s[k]):'').join('')||note(s.latest)):''
  return scene+group('Your story · '+p.name,note(p.background||p.origin)+notes+btn('personal','Explore your background',lead)+note('Opens a draft in Game. Edit it to fit your story.'))+
   ((decisions||[]).length?group('Choices that mattered',decisions.slice().reverse().map(x=>line(x.location,'Round '+x.round)+note(x.text)).join('')):'')
 }
 function mapHold(g){
  return g.enemy?'Finish combat first.':g.pending?'Resolve the current roll first.':g.turn.submitted.length?'Finish the current turn first.':''
 }
 function map(){
  const {g}=current(),w=g.world,c=calendar(w),id=w.place,here=places[id],town=w.towns[id],v=g.wrist?.valley
  const hold=mapHold(g)
  const top=header('Day '+c.day+'  /  '+c.date+' · '+c.time+' · '+w.weather,here.name)+sections('mapTab',mapTabs,mapTab,'Map views')
  if(mapTab==='Travel'){
   const roads=Object.entries(here.links).filter(([k])=>w.discovered.includes(k)).sort((a,b)=>a[1]-b[1]).map(([k,h])=>
    '<button type="button" class="roadLink" data-cmd="travel" data-key="'+esc(k)+'"><strong>'+esc(places[k].name)+'</strong><span>'+h+'h</span><small>'+danger(w,k)+'% risk</small></button>').join('')
   return top+'<div class="panels"><div class="routeArt">'+mapArt(w,!!v)+
    (v?'<div class="mapCaption"><span>'+(w.waypoint?'◆ '+esc(places[w.waypoint].name):'Tap a marker to plan')+'</span>'+btn('wRoad','Route planner')+'</div>':'')+
    '</div><div>'+(g.motor?.vehicles.length?btn('motorOpen','Motor pool ›','pool','motorLink'):'')+group('Direct routes',roads||note('No connecting roads discovered yet.'))+note(hold?'Preview only. '+hold:'Both players travel together. Check the route before confirming.')+'</div></div>'
  }
  if(mapTab==='Towns'){
   const alerts=v?.alerts.length
   const known=v?.towns.filter(t=>w.discovered.includes(t.id)).map(t=>{
    const name=places[t.id].name
    const built=g.news?.works.find(x=>x.id===t.id)
    return '<button type="button" data-cmd="wGo" data-key="'+esc(t.id)+'" class="roadLink"><strong>'+esc(name)+'</strong><span>'+t.population+' residents'+(built?' · '+esc(built.name):'')+'</span><small>'+(id===t.id?'Here':'Route')+'</small></button>'
   }).join('')
   return top+yard.links()+(v?group('Known settlements',(known||'')+btn('wTown','Settlement network'+(alerts?' · '+alerts+' alerts':''))):'')+
    '<div class="panels"><div>'+(town?settlement(w,town):'')+
    '</div><div>'+group('Travellers',companions(w))+'</div></div>'
  }
  const searched=w.searched[id]===c.day,diff=Math.min(3,sites[id].degree+(w.exhaustion?.[id]||0))
  const actions='<div class="areaActions">'+btn('scavenge',searched?'Searched today':'Search · '+sites[id].scale+' min · D'+diff,'','',searched||hold)+btn('wait','Wait · 1h','','',hold)+(town?btn('rest','Rest · 8h','','',hold):'')+'</div>'+ (hold?'<p class="mapHold">'+esc(hold)+'</p>':'')
  const caption='<div class="mapCaption"><span>Territory · '+esc(controlOf(w,id))+'</span>'+btn('wMap','Field map')+'</div>'
  return top+'<div class="localView">'+landscape(w)+caption+actions+'</div><div class="panels localNotes"><div>'+
   group('Location',note(here.description)+note('Search results go to shared loot. Wait and rest advance time for both players.')+btn('modeLoot','Open shared loot'))+
   files.nearby(g)+'</div><div>'+valley(g)+'</div></div>'
 }
 function settlement(w,t){
  const {g}=current(),p=self(),f=w.factions[t.faction]
  let body=line(t.faction,t.population+' residents')+line('Reputation',f.rep)+btn('supply','Donate water & mutfruit')
  if(t.condition)body+=line('Condition',t.condition)
  if(w.place!=='home'&&t.population<=2)return group('Settlement',body+note('Bring purified water and mutfruit to reopen the market.'))
  if(w.place==='home'){
   body+=note('Use shared loot for construction. Move materials from your pack first.')
   for(const [name,x] of Object.entries(projects)){
    const built=w.upgrades.includes(name)
    body+='<div class="craft">'+line(name,built?'Built':'2h')+note(x.benefit)+(built?'':note(needsLabel(x.cost))+btn('build','Build',name,'',!needsMet({stock:g.loot},x.cost)))+'</div>'
   }
  }else{
   body+=line('Market',t.stock.Caps+' caps')+line('Your pack',(p.stock.Caps||0)+' caps')
   for(const [item,n] of Object.entries(t.stock))if(item!=='Caps')body+=btn('buy',item+' × '+n+' · '+price(t,item,f.rep,true)+' caps each',item)
   body+=btn('sell','Sell from pack')
  }
  return group(w.place==='home'?'Shared home':'Settlement',body)
 }
 function companions(w){
  const ally=current().g.fieldRecords.ally
  let out=ally?line(ally.name,ally.hp+'/'+ally.maxHP+' HP · '+ally.wounds+' injuries')+note(ally.weapon+' · '+ally.ammo+' rounds')+btn('supportAlly','Give up to 6 × '+ally.ammoType,'ammo')+(ally.hp<ally.maxHP?btn('supportAlly','Use Stimpak on '+ally.name,'heal'):''):''
  if(ally)out+=note(ally.name==='Moss'?'Marksman · +2 target on attacks':'Protector · +2 target on covering fire')+note('Covering fire spends one round to make the next enemy attack harder on a hit.')+['attack','guard','reserve'].map((id,i)=>btn('orderAlly',['Fire at will','Cover the party','Hold fire'][i],id,id===(ally.order||'attack')?'lit':'',!ally.hp)).join('')
  if(w.companion)out+=btn('dismiss','Leave '+w.companion+' here')
  for(const [name,npc] of Object.entries(w.people)){
   if(npc.dead||npc.place!==w.place||name==='Rusk'&&!npc.visits)continue
   out+='<div class="contact">'+mug(name)+'<div><b>'+name+'</b>'+note(npc.role)+'</div></div>'
   if(npc.departure)out+=note(npc.departure)
   else if(!w.companion&&name!=='Rusk')out+=btn('recruit','Invite '+name,name)
  }
  return out||note('No familiar faces nearby.')
 }
 // Keep the directory separate from record contents. Filtering never reads a private clue.
 let findData='',findItem='',indexTop=0
 const searchBox=(id,label,value)=>'<div class="findBox"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg><input type="search" id="'+id+'" aria-label="'+label+'" placeholder="'+label+'" autocomplete="off" maxlength="70" value="'+esc(value)+'"></div>'
 const dataTabs=['World','GM','Table','History'],mapTabs=['Local','Travel','Towns']
 let dataTab='World',mapTab='Local',mapPlace='',toolsOpen=false
 const sections=(cmd,names,selected,label)=>'<nav class="packModes sectionNav" aria-label="'+label+'">'+names.map(k=>'<button type="button" data-cmd="'+cmd+'" data-key="'+k+'" aria-pressed="'+(selected===k)+'">'+k+'</button>').join('')+'</nav>'
 function directory(g,state){
  const count=g.casebook.quests.filter(q=>['lead','active'].includes(q.status)).length
  const link=(cmd,text,icon,detail,key='',alias='',badge='')=>{
   const match=[text,key,detail,alias].join(' ').toLowerCase()
   return '<button type="button" data-cmd="'+cmd+'" data-key="'+key+'" data-match="'+esc(match)+'"><svg aria-hidden="true"><use href="#'+icon+'"/></svg><span>'+esc(text)+'<small>'+esc(detail)+'</small></span>'+(badge?'<b>'+esc(badge)+'</b>':'')+'</button>'
  }
  const file=(k,text,icon,detail,alias,badge)=>link('records',text,icon,detail,k,alias,badge)
  const set=(tab,title,rows)=>'<section class="dirBlock" data-section="'+tab+'"><h3>'+title+'</h3><div>'+rows+'</div></section>'
  return header(g.table.name,'Data')+sections('dataTab',dataTabs,dataTab,'Data sections')+searchBox('findData','Search all menus',findData)+'<div class="directory">'+
   set('World','Adventure',(g.bus?file('Dispatch',g.bus.title,'radio',g.bus.vote?'Decision pending':g.bus.chapter,'main story bus epilogue',g.bus.vote?'!':''):'')+file('Quests','Quests','target','Objectives and leads','promises jobs',count)+file('People','People','team','Contacts and companions','relationships residents')+
    link('journal','Journal','book','Private clues and rulebook search','','notes rules history')+link('recap','Recap','radio','Catch up on the last session','','previously')+
    file('Field','Field notes','map','Sites, hazards and evidence','bounties containers')+(!g.adventure?file('Factions','Factions','bolt','Reputation and truces','war'):'')+
    file('Radio','Radio','radio','Broadcasts and rumors')+file('Archive','Archive','book',g.courtesy?.read?'W-17 · Record nearby':'Recovered holotapes and records','terminals courtesy line'))+
   set('GM','Game master',(g.gmDesk?link('storyDesk','GM desk','radio','Story style and campaign direction','','history search consequences epilogue ending memory witnesses promises positions'):'')+
    link('correctGM','Correct GM','target','Flag a mistake in a scene','','ruling repair fix')+link('receipts','Rules & changes','book','Check automatic tracking','','receipts')+link('gmReport','GM status','pulse','Qwen activity and errors','','retry'))+
   set('Table','Table & settings',link('profiles','Table & players','team','Profiles, avatars and rules','','accounts and tables')+link('vault',state.admin?'Campaigns & saves':'Campaigns','map','Switch the shared adventure','','saves')+link('audio','Voice & ambience','radio','Narration, microphone and sound','','audio music speech read illustrations hands free')+
    link('phone','Phone & alerts','person','Partner notifications and setup')+link('wRadio','Playback & effects','bolt','Recordings, dice and vibration','','radio settings puzzle')+
    (state.admin?link('settings','GM settings','target','Configure your table')+link('tv','TV mode','radio','Open the shared display') :''))+
   set('History','History',link('sessions','Session log','book','Previous sessions')+file('Story','My story','person','Background and decisions')+link('wPeople','My history','team','Relationships and promises')+link('wShelf','Collection','pack','Magazines and bobbleheads'))+
   '</div><div role="status" class="hint emptySearch" hidden>No menu matches.'+btn('clearData','Clear search')+'</div>'
 }
 function applySearch(){
  if($('findSupply'))return filterSupply()
  if($('findFile'))return filterFiles()
  const directory=$('findData'),box=directory||$('findItem')
  if(!box)return
  const query=box.value.trim().toLowerCase()
  let matches=0
  for(const row of root.querySelectorAll(directory?'[data-match]':'.stockList .itemRow')){
   row.hidden=!(directory?row.dataset.match:row.dataset.key.toLowerCase()).includes(query)
   if(!row.hidden)matches++
  }
  if(directory){
   for(const block of root.querySelectorAll('.dirBlock'))block.hidden=query?!block.querySelector('button:not([hidden])'):block.dataset.section!==dataTab
   root.querySelector('.directory').classList.toggle('searching',!!query)
   for(const button of root.querySelectorAll('[data-cmd=dataTab]'))button.setAttribute('aria-pressed',String(!query&&button.dataset.key===dataTab))
  }
  root.querySelector('.emptySearch').hidden=matches>0||!query
 }
 function radioPage(g){
  const reports=local.radio(g),rumors=g.fieldRecords.rumors
  const localNews=reports+(rumors.length?group('Local rumors',rumors.map(x=>note(x.text)).join('')):'')
  const feed=onAir(g.sessions?.find(c=>c.bulletin),esc)+g.world.radio.map(b=>{
   const when=calendar(b)
   return '<article class="fmNews"><div><strong>'+esc(b.source)+'</strong><small>Day '+when.day+' · '+when.time+'</small></div>'+note(b.text)+'</article>'
  }).join('')
  return pip.station(g)+'<nav class="packModes radioTabs" aria-label="Radio channels">'+['Broadcasts','Local'].map(k=>'<button type="button" data-cmd="tune" data-key="'+k+'" aria-pressed="'+(radioTab===k)+'">'+k+'</button>').join('')+'</nav>'+
   (radioTab==='Local'?localNews||note('No local rumors or road reports yet.'):feed||note('No broadcasts yet. Check back after your next scene.'))
 }
 let radioTab='Broadcasts'
 function courtesy(g,state){
  const c=g.courtesy
  if(!c)return ''
  const locked=!!(state.busy||g.turn.retry||g.turn.submitted.length||g.enemy||g.pending||Object.keys(g.offers).length||!g.players[state.who].hp)
  const title='<div class="lineTitle"><span>W-17 &nbsp; / &nbsp; OPTIONAL</span><strong>'+c.found.length+' / 4</strong></div>'
  const marks='<div class="lineGauge" aria-hidden="true">'+[0,1,2,3].map(i=>'<i class="'+(i<c.found.length?'lit':'')+'"></i>').join('')+'</div>'
  const evidence=c.found.slice().reverse().map(x=>'<details><summary>'+esc(x.title)+'</summary>'+note(x.site+' · '+x.who+' · R'+x.round)+note(x.text)+'</details>').join('')
  const mine=c.votes?.[state.who],labels={clinic:'Clinic',pump:'Pump alarm'}
  const votes=c.options?line('Circuit',places[c.here].name)+['Seat1','Seat2'].map(k=>line(k,labels[c.votes[k]]||'Undecided')).join('')+
   c.options.map(x=>btn('lineVote',x.label,x.key,mine===x.key?'prime':'',locked||mine===x.key)).join('')+
   (mine?btn('lineVote','Withdraw preference','withdraw','',locked):''):''
  return '<section class="unit lineFile">'+title+'<h2>'+esc(c.name)+'</h2>'+marks+
   (!c.found.length?note('Four scraps of an emergency phone network. One call still on hold.'):'')+
   (c.read?line('Here',places[c.here].name)+btn('lineRead',c.read,c.here,'prime',locked):'')+
   (locked&&(c.read||c.options)?note('Finish the turn or trade to continue.'): '')+
   note(c.next)+votes+(c.news?note(c.news):'')+(c.detail?note(c.detail):'')+evidence+'</section>'
 }
 function data(){
  const {g,state}=current(),w=g.world
  if(dataMode==='Log')return directory(g,state)
  let body=''
  if(dataMode==='Dispatch'&&g.bus){
   body=schedule(g,state,esc)
  }else if(dataMode==='Story'){
   const records=new Map(g.records.map(r=>[r.type+' '+r.name.toLowerCase(),r]))
   body=personal(g)+group('Decisions & consequences',[...records.values()].filter(r=>!['NPC','Quest','Promise'].includes(r.type)).reverse().map(r=>line(r.type,r.name)+note(r.text)).join('')||note('Public decisions will appear here.'))
  }else if(dataMode==='Field'){
   const f=g.fieldRecords
   const render=x=>'<details class="fieldEntry"><summary>'+esc(x.name)+' <small>'+esc(x.status)+'</small></summary>'+note([x.location,x.room,'R'+x.round].filter(Boolean).join(' · '))+
    (x.contents||[]).map(c=>line(c.item,c.qty+' seen')).join('')+(x.held?line('Held by',x.held.join(' & ')||'No recorded holder')+note('First found · '+x.first):'')+note(x.quote)+x.past.slice().reverse().map(note).join('')+'</details>'
   body=group('Hazards',(g.hazards||[]).map(h=>line(h.name,h.cleared?'Cleared':h.type)+note(h.quote)).join('')||note('No confirmed hazards here.'))+group('Sites & containers',note(f.here+' · '+calendar(w).time)+(f.sites.map(render).join('')||note('Confirmed searches and changes will appear here.')))+
    group('Physical evidence',f.evidence.map(render).join('')||note('No shared evidence recorded.'))+
    group('People in the field',f.people.map(render).join('')||note('No changes recorded.'))+
    group('Witnesses & bounties',line('Seat1',f.bounty.Seat1+' caps')+line('Seat2',f.bounty.Seat2+' caps')+f.incidents.map(x=>note(x.quote)+line(x.witness,x.settled?'Settled':x.bounty+' caps')+(x.item?note(x.item+' · '+(x.held.join(', ')||'No longer carried')):'')).join('')+(!g.adventure&&f.incidents.some(x=>!x.settled&&x.seat===state.who&&x.faction===w.towns[w.place]?.faction&&x.bounty)?btn('settleBounty','Clear local bounty'):''))
  }else if(dataMode==='Quests'||dataMode==='People'){
   body=filePage(g,state)
   if(fileId)return body
   if(dataMode==='Quests'&&g.bus)body=btn('records','Last Bus Out · '+g.bus.chapter,'Dispatch','busShortcut')+body
  }else if(dataMode==='Factions'){
   body=local.politics(g,state.who)+(w.treaties?.length?group('Alliances & conflicts',w.treaties.slice(-8).reverse().map(t=>line(t.pair,t.stance)+note(t.quote)).join('')):'')+(w.standing?.length?group('Recent changes',w.standing.slice(-5).reverse().map(t=>line(t.name,'R'+t.round+' · '+t.rep)+note(t.quote)).join('')):'')+Object.entries(w.factions).map(([k,f])=>group(k,line('Reputation',f.rep+(f.rep<=-3?' · Hostile':f.rep>=3?' · Allied':''))+line('Territory',w.discovered.filter(id=>controlOf(w,id)===k).map(id=>places[id].name).join(', ')||'None known')+note(f.objective)+'<progress aria-label="Objective progress" value="'+f.progress+'" max="5"></progress>')).join('')
  }else if(dataMode==='Archive')body=courtesy(g,state)+group('Recovered records',g.collection.map(x=>'<details><summary>'+esc(x.name)+' · '+(x.round?'R'+x.round:esc(x.kind))+'</summary>'+note(x.body)+'</details>').join('')||note('Read notes, holotapes and terminals to collect their public entries.'))
  else body=radioPage(g)
  return '<div class="recordsHead'+(dataMode==='Dispatch'?' dispatchHead':'')+'">'+btn('records','‹ Data','Log')+'<h2>'+esc(({Field:'Field notes',Story:'My story',Dispatch:'Last Bus Out'})[dataMode]||dataMode)+'</h2>'+(dataMode==='Radio'?btn('wStop','Stop voice','','fmStop'):'')+'</div>'+body
 }
 function winterPanel(){
  const {g}=current(),w=winterState(g)
  const status=Object.entries(g.players).map(([id,t])=>{
   const test=coldTest(t),c=t.cold||{}
   return line(t.name,Math.ceil(test.seconds/60)+' min · '+(coat(t)?'Warm layers':'Light layers'))+
    (test.seconds>=3600?note('END + Survival D'+test.diff+' · On failure +'+test.loss+' fatigue'+(test.why?' · '+test.why:'')):'')+
    (burden(t)?note('Cold fatigue · '+(c.ordinary||0)+' needs 6h warm rest · '+(c.locked||0)+' needs 24h · '+Math.floor((c.recovery||0)/3600)+'h rested'):'')
  }).join('')
  return group('Winter survival',line(w.weather+' · '+w.severity,warm(w)?'Warm shelter':w.place)+status+
    btn('winter','Weather & clothing','weather')+btn('winter','Navigate','travel','prime',!!w.camp)+
    (w.camp?note('Camp tier '+w.camp.tier+' · '+w.camp.features.join(' · '))+btn('winter','Pack up · 1h','pack'):btn('winter','Make camp','build'))+
    btn('winter','Rest in warmth','rest','',!warm(w))+
    (!warm(w)?note('For warm rest, find a heated building or build a camp with shelter and fire.'):'')+
    (w.journey?line(w.journey.arrived?'Arrived':'Lost en route',w.journey.destination+' · '+w.journey.hours+'h'):'')+
    '<details><summary>Exposure & hazards</summary>'+note('After a full hour outside, cold checks happen automatically at the end of a scene or travel leg. Only roll here if the group ends its exposure early.')+btn('winter','Resolve current exposure','exposure','',!Object.values(g.players).some(t=>coldTest(t).loss))+btn('winter','Resolve a hazard on me','hazard')+'</details>')
 }
 function winterControl(task){
  const {g}=current(),w=winterState(g),p=self()
  const save=data=>guarded('winter',{task,...data})
  const tick=(key,label,on=false)=>'<label><input type="checkbox" name="'+key+'" '+(on?'checked':'')+'> '+esc(label)+'</label>'
  if(task==='shield'||task==='reroll'){
   const shield=task==='shield',on=shield?p.shieldAlly:p.autoHazard!==false
   return modal(shield?'Rad Sponge':'Protect or Destroy',note(shield?'Intercept the next nearby radiation exposure for your partner, once per scene. Your own radiation resistance applies.':'Automatically reroll the first failed winter hazard or cold test each scene. The second result stands.'),on?'Disable':'Enable',()=>save({enabled:!on}))
  }
  if(task==='weather')return modal('Weather & clothing',note('Match the shared scene. Clothing applies only to '+p.name+'. A camp adds its own shelter and heat.')+
   pick('place','Party location',shelters,w.place)+pick('weather','Conditions',conditions,w.weather)+pick('severity','Severity · 1 mild to 3 severe',[1,2,3],w.severity)+pick('terrain','Extra AP per combat move',[0,1,2,3],w.terrain)+tick('layers','I am wearing warm layers',coat(p))+note('Snow costs 1 AP, rubble 2 and deep drifts 3. Cold exposure is timed in game hours.'),'Update conditions',d=>save({...d,terrain:+d.terrain,severity:+d.severity,layers:!!d.layers}))
  if(task==='rest')return modal('Warm rest',pick('hours','Hours together',[6,8,24],8)+note('6h clears ordinary cold fatigue. 8h allows full sleep. A cold complication requires 24h. Food and water clocks continue.'),'Rest together',d=>save({hours:+d.hours}))
  if(task==='travel'){
   modal('Navigate the wastes',note(p.name+' leads · END + Survival. Record one leg here. Dustwave handles time, hunger, thirst and cold for both players.')+field('destination','Destination','','text',60)+field('hours','Normal travel hours · 1–24',12,'number',24)+
    note('Add 1 difficulty per missing advantage. Look for a road, familiar ground, friendly control, directions and an easy path around obstacles.')+pick('difficulty','Base difficulty',[0,1,2,3,4,5],3)+pick('pace','Travel pace',paces,'Normal')+note('Cautious doubles time, −2 D and no complications. Normal −1 D, complications on 19–20. Hurried halves time, complications on 17–20.')+
    pick('plan','Clever plan · −1 D per 2 AP',Array.from({length:Math.floor(g.ap/2)+1},(_,i)=>i),0)+tick('assist','My partner assists with Survival')+'<div class="gold" id="winterQuote"></div>','Roll navigation',d=>save({...d,hours:+d.hours,difficulty:+d.difficulty,plan:+d.plan,assist:!!d.assist}))
   const f=$('modal').elements,preview=()=>{
    const pace=paces.indexOf(f.pace.value),hours=Number(f.hours.value)*[2,1,.5][pace]
    const diff=Math.max(0,Number(f.difficulty.value)+pace-2-Number(f.plan.value))+(w.weather==='Flash freeze'?w.severity:0)
    $('winterQuote').textContent=hours+'h · END + Survival D'+diff+' · '+(2*Number(f.plan.value))+' AP'
   }
   $('body').oninput=preview;preview();return
  }
  if(task==='build'){
   const available=materials.map(id=>(g.loot[id]||0)+(p.stock[id]||0))
   const tiers=costs.slice(1).map(([c,u,r],i)=>'Tier '+(i+1)+' · D'+(i?i+1:0)+' · '+c+' common'+(u?', '+u+' uncommon':'')+(r?', '+r+' rare':''))
   modal('Make camp',note('One hour · shared loot first, then your pack. Available scrap · '+available[0]+' common, '+available[1]+' uncommon, '+available[2]+' rare.')+pick('tier','Camp tier',tiers,tiers[1])+pick('skill','Group INT test',['Repair','Survival','Science'],'Survival')+pick('extra','Extra dice · 0 / 1 / 3 / 6 AP',[0,1,2,3],0)+pick('spend','Ideal campsite · 1 AP per −1 D',[0,1,2,3,4,5],0)+pick('bonus','Extra features · 3 AP each',[0,1,2],0)+note('Party AP · '+g.ap+'. Choose in priority order. Failure drops two tiers, minimum one. A warm shelter needs both fire and shelter.')+'<div id="campFeatures"></div>','Build together',d=>save({tier:tiers.indexOf(d.tier)+1,skill:d.skill,bonus:+d.bonus,extra:+d.extra,spend:+d.spend,features:Object.entries(d).filter(([k])=>k.startsWith('feature')).map(([,v])=>v)}))
   const f=$('modal').elements
   const update=()=>{
    const n=f.tier.selectedIndex+1+Number(f.bonus.value)
    $('campFeatures').innerHTML=Array.from({length:n},(_,i)=>pick('feature'+i,'Feature '+(i+1),features,f['feature'+i]?.value||features[i])).join('')
   }
   f.tier.onchange=f.bonus.onchange=update;update();return
  }
  if(task==='hazard')return modal('Resolve hazard',note('Only apply a hazard that just affected your character and has not already been resolved. This can cause injuries.')+pick('hazard','Hazard',['Icicles','Irradiated snow','Snowslide','Poisonous plants']),'Roll damage',save)
  if(task==='pack')return modal('Pack up camp?',note('Spend one hour and return half the materials for the finished tier, rounded up, to shared loot.'),'Pack up',()=>save({}))
  if(task==='exposure')return modal('End exposure?',note('Roll for both exposed characters now. This clears the recorded interval so it cannot be charged twice.'),'Check exposure',()=>save({}))
 }
 let busStamp=''
 function draw(reset=false){
  if(page==='game')return
  if(page==='data'&&dataMode==='Dispatch'){
   const b=current().g.bus
   if(!b)dataMode='Log'
   const next=b?[b.chapter,b.vote?.id,b.personal?.title,b.jobs?.length,b.here].join('/'):''
   if(next!==busStamp)reset=true
   busStamp=next
  }
  const location=current().g.world.place
  if(page==='map'&&mapPlace!==location){mapPlace=location;mapTab='Local';reset=true}
  const top=root.scrollTop,focus=root.querySelector('#findData:focus,#findItem:focus,#findSupply:focus,#findFile:focus')
  const caret=focus&&[focus.selectionStart,focus.selectionEnd]
  const opened=reset?[]:[...root.querySelectorAll('details[open]')].map(el=>el.querySelector('summary')?.textContent)
  const a=current().g.adventure
  if(a&&dataMode==='Factions')dataMode='Log'
  root.innerHTML=page==='map'&&a?header(a.book+' / ACT '+a.act+' / '+a.chapter+' OF '+a.count,a.title)+group(a.done?'Complete':'Current objective',note(a.goal)+line('Local time',calendar(current().g.world).time)+(a.id==='winter'?'':btn('rest','Rest · 8h'))+(a.lesson?'<button type="button" data-do="lesson131">'+esc(a.done?'Graduation recap':a.lesson.proposer?'Review '+a.lesson.proposer+'’s request':'Lesson '+a.chapter+' · '+a.lesson.topic)+'</button>':current().state.admin&&a.canClose?btn('closeChapter','Mark objective resolved'):''))+(a.id==='winter'?winterPanel():'')+(a.routes?.length?group('Routes',a.routes.map(r=>btn('winterRoute',r.label,r.id)).join('')+note('Choose together. Local jobs may require a contact or standing. You can return without completing a job.')):'')+(a.journal?.ending.length?group('Final transmission',a.journal.ending.map(([title,body])=>line(title,'◆')+note(body)).join('')):'')+(a.journal?.notes.length?group('Field journal',a.journal.notes.slice().reverse().map(n=>'<details><summary>'+esc(n.title)+' · '+n.visits+' visit'+(n.visits===1?'':'s')+'</summary>'+n.notes.map(x=>note('R'+x.round+' · '+x.text)).join('')+'</details>').join('')+Object.entries(a.journal.standing).map(([k,v])=>line(k,'Standing '+v)).join('')):'')+group('Trail so far',a.visited.map((name,i)=>line('Scene '+(i+1),name)+(a.outcomes||[]).filter(o=>o.index===i).map(o=>note(o.evidence)).join('')).join('')+note('Describe your route in Game. Travel follows this adventure.'))+(a.receipts.length?group('Rewards',a.receipts.map(r=>line(r.label,r.details)+note(r.source)).join('')):''):page==='wizard'?wizard():page==='stats'?stats():page==='items'?items():page==='data'?data():map()
  if(page==='map'&&(a||mapTab==='Local')){
   const {g,state}=current(),m=g.interior
   const floor=m&&(g.space||m.rooms.length||m.objects.length||m.bodies.length)?floorPanel(g,esc):''
   const survey=g.survey?.nodes.length?'<details class="legacy82"><summary>Local survey · observation log</summary>'+surveyHTML(g,esc)+'</details>':''
   const field=g.kit?'<div class="dial120"><nav><button type="button" data-do="kit120">Needs</button>'+(a?.lesson?'':'<button type="button" data-do="camp120">Camp</button>')+(g.minute?'<button type="button" data-do="case120">Case file</button>':'')+'</nav></div>':''
   const nearby=field+(g.bus?.started?'<button type="button" class="busShortcut" data-do="openBus130">Last Bus Out · '+esc(g.bus.chapter)+'</button>':'')+boardHTML(g,state.who,esc)+salvageHTML(g,esc)+floor+survey
   const target=a?root.querySelector('.unit'):root.querySelector('.mapHold')||root.querySelector('.areaActions')
   target?.insertAdjacentHTML('afterend',nearby)
  }
  if(page==='map'&&a)root.querySelector('.screenTitle')?.insertAdjacentHTML('afterend',pip.dock(page))
  root.dataset.screen=page
  if(page!=='stats')root.insertAdjacentHTML('afterbegin',band(page))
  applySearch()
  if(page==='data'&&dataMode==='Radio')api.audio.refreshStatus()
  if(!reset){
   for(const el of root.querySelectorAll('details'))if(opened.includes(el.querySelector('summary')?.textContent))el.open=true
   const field=focus&&$(focus.id)
   if(field){field.focus({preventScroll:true});field.setSelectionRange(...caret)}
  }
  root.scrollTop=reset?0:top
 }
 function navigate(next){

  page=next
  document.body.classList.toggle('deviceOpen',page!=='game')
  root.hidden=page==='game'
  for(const el of deck.children){
   if(el.dataset.page===(page==='wizard'?'stats':page))el.setAttribute('aria-current','page')
   else el.removeAttribute('aria-current')
  }
  if(page==='game'){root.replaceChildren();api.showParty(false);return}
  draw(true)
 }
 function refresh(){
  const {g,state}=current()
  deck.querySelector('[data-page=stats]').classList.toggle('ping',self().advances>0)
  deck.querySelector('[data-page=items]').classList.toggle('ping',Object.keys(g.offers).some(s=>s!==state.who))
  if(page!=='wizard')draw()
 }
 root.addEventListener('keydown',ev=>{
  if(ev.target.matches('.atlas [data-cmd=wGo]')&&['Enter',' '].includes(ev.key)){
   ev.preventDefault()
   command('wGo',ev.target.dataset.key).catch(e=>toast(e.message))
  }
 })
 root.addEventListener('input',ev=>{
  if(ev.target.id==='findFile'){fileQuery=ev.target.value;filterFiles()}
  if(ev.target.id==='findData'){findData=ev.target.value;applySearch()}
  if(ev.target.id==='findSupply'){supplyQueries[supplyKey()]=ev.target.value;filterSupply()}
  if(ev.target.id==='findItem'){findItem=ev.target.value;applySearch()}
  if(page==='wizard'&&['name','background','trinket'].includes(ev.target.name))draft[ev.target.name]=ev.target.value
 })
 root.addEventListener('change',ev=>{
  if(ev.target.id==='pickGroup'){filter=ev.target.value;draw();$('pickGroup').focus({preventScroll:true});return}
  if(page!=='wizard'||ev.target.tagName!=='SELECT')return
  const {name,value}=ev.target
  if(name==='origin')suggest(style||'Scout',value)
  if(name==='gender')draft.gender=value
  if(name==='pack')draft.pack=value
  if(name.startsWith('pick:'))draft.picks[name.slice(5)]=value
  if(name.startsWith('gift')){
   const i=+name.at(-1)
   if(draft.gifts[1-i]===value){toast('Choose a different attribute.');return draw()}
   draft[draft.gifts[i]]--;draft[value]++;draft.gifts[i]=value
  }
  draw()
 })
 function wizardCmd(cmd,k){
  const d=draft,{state}=current()
  if(cmd==='prev'){if(!step)return navigate('stats');step--;return draw(true)}
  if(cmd==='next'){
   const error=validGroup(d,step,state.skills,perks)
   if(error)return toast(error)
   if(step===5){
    const prior=self().name
    return modal('Replace '+prior+'?',note('Start '+d.name+' at level 1. You can restore '+prior+' in Stats → Manage.'),'Confirm creation',async()=>{
     if(!await guarded('create',{confirm:prior,draft:d}))return false
     draft=null;statView='Overview';navigate('stats');return true
    })
   }
   step++;return draw(true)
  }
  if(cmd==='style'){suggest(k);return draw()}
  if(cmd==='trait'){
   const remove=d.traits.includes(k)
   if(!remove&&d.traits.length===2)return toast('Remove a trait first.')
   if(k==='Gifted')for(const a of d.gifts)d[a]+=remove?-1:1
   d.traits=remove?d.traits.filter(x=>x!==k):[...d.traits,k]
   if(k==='Educated'&&!remove&&d.tags.length===3){
    const extra=Object.keys(state.skills).find(s=>!d.tags.includes(s)&&d.ranks[s]<=1)
    if(extra){d.tags.push(extra);d.ranks[extra]+=2}
   }
   if(k==='Educated'&&remove&&d.tags.length===4)d.ranks[d.tags.pop()]-=2
   d.perks=[]
  }
  if(cmd.startsWith('attr')){d[k]+=cmd==='attrUp'?1:-1;style='';d.perks=[]}
  if(cmd.startsWith('rank'))d.ranks[k]+=cmd==='rankUp'?1:-1
  if(cmd==='tag'){
   if(d.tags.includes(k)){d.tags=d.tags.filter(s=>s!==k);d.ranks[k]-=2}
   else{
    if(d.tags.length>=buildSpec(d).tags)return toast('Untag another skill first.')
    d.tags.push(k);d.ranks[k]=Math.min(3,d.ranks[k]+2)
   }
  }
  if(cmd==='randomTrinket')d.trinket=trinkets[Math.floor(Math.random()*trinkets.length)]
  if(cmd==='pickPerk'){
   const perk=perks.find(p=>p.name===k),chosen=d.perks.includes(k)
   return modal(k,note(perk.req+' · Core p. '+perk.page)+note(perk.description),chosen?'Remove perk':'Choose perk',()=>{
    if(!chosen&&d.perks.length>=buildSpec(d).perks)d.perks.pop()
    d.perks=chosen?d.perks.filter(x=>x!==k):[...d.perks,k];draw();return true
   })
  }
  draw()
 }
 async function command(cmd,k){
  if(/^yard[A-Z]/.test(cmd))return yard.command(cmd,k)
  if(/^motor[A-Z]/.test(cmd))return motors.command(cmd,k)
  if(/^folk[A-Z]/.test(cmd))return local.command(cmd,k)
  if(/^(?:site|audit)[A-Z]/.test(cmd))return explore(cmd,k)
  if(/^story[A-Z]/.test(cmd))return storyCommand(cmd,k)
  if(/^w[A-Z]/.test(cmd))return pip.command(cmd,k)
  const {g,state}=current(),p=self()
  if(cmd==='lineRead'||cmd==='lineVote'){
   const c=g.courtesy,base={tableId:g.table.id,roundId:g.turn.id,place:c?.here}
   if(cmd==='lineRead'&&c?.read&&k===c.here)return modal(c.read+'?',note('Share this record with both players. No time or supplies spent.'),'File record',()=>guarded('line17',{...base,op:'read'}))
   if(k==='withdraw'&&c?.votes?.[state.who])return modal('Withdraw preference?',note('The circuit stays undecided.'),'Withdraw',()=>guarded('line17',{...base,op:'vote',key:k}))
   const x=c?.options?.find(x=>x.key===k)
   if(!x)return toast('Reopen the Archive.')
   const agrees=c.votes[state.who==='Seat1'?'Seat2':'Seat1']===k
   return modal(x.label+'?',note(agrees?'This matches your partner and locks in the decision.':'Your preference is public. You can withdraw until both players agree.')+note('Once you agree, the next two resolved rounds lead to a radio report and a change in standing.')+line(x.up,'+1')+line(x.down,'−1'),agrees?'Connect line':'Set preference',()=>guarded('line17',{...base,op:'vote',key:k}))
  }
  if(cmd==='survey')return inspectSite(api,Number(k),()=>navigate('game'))
  if(['gmReport','correctGM','receipts'].includes(cmd))return gmTools(cmd,api)
  if(page==='wizard')return wizardCmd(cmd,k)
  if(cmd==='packTools'){
   toolsOpen=!toolsOpen
   $('packTools').hidden=!toolsOpen
   const toggle=root.querySelector('[data-cmd=packTools]')
   toggle.setAttribute('aria-expanded',String(toolsOpen))
   toggle.textContent=toolsOpen?'Tools −':'Tools +'
   return
  }
  if(cmd==='resetPack'){filter='All';findItem='';return draw(true)}
  if(cmd==='deposit'){deposit=!deposit;return draw(true)}
  if(cmd==='clearSupply'){supplyQueries[supplyKey()]='';$('findSupply').value='';filterSupply();$('findSupply').focus();return}
  if(cmd==='modeLoot'){deposit=false;supplyQueries.Loot='';mode='Loot';return navigate('items')}
  if(cmd==='dataTab'||cmd==='clearData'){
   if(dataTabs.includes(k))dataTab=k
   findData='';indexTop=0;return draw(true)
  }
  if(cmd==='mapTab'&&mapTabs.includes(k)){mapTab=k;return draw(true)}
  if(cmd==='statView'&&statViews.includes(k)){statView=k;draw(true);return}
  if(cmd==='file')return openFile(k)
  if(cmd==='backFile')return backFile()
  if(cmd==='fileSection'||cmd==='clearFiles'){
   if(cmd==='fileSection')fileSection=k
   fileQuery='';draw(true);return
  }
  if(cmd==='tune'){radioTab=k;return draw()}
  if(cmd==='records'){
   if(k==='Radio')radioTab='Broadcasts'
   if(dataMode==='Log')indexTop=root.scrollTop
   resetFiles();dataMode=k;draw(true)
   if(k==='Log')root.scrollTop=indexTop
   return
  }
  if(files.action(cmd,k))return
  if(cmd==='journal')return openJournal()
  if(['audio','tv','profiles','slots','phone','settings','sessions','recap','vault'].includes(cmd))return api.media(cmd)
  if(cmd==='winter')return winterControl(k)
  if(cmd==='winterRoute')return modal('Change route?',note(g.adventure.routes.find(r=>r.id===k).label)+note('Both players will follow this route. Describe your next action in Game.'),'Confirm route',()=>guarded(cmd,{tableId:g.table.id,chapter:g.adventure.chapter,visit:g.adventure.visit,route:k}))
  if(cmd==='closeChapter')return modal('Resolve this objective?',note(g.adventure.goal)+note('Only confirm if the last scene settled this objective and Qwen missed it. This advances both players and may award act XP.'),'Confirm resolution',()=>guarded(cmd,{tableId:g.table.id,chapter:g.adventure.chapter,visit:g.adventure.visit}))
  if(cmd==='treat')return api.treat()
  if(cmd==='settleBounty'){
   const faction=g.world.towns[g.world.place]?.faction,cost=g.fieldRecords.incidents.filter(x=>!x.settled&&x.faction===faction&&x.seat===state.who).reduce((n,x)=>n+x.bounty,0)
   return modal('Clear local bounty?',note('Pay '+cost+' caps from your pack to '+faction+'. Witness accounts stay in the record.'),'Pay '+cost+' caps',()=>guarded(cmd,{}))
  }
  if(cmd==='claimLegend')return modal('Claim '+k+'?',note('This uses one shared optional reward and puts the weapon in shared loot. Both players will see it.'),'Claim',()=>guarded(cmd,{name:k}))
  if(cmd==='orderAlly')return send(cmd,{kind:k})
  if(cmd==='supportAlly')return modal('Support '+g.world.companion+'?',note(k==='ammo'?'Give up to six matching rounds from your pack.':'Spend a Stimpak to restore up to 4 HP and treat one wound.'),'Confirm',()=>guarded(cmd,{kind:k}))
  if(cmd==='adjust')return modal('Condition correction',pick('seat','Player',Object.keys(g.players))+pick('key','Stat',['hunger','thirst','fatigue','rads','luck'])+field('value','New value',0,'number',99),'Apply',d=>guarded('adjust',{...d,value:+d.value}))
  if(cmd==='personal')return api.compose(k,()=>navigate('game'))
  if(cmd==='readFind')return send('readFind')
  if(cmd==='roadChoice')return modal(g.life.road.options[+k]+'?',note('This decision changes two factions’ opinions of the party. You can also propose another solution in Game.'),'Confirm choice',()=>guarded(cmd,{pick:+k,place:g.world.place}))
  if(['buy','sell','caravanBuy','caravanSell'].includes(cmd)){
   const caravan=cmd.startsWith('caravan')
   const t=caravan?g.life.trader:g.world.towns[g.world.place],rep=caravan?0:g.world.factions[t.faction].rep,buy=cmd==='buy'||cmd==='caravanBuy'
   const ids=buy?[k]:Object.keys(p.stock).filter(id=>id!=='Caps'&&info(id).value>0&&p.weapon!==id&&!p.worn.includes(id)&&!p.arms?.includes(id))
   if(!ids.length)return toast('Nothing available to sell.')
   const list=ids.map(id=>id+' · '+price(t,id,rep,buy)+' caps each')
   return modal(buy?'Buy goods':'Sell goods',pick('item','Goods',list)+field('qty','Quantity',1,'number',99)+'<label><input type="checkbox" name="haggle"> Haggle · opposed Barter for 10%</label><label><input type="checkbox" name="improve"> On a win, spend 2 AP for 20%</label>'+note('Failure keeps the listed price.'),buy?'Buy':'Sell',d=>guarded(cmd,{item:ids[list.indexOf(d.item)],qty:+d.qty,step:t.step,haggle:!!d.haggle,improve:!!d.improve}))
  }
  if(cmd==='repair'||cmd==='craft')return reviewWork(g,p,state,k,cmd==='repair')
  if(cmd==='scavenge'){
   const a=sites[g.world.place],diff=Math.min(3,a.degree+(g.world.exhaustion?.[g.world.place]||0))
   return modal('Search the area?',note('PER + Survival D'+diff+' · '+a.scale+' min. Success finds '+a.base.join(' and ')+'. Failure costs time. Watch for hazards and patrols.')+(!diff?'<label><input name="rollZero" type="checkbox"> Roll at D0 for AP and risk complications</label>':'')+pick('prefer','First bonus table',a.bonus)+field('extra','Maximum bonus rolls · 1 AP each',0,'number',a.bonus.length)+'<label><input name="fast" type="checkbox"> Spend 2 AP first for half time on success</label>'+note('Uses available party AP including AP earned on the roll.'),'Confirm',async d=>{if(!await guarded(cmd,{prefer:d.prefer,extra:+d.extra,fast:!!d.fast,rollZero:!!d.rollZero}))return false;if(current().g.enemy)navigate('game');else draw(true);return true})
  }
  if(['travel','rest','wait','build','supply','recruit','dismiss'].includes(cmd)){
   if(g.paths?.active&&cmd!=='travel')return toast('Regroup to use this party action.')
   const title=({travel:'Travel to '+places[k]?.name+'?',rest:'Rest for eight hours?',wait:'Wait one hour?',scavenge:'Search the area?',build:'Build '+k+'?',supply:'Donate supplies?',recruit:'Invite '+k+'?',dismiss:'Part ways here?'})[cmd]
   const trip=cmd==='travel'?(g.motor?.vehicles.some(v=>v.at)?note('On foot. Vehicles and cargo will stay here.'):'')+line('Travel time',places[g.world.place].links[k]+'h')+line('Current risk',danger(g.world,k)+'%'):''
   if(trip&&mapHold(g))return modal(places[k].name,trip+note('Preview only. '+mapHold(g)))
   const minutes=60*(cmd==='travel'?places[g.world.place].links[k]:({rest:8,wait:1,build:2})[cmd]||0)
   const risks=g.kit?.party.flatMap(p=>p.needs.filter(n=>minutes&&n.fatigueIn<=minutes&&(cmd!=='rest'||n.k!=='sleep')).map(n=>p.k+' · '+n.k+' in '+n.fatigueIn+' min'))
   const warning=risks?.length?note('Fatigue risk before you finish · '+risks.join(' / '))+'<button type="button" data-do="kit120">Review supplies</button>':''
   return modal(title,trip+warning+(g.exposure?.storm&&['travel','wait','build','scavenge'].includes(cmd)?note(cmd==='travel'?'Rad storm on the road. Unprotected travellers gain 1 RAD per hour.':'Rad storm · '+g.exposure.status):'')+note(g.paths?.active?'Only you will travel. Arriving together reunites you if both are free.':cmd==='supply'?'Give one purified water and one mutfruit from your pack.':cmd==='build'?'Spend shared materials and two hours.':'This affects both players. Travel and searches can trigger combat.'),'Confirm',async()=>{
    if(!await guarded(cmd,{to:k,name:k,item:k}))return false
    if(current().g.enemy)navigate('game')
    else draw(true)
    return true
   })
  }
  if(cmd==='sheet')return character(state.who)
  if(cmd==='xp')return modal('Award party XP',field('reason','Milestone','', 'text',100)+field('amount','XP each',50,'number',10000),'Award XP',d=>guarded('xp',{amount:+d.amount,reason:d.reason}))
  if(cmd==='advance'){await handbook();return advancePanel()}
  if(cmd==='perkInfo'){await handbook();const r=perks.find(r=>r.name===k);return modal(k,note(r?.description||'See the Core Rulebook.'))}
  if(cmd==='create'){
   await handbook()
   if(!draft){draft=suggested('Survivor',state.skills,style||'Scout');draft.name=p.name;draft.gender=p.gender||'Unspecified';step=0}
   return navigate('wizard')
  }
  if(cmd==='restore')return modal('Restore '+g.previous+'?',note('This replaces your current sheet and inventory with the earlier backup.'),'Restore',()=>guarded('restoreCharacter',{confirm:p.name}))
  if(cmd==='mode'){deposit=false;mode=k;return draw(true)}
  if(cmd==='loot'||cmd==='own')return inspect(k,cmd)
  if(cmd==='unequip')return send('equip',{item:'Unarmed'})
  if(cmd==='accept'){
   const o=g.offers[k]
   if(!o)return toast('That offer has expired.')
   return modal(o.price?'Pay '+o.price+' caps?':'Accept gift?',line('From '+k,o.qty+' × '+o.item)+line('Total price',o.price+' caps')+line('Caps remaining',(p.stock.Caps||0)-o.price+(o.item==='Caps'?o.qty:0)),'Confirm trade',()=>guarded('accept',{from:k,offerId:o.id}))
  }
  if(cmd==='decline')return send(cmd,{from:k,offerId:g.offers[k]?.id})
  if(cmd==='award')return modal('Shared loot',pick('item','Item',Object.keys(catalog).filter(id=>id!=='Unarmed').sort())+field('qty','Quantity',1,'number',9999),'Add to pile',d=>guarded('award',{item:d.item,qty:+d.qty}))
  if(cmd==='transfer'||cmd==='stash')return movePanel(k,cmd)
  if(['equip','consume','fit','modify','removeMod'].includes(cmd)){
   const mod=['modify','removeMod'].includes(cmd)
   if(await send(cmd,{item:mod?document.querySelector('.itemDetail').dataset.item:k,mod:mod?k:undefined})){
    $('dialog').close();toast('Pack updated.')
   }
  }
 }
 deck.addEventListener('click',ev=>{
  const button=ev.target.closest('[data-page]')
  if(!button||!current().g)return
  if(button.dataset.page==='stats')statView='Overview'
  if(button.dataset.page==='map')mapTab='Local'
  if(button.dataset.page==='data'){dataTab='World';dataMode='Log';indexTop=0;findData='';resetFiles()}
  if(button.dataset.page==='items'){deposit=false;supplyQueries={};toolsOpen=false;mode='Pack';findItem='';filter='All'}
  navigate(button.dataset.page)
 })
 document.addEventListener('click',ev=>{
  if(ev.target.closest('button'))beep()
  const el=ev.target.closest('[data-cmd]')
  if(el&&current().g)command(el.dataset.cmd,el.dataset.key).catch(e=>toast(e.message))
 })
 return {refresh,bus:()=>{indexTop=0;findData='';resetFiles();dataMode='Dispatch';navigate('data')},quests:()=>{indexTop=0;findData='';resetFiles(current().g.casebook.tracked);dataMode='Quests';navigate('data')},close:()=>{deposit=false;supplyQueries={};statView='Overview';dataTab='World';mapTab='Local';toolsOpen=false;draft=null;dataMode='Log';findData=findItem='';indexTop=0;filter='All';mode='Pack';resetFiles();navigate('game')}}
}
