import {places,calendar,danger} from './valley.mjs'
import {info,mods,catalog,parts,gun} from './items.mjs'
import {eligible,isRobot} from './creation.mjs'
import {figure} from './field-kit.mjs'
import {mug,mapArt} from './atlas.mjs'
import {floorOf,roadPath} from './routes.mjs'

const setting=(name,def=false)=>(localStorage.getItem('dw.'+name)??(def?'yes':'no'))==='yes'
let context
export function beep(){
 if(!setting('tone')||!window.AudioContext)return
 try{
  context??=new AudioContext()
  if(context.state==='suspended')context.resume().catch(()=>{})
  const o=context.createOscillator(),a=context.createGain(),t=context.currentTime
  o.type='triangle';o.frequency.setValueAtTime(810,t);o.frequency.exponentialRampToValueAtTime(390,t+.055)
  a.gain.setValueAtTime(.035,t);a.gain.exponentialRampToValueAtTime(.0001,t+.08)
  o.connect(a).connect(context.destination);o.start();o.stop(t+.085)
 }catch{}
}
const art=(id,i)=>{
 const shape=i.damage?(i.melee||!i.ammo?'<path d="M16 52L73 8 99 4 83 23 28 61ZM25 39l14 17M19 46l11 12"/>':'<path d="M9 22h21l7-6h21v5h39v7H67v7H49l-4 9H34l-6 13H13l10-22H9ZM37 35l4 5m18-5 7 15h10l-7-15M78 21v7M35 16V9h21v7"/>'):i.zone?'<path d="M24 9l17-5q12 16 24 0l17 5 9 19-14 5-4-9v35H33V24l-4 9-14-5ZM36 20h34v19H36Zm0 27h34"/>':/stimpak|repair kit/i.test(id)?'<path d="M14 54l26-16 26-23 12 14-32 19-6-10m26-23 6-5 12 14-6 5M51 26 38 12M35 16l8-8m9 30 9 13M57 55l10-8"/><circle cx="74" cy="15" r="11"/><path d="M74 15l5-5"/>':/water|cola|drink/i.test(id)?'<path d="M44 5h18v7H44Zm2 7v7L35 30v28h36V30L60 19v-7M35 33h36M35 50h36M47 41h12"/>':i.group==='Aid'?'<rect x="30" y="15" width="46" height="42" rx="8"/><path d="M35 15V7h36v8M53 24v24M41 36h24"/>':'<path d="M18 17L53 6l35 11v31L53 60 18 48ZM18 17l35 12 35-12M53 29v31M36 12l35 11v13"/>'
 return '<svg class="gearPrint" viewBox="0 0 106 65" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round">'+shape+'</svg>'
}
const statusRobot=()=>'<div class="robotScan"><div>◉</div>╱ [ ▣ ] ╲<br/>└ ▣ ┘</div>'
const pct=(p,id)=>p.damaged?.includes(id)?0:100-(p.wear?.[id]||0)
export function wrist(api,ui){
 const {esc,modal,guarded,current,send,toast,audio}=api
 const {line,group,note,btn,field,pick,perks}=ui
 const show=(title,html)=>modal(title,'<section class="wrist">'+html+'</section>')
 const action=(text,payload,detail='')=>modal(text,note(detail||'Confirm this change for your character.'),'Confirm',()=>guarded('wrist',payload))
 const pinRow=x=>line(x.label,x.who)+(current().state.who===x.who?btn('wRemove','Remove marker',x.id):'')
 function dock(page){
  const {g}=current(),v=g.wrist?.valley
  if(!g.wrist)return ''
  const shortcuts=page==='map'?btn('wMap','Field map')+(v?btn('wRoad','Route planner')+btn('wTown','Settlements'+(v.alerts.length?' · '+v.alerts.length:'')):''):
   page==='items'?btn('wQuick','Favorites')+btn('wStore','Storage')+btn('wCache','Nearby'):
   page==='stats'?btn('wBio','Profile')+btn('wBody','Injuries')+btn('wPerks','Perk plan'):
   ''
  return shortcuts?'<nav class="wristDock">'+shortcuts+'</nav>'+(page==='map'&&v&&g.world.waypoint?note('◆ Shared waypoint · '+places[g.world.waypoint].name):''):''
 }
 function detail(p,id){
  const i=info(id),owned=p.favorites?.includes(id)
  const compatible=Object.keys(catalog).filter(k=>info(k).ammo===id)
  const rack=p.copies?.[id],index=rack?.active||0
  return '<div class="gearCard">'+art(id,i)+btn('wStar',owned?'★ Unfavorite':'☆ Favorite',id)+'</div>'+
   (i.damage&&!i.thrown?line('Condition · #'+(index+1),pct(p,id)+'%')+line('Fittings',(p.mods?.[id]?.length||0)+' / 3')+
   note('Compared with '+p.weapon+' · '+(gun(p,id).damage-gun(p,p.weapon).damage>=0?'+':'')+(gun(p,id).damage-gun(p,p.weapon).damage)+' CD. '+(i.ammo?(p.stock[i.ammo]||0)+' compatible rounds.':'Hand weapon.'))+
   (p.stock[id]>1&&!p.arms?.includes(id)?btn('wCopies','Select individual copy',id):'')+note('House rule · 1% wear per attack. Service worn gear at a bench before transfer.'):'')+
   (compatible.length?note('Fits · '+compatible.sort((a,b)=>Number(!!p.stock[b])-Number(!!p.stock[a])).join(', ')):'')
 }
 function towns(g){
  const v=g.wrist.valley,w=g.world
  const notices=v.alerts.map(a=>line(places[a.id].name,(a.until-w.hour)+'h left')+note('Help with '+a.kind+' · bring 1 '+a.item)+(a.id===w.place?btn('wRelief','Deliver '+a.item,a.until):'')).join('')
  const warrants=g.fieldRecords.incidents?.filter(x=>!x.settled).map(x=>line('Wanted · '+x.seat,x.bounty+' caps')+note(x.faction)).join('')
  const panels=v.towns.slice().sort((a,b)=>Number(b.id===w.place)-Number(a.id===w.place)).map(t=>{
   const here=w.place===t.id,landmark=g.news?.works.find(x=>x.id===t.id)
   const residents=v.crew.filter(n=>n.place===t.id)
   return group(places[t.id].name+(here?' · here':''),line('Population',t.population)+line('Food / water',t.crops+' / '+t.bottles)+line('Power / defense',t.power+' / '+t.defense)+
   note('Rations needed · '+t.need+' each. Daily bonus +'+t.food+' food, +'+t.water+' water. '+(w.towns[t.id].shortage?.length?'Short on '+w.towns[t.id].shortage.join(', ')+'.':'')+(t.works.length?' Built · '+t.works.join(', '):''))+
   (landmark?line(landmark.name,'Round '+landmark.round)+note(landmark.detail+' '+landmark.benefit)+note('From '+landmark.cause):'')+
   (v.rumors[t.id]?note('Heard here · '+v.rumors[t.id].text):'')+
   residents.map(n=>btn('wResident',n.name+' · '+n.activity,n.name)).join('')+
   (here?btn('wBuild','Improve settlement'):btn('wGo','Plan route',t.id)))
  }).join('')
  const routes=[...v.routes,...v.completed.slice(-3)].map(r=>line(places[r.from].name+' → '+places[r.to].name,r.item+' · '+(r.hour?'delivered':(r.due-w.hour)+'h'))).join('')
  show('Valley network',group('Dispatches',notices+warrants||note('No urgent requests.'))+panels+group('Freight & outposts',routes+Object.entries(v.outposts).map(([k,t])=>line(t.name,t.active?places[k].name:'Abandoned')).join('')||note('Routes depart at midnight when stock allows.')))
 }
 function resident(n,v,w,who){
  const here=w.place===n.place&&n.activity!=='Recovering'
  const button=n.promise?n.promise.who===who&&here?btn('wDeliver','Deliver 1 '+n.item+' · earn 12 caps',n.name):'':here?btn('wPromise','Promise delivery · 48h',n.name):''
  const html=mug(n.name)+line('Home',places[n.base].name)+line('Now',n.activity)+line('Friend',n.friend+' · '+n.bond)+note(n.goal+' · '+n.item)+
  (n.done?note('Delivery complete.'):note(n.promise?n.promise.who+' promised delivery · '+(n.promise.until-w.hour)+'h left.':'No promise yet.')+button)+
  (here&&!n.hired&&n.place===n.base?btn('wHire','Recruit · 10 caps',n.name):'')+n.history.map(x=>line('Day '+(1+Math.floor(x.hour/24)),x.who)+note(x.text)).join('')
  if(here&&n.hired)return modal(n.name,html+pick('job','Assigned work',v.jobs,n.job)+note('Growers make food, pump techs make water, guards defend, mechanics generate power and couriers protect freight.'),'Assign',d=>guarded('region',{op:'assign',job:d.job,name:n.name,place:w.place}))
  show(n.name,html)
 }
 function roads(g){
  const w=g.world,points=w.discovered.map(id=>{
   const p=places[id]
   return (id===w.waypoint||g.wrist.pins.some(x=>x.regional&&x.place===id))?'<circle cx="'+p.x+'" cy="'+p.y+'" r="19" fill="none" stroke="'+(id===w.waypoint?'#ffc26a':'#9bff87')+'" stroke-width="2"/>':''
  }).join('')
  const map=mapArt(w).replace('</svg>',points+'</svg>')
  show('Route planner',zoom(map)+note('Drag to pan. Unexplored roads stay hidden. Travel follows known roads and stops at encounters.')+w.discovered.map(id=>btn('wGo',(w.waypoint===id?'◆ ':'')+places[id].name+(id===w.place?' · here':''),id)+g.wrist.pins.filter(x=>x.regional&&x.place===id).map(pinRow).join('')).join('')+(w.waypoint?btn('wWay','Clear waypoint',''):''))
 }
 const zoom=svg=>'<div class="zoomBox"><div>'+svg+'</div></div><div class="wristDock">'+[1,1.5,2,3].map(k=>btn('wZoom',k+'×',k)).join('')+'</div>'
 function local(g,chosen){
  const s=g.survey,levels=[...new Set(s.nodes.map(floorOf))],floor=chosen||levels[0]
  const nodes=s.nodes.filter(x=>floorOf(x)===floor),h=Math.max(136,Math.ceil(nodes.length/2)*84+20)
  const xy=i=>[i%2?237:79,48+Math.floor(i/2)*84]
  const lines=(s.links||[]).map(l=>{
   const a=nodes.findIndex(x=>x.id===l.a),b=nodes.findIndex(x=>x.id===l.b)
   if(a<0||b<0)return ''
   return '<path d="M'+xy(a).join(' ')+'L'+xy(b).join(' ')+'" stroke="#96c590" stroke-dasharray="4 2"/>'
  }).join('')
  const points=nodes.map((x,i)=>{
   const focus=g.wrist.target===x.id,pinned=g.wrist.pins.some(p=>p.node===x.id)
   return '<g role="button" data-cmd="wNode" data-key="'+s.nodes.indexOf(x)+'" transform="translate('+xy(i).join(' ')+')"><rect x="-69" y="-28" width="138" height="56" rx="4" fill="#0b2115" stroke="'+(focus?'#ffbf65':'#619f68')+'"/><text text-anchor="middle" fill="#adffa0" font-size="11" y="-5">'+esc((focus?'◆ ':pinned?'★ ':'')+x.name.slice(0,17))+'</text><text text-anchor="middle" fill="#d9f0cf" font-size="10" y="13">'+esc(x.occupants.join(' + ')||x.status)+'</text></g>'
  }).join('')
  show('Local grid',note('Observed features only. Lines show reported connections or proximity, not guaranteed paths. Tap a feature to navigate.')+
   '<div class="wristDock">'+levels.map(x=>btn('wFloor',x,x,x===floor?'lit':'')).join('')+'</div>'+
   (nodes.length?zoom('<svg viewBox="0 0 316 '+h+'">'+lines+points+'</svg>'):note('Explore the scene to reveal the map.'))+
   nodes.map(x=>btn('wNode',(g.wrist.target===x.id?'◆ ':'')+x.name,s.nodes.indexOf(x))+g.wrist.pins.filter(p=>p.node===x.id).map(pinRow).join('')).join(''))
 }

 function bulletin(g){
  const story=g.wrist.broadcasts[0]?.text||g.field?.decisions?.at(-1)?.text||g.log.findLast(x=>x.kind==='story')?.text?.slice(0,260)
  const news=g.adventure?'':g.world.radio.slice(0,3).map(r=>r.source+'. '+r.text).join(' ')
  return ['Mara Vale here on 107.9. If you can hear us, your antenna survived another night.',story?'Word from the trail. '+story:'',news!==story?news:'','Keep a light on for the next traveler.'].filter(Boolean).join(' ')
 }
 const recordings=g=>[...g.wrist.broadcasts.map(x=>({name:'107.9 · Round '+x.round,body:x.text})),...g.collection.filter(x=>x.body),...(g.frontier?.news||[]).map(x=>({name:x.kind+' · '+(g.world.hour-x.hour)+'h ago',body:x.text}))]
 function station(g){
  const dial=Array.from({length:41},(_,i)=>'<path d="M'+(i*7+5)+' 0v'+(i%5?6:12)+'"/>').join('')
  const status='<div data-voice-state role="status" hidden></div>'
  return '<section class="fmDial"><div><strong>107.9 <small>FM</small></strong><span>Valley Radio<br>Mara Vale</span></div>'+
   '<svg viewBox="0 0 290 19" aria-hidden="true" preserveAspectRatio="none">'+dial+'<path class="needle" d="M281 0v19m-4-4 4-4 4 4"/></svg>'+
   '<div class="dialActions">'+btn('wListen','▶ Listen live','live','prime')+btn('wRadio','Recordings','library')+'</div>'+status+'</section>'+
   '<div class="wristDock radioDock">'+btn('audio','Voice & ambience')+btn('wRadio','Phone effects')+'</div>'+
   '<details class="gearFold fmScript"><summary>On-air transcript</summary>'+note(bulletin(g))+'</details>'
 }
 let playlist=[]
 function radio(g,library=false){
  const prefs=[['tone','Terminal clicks'],['dice','Dice motion',true],['vibrate','Vibration'],['puzzle','Puzzle reroll']]
  playlist=recordings(g)
  const tab=(name,active)=>'<button type="button" data-tape-tab="'+name+'" aria-pressed="'+active+'">'+name+'</button>'
  const archive='<section data-tape-page="Recordings" '+(library?'':'hidden')+'>'+
   (playlist.length?'<input type="search" id="findTape" maxlength="100" placeholder="Search titles and transcripts" aria-label="Search titles and transcripts" autocomplete="off">'+
   '<p id="tapeCount" role="status"></p>'+playlist.map((x,i)=>'<article class="tapeRow"><details><summary>'+esc(x.name)+'</summary>'+note(x.body)+'</details><button type="button" data-cmd="wListen" data-key="'+i+'" aria-label="Play '+esc(x.name)+'">Play</button></article>').join('')+
   '<button type="button" id="resetTapes" hidden>Clear search</button>':note('Recover tapes or collect broadcasts to replay them.'))+'</section>'
  const controls='<section data-tape-page="Effects" '+(library?'hidden':'')+'>'+prefs.map(([id,label,d])=>{
   const checked=setting(id,d)
   return '<button type="button" class="effectSwitch" data-cmd="wToggle" data-key="'+id+'" aria-pressed="'+checked+'">'+label+'<span>'+(checked?'On':'Off')+'</span></button>'
  }).join('')+note('Applies to this phone. Vibration needs browser support.')+note('Puzzle reroll is an optional house rule. Solve a Science or Lockpick puzzle to reroll one miss.')+'</section>'
  modal('Playback & effects','<div class="tapeView"><nav class="soundTabs" aria-label="Playback sections">'+tab('Recordings',library)+tab('Effects',!library)+'</nav>'+
   '<div data-voice-state role="status" hidden></div>'+archive+controls+
   '<details class="airPreview"><summary>107.9 FM · Mara Vale</summary>'+note(bulletin(g))+btn('wListen','Listen live','live')+'</details></div>','',null,btn('wStop','Stop voice'))
  audio.refreshStatus()
  const body=document.getElementById('body'),tabs=body.querySelectorAll('[data-tape-tab]')
  for(const el of tabs)el.onclick=()=>{
   for(const t of tabs)t.setAttribute('aria-pressed',String(t===el))
   for(const view of body.querySelectorAll('[data-tape-page]'))view.hidden=view.dataset.tapePage!==el.dataset.tapeTab
   body.scrollTop=0
  }
  const input=body.querySelector('#findTape')
  if(!input)return
  const clear=body.querySelector('#resetTapes')
  const search=()=>{
   const q=input.value.trim().toLowerCase()
   let count=0
   for(const row of body.querySelectorAll('.tapeRow')){
    row.hidden=!row.querySelector('details').textContent.toLowerCase().includes(q)
    if(!row.hidden)count++
   }
   body.querySelector('#tapeCount').textContent=count?count+' recording'+(count===1?'':'s')+' · Tap a title to read':'No recordings match'
   clear.hidden=!q
  }
  input.oninput=search
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}}
  clear.onclick=()=>{input.value='';search();input.focus()}
  search()
 }
 async function command(cmd,k){
  const {g,state}=current(),who=state.who,p=g.players[who],w=g.world,v=g.wrist.valley,place=w.place
  const at=g.survey.nodes[+k]
  const confirm=(title,type,data,msg)=>modal(title,note(msg),'Confirm',()=>guarded(type,data))
  const update=async(data)=>{if(await guarded('wrist',data))document.getElementById('dialog').close()}
  if(cmd==='wTown')return towns(g)
  if(cmd==='wResident')return resident(v.crew.find(x=>x.name===k),v,w,who)
  if(cmd==='wBuild'){
   const works=v.works[place]
   const desc=['+2 power','+3 water with power','+3 food with power','+2 defense']
   return show(places[place].name,note('Uses shared loot. Production runs at midnight.')+Object.entries(v.builds).map(([name,cost],i)=>line(name,desc[i])+note(Object.entries(cost).map(([item,n])=>item+' '+(g.loot[item]||0)+'/'+n).join(' · '))+btn('wConstruct',works.includes(name)?'Built':'Build '+name,name,'',works.includes(name)||Object.entries(cost).some(([id,n])=>!(g.loot[id]>=n)))).join(''))
  }
  const op={wConstruct:'build',wHire:'hire',wPromise:'pledge',wDeliver:'deliver',wRelief:'relief'}[cmd]
  if(op){
   const n=v.crew.find(x=>x.name===k)
   const description={build:'Spend shared loot on '+k+' · '+Object.entries(v.builds[k]||{}).map(([i,n])=>n+' '+i).join(', '),hire:'Pay 10 caps to hire '+k+'.',pledge:'Promise '+k+' one '+n?.item+' in 48 game hours. They will remember a missed delivery.',deliver:'Give '+k+' one '+n?.item+' from your pack.',relief:'Give one '+v.alerts.find(a=>a.until===+k&&a.id===place)?.item+' from your pack to resolve this request.'}
   return confirm(places[place].name,'region',{op,place,name:k,until:+k},description[op])
  }
  if(cmd==='wMap'||cmd==='wFloor')return local(g,k)
  if(cmd==='wRoad')return roads(g)
  if(cmd==='wZoom'){document.querySelector('.zoomBox>div').style.width=(Number(k)*100)+'%';return}
  if(cmd==='wNode')return show(at.name,note(at.quote)+line('Status',at.status)+note('Nearby · '+(at.near.join(', ')||'unconfirmed'))+btn('survey','Inspect or interact',k)+btn('wFocus','Set shared focus',k)+btn('wPin','Add marker',k))
  if(cmd==='wFocus')return update({op:'focus',area:g.survey.area,node:at.id})
  if(cmd==='wRemove')return update({op:'unpin',id:k})
  if(cmd==='wPin'||cmd==='wRegional')return modal('Shared marker',field('label','Marker label','','text',48),'Save',d=>guarded('wrist',{op:'pin',regional:cmd==='wRegional',place:k,node:at?.id,area:g.survey.area,label:d.label}))
  if(cmd==='wWay')return update({op:'waypoint',place:k})
  if(cmd==='wGo'||cmd==='wTravel'){
   const path=roadPath(w,k)
   let prev=place,hours=0
   const steps=path.map(id=>{hours+=places[prev].links[id];prev=id;return places[id].name+' ('+danger(w,id)+'% current risk)'}).join(' → ')
   const held=!!(g.pending||g.enemy||g.turn.submitted.length)
   if(cmd==='wTravel'&&held)return show(places[k].name,note('Finish the current turn before travelling.'))
   if(cmd==='wTravel')return confirm('Move both players?','route',{from:place,to:k},steps+' · '+hours+' hours. Travel consumes time and stops at encounters. Risks may change en route.'+(g.exposure?.storm?' Rad storm on the road. Unprotected travellers gain 1 RAD per hour.':''))
   return show(places[k].name,note(steps?steps+' · '+hours+'h':'You are here.')+btn('wRegional','Pin this landmark',k)+(path.length?btn('wWay','Set shared waypoint',k)+btn('wTravel','Travel together',k,'',held)+(held?note('Finish the current turn before travelling.'):''):''))
  }
  if(cmd==='wStar')return update({op:'favorite',item:k})
  if(cmd==='wCopies'){
   const rack=p.copies?.[k],active=rack?.active||0
   return modal(k,note('Select which copy to use and modify. Each keeps its own condition and fittings.')+pick('index','Weapon copy',Array.from({length:Math.min(100,p.stock[k])},(_,i)=>{
    const s=rack?.spares[i]
    return (i+1)+' · '+(active===i?pct(p,k):s?.broken?0:100-(s?.wear||0))+'% · '+((active===i?p.mods[k]:s?.mods)||[]).join(', ')+(active===i?' · selected':'')
   })),'Select',d=>guarded('wrist',{op:'copy',item:k,index:parseInt(d.index)-1}))
  }
  if(cmd==='wQuick')return show('Favorite items',(p.favorites||[]).map(id=>line(id,p.stock[id]||0)+(p.stock[id]?btn('own','Inspect',id)+(['Aid','Weapons','Armor'].includes(info(id).group)?btn(info(id).group==='Aid'?'consume':'equip',info(id).group==='Aid'?'Use one':'Equip / toggle',id):''):'')+btn('wStar','Unfavorite',id)).join('')||note('Open an item and tap Favorite.'))
  if(cmd==='wStore')return show('Storage',note('Personal storage follows your seat in this campaign. Settlement lockers stay here and both players can use them.')+['personal','settlement'].map(box=>{
   const stock=box==='personal'?g.wrist.personal:g.wrist.storage
   return stock?group(box==='personal'?'Personal locker':places[place].name,Object.entries(stock).map(([id,n])=>line(id,n)).join('')+btn('wDeposit','Store',box)+btn('wWithdraw','Withdraw',box,'',!Object.keys(stock).length)):note('Visit a settlement to access the local locker.')
  }).join(''))
  if(cmd==='wDeposit'||cmd==='wWithdraw'){
   const take=cmd==='wWithdraw',stock=!take?p.stock:k==='personal'?g.wrist.personal:g.wrist.storage
   return modal(take?'Withdraw':'Store',pick('item','Item',Object.keys(stock).sort())+field('qty','Quantity',1,'number',999),take?'Withdraw':'Store',d=>guarded('wrist',{op:'locker',box:k,place,take,item:d.item,qty:+d.qty}))
  }
  if(cmd==='wCache')return show('Search nearby',g.survey.nodes.map((x,i)=>x.type==='cache'?btn('survey',x.name+' · '+x.status,i):'').join('')+g.bodies.map(x=>'<button type="button" data-do="bodyLoot-'+esc(x.id)+'" '+(x.searched?'disabled':'')+'>'+esc(x.name)+(x.searched?' · searched':' · search')+'</button>').join('')||note('No known containers or fallen enemies here.'))
  if(cmd==='wBio'){
   const portrait=()=>mug(p.name+' '+document.getElementById('modal').elements.portrait.value,isRobot(p))
   modal('Personnel file','<div id="likeness"></div>'+pick('portrait','Portrait',Array.from({length:8},(_,i)=>String(i)),String(p.portrait||0))+'<label>Biography · shared with the party<textarea name="bio" maxlength="600" rows="5">'+esc(p.biography||'')+'</textarea></label>'+group('Accomplishments',g.casebook.quests.filter(x=>x.status==='completed').slice(-6).map(x=>note(x.name)).join('')+g.prizes.used.map(x=>note(x.name)).join('')+g.field.path.slice(-5).map(x=>note(x.text)).join('')||note('Your exploits will appear here.')),'Save',d=>guarded('wrist',{op:'profile',portrait:+d.portrait,bio:d.bio}))
   const el=document.querySelector('[name=portrait]')
   el.onchange=()=>document.getElementById('likeness').innerHTML=portrait()
   el.onchange();return
  }
  if(cmd==='wBody'){
   const labels=parts(p),hurt=label=>p.injuries?.toLowerCase().includes(label.toLowerCase())
   const diagram=isRobot(p)?statusRobot():figure().split('<div><b id="calledOdds"')[0]+'</div>'
   show('Medical scan',diagram+'<output id="wound">Tap a body region</output>'+labels.map((x,i)=>btn('wPart',x+' · '+(hurt(x)?'Injured':'OK'),i)).join('')+group('Dependency & recovery',(p.dependence||[]).map(x=>line(x.name,p.effects?.some(e=>e.name===x.name)?'Dependent':'Withdrawal · −1 '+x.stat)+note(Math.ceil(x.left/3600)+'h left · Medicine or wait for recovery.')).join('')||note('No active dependency.'))+btn('treat','First aid'))
   document.querySelectorAll('.wrist [data-part]').forEach((el,i)=>{el.classList.toggle('injured',!!labels[i]&&hurt(labels[i]));el.onclick=()=>command('wPart',String(i))})
   return
  }
  if(cmd==='wPart'){
   const part=parts(p)[+k]
   document.getElementById('wound').textContent=part+' · '+(p.injuries?.toLowerCase().includes(part.toLowerCase())?'Injured · seek first aid':'No recorded injury')
   return
  }
  if(cmd==='wPerks'){
   const rows=await perks()
   show('Perk planner',note('Pin up to six perks. Spend advances from Stats when eligible.')+(p.plan||[]).map(x=>btn('wPlan','★ '+x+' · remove',x)).join('')+rows.map(r=>'<details><summary>'+esc(r.name)+' · '+(eligible(p,r)?'Ready':esc(r.req))+'</summary>'+note(r.description)+btn('wPlan',p.plan?.includes(r.name)?'Unpin':'Plan perk',r.name)+'</details>').join(''));return
  }
  if(cmd==='wPlan')return update({op:'plan',item:k})
  if(cmd==='wPeople')return show('My history',g.casebook.contacts.map(n=>group(n.name,(n.memories||[]).filter(x=>x.who===who).map(x=>note(x.quote)).join('')+note(n.reasons?.[who]||n.text))).join('')+(v?v.crew.map(n=>n.history.filter(x=>x.who===who).map(x=>line(n.name,x.text)).join('')).join('')+v.opinions.filter(x=>x.who===who).map(x=>line(x.name,(x.delta>0?'+':'')+x.delta)+note(x.text)).join(''):'')||note('No records yet.'))
  if(cmd==='wShelf'){
   playlist=recordings(g)
   return modal('Collection','<section class="wrist">'+group('Bobbleheads & magazines',g.wrist.shelf.map(x=>line(x.name,'Round '+x.round)).join('')||note('Collect or recover a magazine or bobblehead to catalogue it.'))+group('Signals',playlist.map((x,i)=>btn('wListen',x.name,i)).join('')||note('No recordings yet.'))+'</section>','',null,btn('wStop','Stop voice'))
  }
  if(cmd==='wRadio')return radio(g,k==='library')
  if(cmd==='wListen'){
   if(k==='live')return audio.speak(bulletin(g),true,'','Valley Radio')
   const clip=playlist[+k]
   if(clip)return audio.speak(clip.body,true,'',clip.name)
  }
  if(cmd==='wStop')return audio.silence()
  if(cmd==='wToggle'){
   const el=document.querySelector('.effectSwitch[data-key="'+k+'"]')
   if(!el)return
   const on=!setting(k,k==='dice')
   localStorage.setItem('dw.'+k,on?'yes':'no')
   el.setAttribute('aria-pressed',String(on))
   el.querySelector('span').textContent=on?'On':'Off'
   return
  }
 }
 return {command,dock,detail,station}
}
