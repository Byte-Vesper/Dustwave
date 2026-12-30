import {mug} from './atlas.mjs'
import {places,calendar} from './valley.mjs'
const ordered=['trust','respect','fear','loyalty']
const blocked=g=>g.enemy||g.pending||g.turn.retry||g.turn.submitted.length||Object.keys(g.offers).length
export function community(api,{btn,note,line,group}){
 const {esc,current,guarded,modal}=api
 function directory(g,who){
  if(!g.residents?.length)return ''
  const people=g.residents.slice().sort((a,b)=>(b.accompanying*3+b.here-b.dead)-(a.accompanying*3+a.here-a.dead))
  return '<div class="folkList">'+people.map(n=>{
   const s=n.scores[who]
   return '<button type="button" data-cmd="folkView" data-index="'+esc(n.role||n.origin)+'" data-key="'+esc(n.id)+'">'+mug(n.name)+'<span><strong>'+esc(n.name)+'</strong><small>'+esc([n.activity,n.where].filter(Boolean).join(' · '))+'</small></span><em>'+esc(n.dead?'—':n.invitation?.who===who?'Reply':n.warning?'Warning':s.bond||s.attitude)+' ›</em></button>'
  }).join('')+'</div>'
 }
 function relationships(p,who){
  return '<div class="folkGrid">'+[who,who==='Seat1'?'Seat2':'Seat1'].map(k=>{
   const x=p.scores[k]
   return '<div><strong>'+esc(k)+'</strong><small>'+esc([x.attitude,x.bond].filter(Boolean).join(' · '))+'</small>'+ordered.map(t=>'<label>'+t+' <b>'+x[t]+'</b><progress max="100" value="'+x[t]+'"></progress></label>').join('')+'</div>'
  }).join('')+'</div>'
 }
 function sheet(g,p,who){
  const job=p.mission,s=p.scores[who],busy=blocked(g),off=!!(busy||!p.accompanying||!g.players[who].hp||p.warning)
  let actions=''
  if(job&&!p.dead&&!p.departure){
   actions=group(job.title,line(job.step===3?'Completed':'Step '+(job.step+1)+' / 3',job.perk)+note(job.next)+
    (job.step<3?btn('folkQuest',['Accept personal job','Use 1 '+job.item,'Report back'][job.step],p.id,'prime',!!(busy||!job.can||job.step===1&&!g.players[who].stock[job.item])):'')+note(job.effect))
   const dating=Object.values(p.scores).some(x=>x.bond==='Dating')
   actions+='<details class="fileFold"><summary>Your bond · '+esc(s.bond||s.attitude)+'</summary>'+(s.bond==='Dating'?btn('folkEnd','Stay friends',p.id,'',!!busy):s.bond==='Friends'?
    note('Friends · Dating is optional and visible to both players. Requires a completed job, trust 75, loyalty 35 and fear below 40.')+(!dating?btn('folkDate','Ask to date',p.id,'',off||job.step!==3||s.trust<75||s.loyalty<35||s.fear>=40):''):
    note('Travel together and build trust to 60 with fear below 40.')+btn('folkFriend','Become friends',p.id,'',off||s.trust<60||s.fear>=40))+'</details>'
   if(busy)actions=note('Finish the current turn or trade to make changes.')+actions
  }
  const x=p.invitation
  if(x)actions=group('For '+x.who,note('“'+x.question+'”')+(x.who===who?x.options.map((text,i)=>btn('folkAnswer',text,JSON.stringify([p.id,x.id,i]),'',!!busy)).join('')+note('Optional · Shared with the table. No turn or supplies spent.'):'') )+actions
  const history=Object.entries(p.scores).map(([k,x])=>x.memories.length?group(esc(k)+'  /  Memories',x.memories.slice().reverse().map(note).join('')):'').join('')
  const visits=(g.news?.visits||[]).filter(x=>x.person===p.name)
  const remembered=visits.length?group('Shared history',visits.slice(0,3).map(x=>line('Round '+x.round,x.broadcast?'Broadcast '+x.broadcast:'From #'+x.entry)+note(x.text)+note('“'+x.quote+'”')).join('')):''
  return '<div class="folkSheet"><div class="folkHead">'+mug(p.name)+'<div><b>'+esc(p.role||p.origin)+'</b>'+note([p.activity,p.where].filter(Boolean).join(' · '))+'</div></div>'+
   (p.warning||p.departure?note(p.departure||p.warning):'')+actions+relationships(p,who)+remembered+
   [['Condition',p.condition],['Carries',p.gear],['Goal',p.goal],['Fears',p.fear],['Knows',p.links.join(' · ')],...p.promises].filter(a=>a[1]).map(a=>line(...a)).join('')+(p.background?note(p.background):'')+(history?'<details class="fileFold"><summary>Memories</summary>'+history+'</details>':'')+'</div>'
 }
 function politics(g,who){
  const w=g.world,f=g.frontier
  if(!f)return ''
  const town=w.towns[w.place]?.faction
  const treaties=f.relations.map(r=>{
   const other=r.a===town?r.b:r.b===town?r.a:null
   return line(r.a+' / '+r.b,r.stance)+(other&&r.stance==='Hostile'?note('Courier terms require +1 local standing, neutral or better with '+other+' and 15 caps.')+
    btn('folkTruce','Negotiate truce · 15 caps',other,'prime',!!(blocked(g)||w.factions[town].rep<1||w.factions[other].rep<0||!(g.players[who].stock.Caps>=15))):'')
  }).join('')
  return group('Valley dispatch  /  '+calendar(w).time,treaties||note('No active alliances or conflicts.')+
    note('Patrols and leadership change at midnight in game.'))+
   (f.wanted.length?group('Wanted',f.wanted.map(b=>line(b.seat+' / '+b.faction,b.caps+' caps')).join('')):'')+
   group('Patrol strength',f.factions.map(x=>'<div class="folkPatrol">'+line(x.name,x.strength+' active')+'<progress max="12" value="'+x.strength+'"></progress>'+note(x.leader+' · '+x.recruits+' recruited · '+x.losses+' casualties'+(x.needs.length?' · Needs '+x.needs.join(', '):''))+'</div>').join(''))+
   (f.routes.length?group('Caravans',f.routes.map(r=>line(places[r.from].name+' → '+places[r.to].name,r.item+' · '+(r.due-w.hour)+'h')).join('')):'')
 }
 function radio(g){
  const f=g.frontier,w=g.world
  if(!f)return ''
  const changes=f.danger.map(r=>line(places[r.place].name,(r.delta>0?'+':'')+r.delta+' danger · '+(r.until-w.hour)+'h')).join('')+(f.leak?note('Route exposed · +10 danger for '+f.leak+'h.'):'')
  const n=g.news
  const visits=n?.visits?.length?group('People remember',n.visits.slice(0,3).map(x=>line('R'+x.round,'From #'+x.entry)+note(x.text)+note('“'+x.quote+'”')).join('')):''
  const tactics=n?.tactics?.length?group('Enemy tactics',n.tactics.map(x=>line(x.group,'Round '+x.round)+note(x.text)).join('')):''
  const works=n?.works?.length?group('Around the valley',n.works.map(x=>line(places[x.id].name,x.name)+note(x.detail)+' '+note(x.benefit)).join('')):''
  const detours=n?.detours?.length?group('New leads',n.detours.slice(-4).map(x=>line(x.name,'R'+x.round)+note(x.outcome)+note(x.next)).join('')):''
  return (changes?group('Road conditions',changes):'')+visits+detours+works+tactics+(f.results.length?group('Word comes back',f.results.slice(0,3).map(r=>line('From #'+r.entry,'Day '+calendar(r).day)+note(r.text)).join('')):'')
 }
 function command(cmd,id){
  const {g,state}=current(),who=state.who,base={tableId:g.table.id,roundId:g.turn.id}
  if(cmd==='folkTruce')return modal('Send a courier?',note('Spend 15 of your caps to arrange a ceasefire with '+id+'.'),'Pay 15 caps',()=>guarded('mediate',{...base,other:id,place:g.world.place}))
  if(cmd==='folkAnswer'){
   const [key,token,choice]=JSON.parse(id),p=g.residents.find(n=>n.id===key),x=p?.invitation
   if(!x||x.id!==token||x.who!==who)return api.toast('Reopen People for the latest question.')
   return modal('Reply to '+p.name+'?',note(x.question)+note('“'+x.options[choice]+'”'),'Send reply',()=>guarded('social',{...base,op:'answer',name:p.name,id:token,choice}))
  }
  const p=g.residents.find(n=>n.id===id)
  if(!p)return api.toast('Open the updated People list.')
  if(cmd==='folkView')return modal(p.name,sheet(g,p,who))
  const op=cmd.slice(4).toLowerCase(),step=p.mission?.step
  const label={quest:['Accept job','Use 1 '+p.mission?.item,'Complete job'][step],friend:'Become friends',date:'Ask to date',end:'Stay friends'}[op]
  return modal(p.name,note(op==='quest'?p.mission.next:'This choice affects your character and is visible to both players.'),label,()=>guarded('social',{...base,op,name:p.name,step}))
 }
 return {directory,politics,radio,command}
}
