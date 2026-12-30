// Original valley simulation. The only clock is world.hour; hidden intentions live outside world.
import {check,log,seats} from './game.mjs'
import {knownPeople} from './social84.mjs'
import {sentences,identityOf} from './chronicle.mjs'
import {places,controlOf} from './ui4/valley.mjs'
import {district} from './settlers.mjs'
import {add,sync} from './characters.mjs'
const names=['Lanterns','Pump Union','Residents','Cutters']
const bases=['camp','well','home','salt']
const leaders=[['Clinic assembly','Night nurses','Water committee'],['Pump stewards','Shift captains','Well council'],['Depot hands','Yard council','Platform union'],['Outriders','Toll captains','Old guard']]
const clamp=(n,max=12)=>Math.min(max,Math.max(n,0))
const key=(a,b)=>[a,b].sort().join(' / ')
export const treaty=(w,a,b)=>w.treaties?.findLast(t=>t.pair===key(a,b))?.stance||'Neutral'
export const peace=(w,a,b)=>['Allied','Truce'].includes(treaty(w,a,b))
const init=()=>({factions:names.map((name,i)=>({name,base:bases[i],strength:[5,5,3,6][i],losses:0,recruits:0,term:0,strain:0})),paper:[],recoveries:[],fronts:[],issued:[],interventions:[]})
const book=g=>g.duo.frontier??=init()
const nameOf=id=>places[id]?.name||'the valley'
function air(g,kind,text,ref){
 const w=g.world,d=book(g),row={hour:w.hour,kind,text,ref}
 d.paper=[row,...d.paper].slice(0,36)
 w.radio=[{hour:w.hour,source:'Mara · '+kind,text},...w.radio].slice(0,25)
}
function connect(g,a,b,stance,reason){
 const w=g.world
 if(treaty(w,a,b)===stance)return
 const pair=key(a,b)
 ;(w.treaties??=[]).push({pair,stance,quote:reason,round:g.duo.round,hour:w.hour})
 air(g,'Politics',pair+' · '+stance+'. '+reason)
}
function wanted(g){
 const out=[]
 for(const r of g.trail?.incidents||[])if(!r.settled&&r.bounty>0&&seats.includes(r.seat)&&names.includes(r.faction)){
  const old=out.find(x=>x.seat===r.seat&&x.faction===r.faction)
  if(old)old.caps+=r.bounty
  else out.push({seat:r.seat,faction:r.faction,caps:r.bounty})
 }
 return out
}
const clean=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const has=(s,t)=>!!t&&(' '+clean(s)+' ').includes(' '+clean(t)+' ')
function plan(g,id,event){
 const d=book(g)
 if(d.issued.includes(id))return
 d.issued.push(id)
 ;(g.duo.future??=[]).push({...event,id})
}
export function consequences(g,story,job){
 if(g.table?.adventure||g.pending||g.enemy||!story)return
 const w=g.world,people=knownPeople(g)
 const factions=Object.keys(w.factions)
 for(const line of sentences(story.text)){
  if(/\b(not|never|earlier|heard|previously|claims?|asks?|says|tries|fails?|remembers?|almost|refuses?)\b|n['’]t\b/i.test(line))continue
  const who=seats.find(k=>[k,g.players[k].name].some(x=>clean(line).startsWith(clean(x)+' ')))
  if(!who||job.results?.some(r=>(r.player||r.who)===who&&!r.success))continue
  const n=people.filter(x=>has(line,x.name))
  if(n.length!==1)continue
  const person=n[0].name,part=clean(line).split(' '+clean(person))[0]
  const good=/\b(spares|rescues|saves|frees|protects|stabilizes|heals|spared|rescued|saved|freed|protected|stabilized|healed)$/.test(part)
  const bad=/\b(steals from|robs|betrays|abandons|stole from|robbed|betrayed|abandoned)$/.test(part)
  if(/^(?:['’]s\b)/i.test(line.slice(line.toLowerCase().indexOf(person.toLowerCase())+person.length)))continue
  if(good===bad||/\b(while|after|before|because|if|and|but|with|from the)\b/.test(part))continue
  if(bad&&!/\b(steal|rob|betray|abandon|leave)\b/i.test(job.actions?.[who]||''))continue
  if(bad&&(!has(job.actions?.[who],person)||/\b(not|never|avoid|refuse|stop|prevent)\b|n['’]t\b/i.test(job.actions[who])))continue
  const faction=factions.find(f=>has(line,'of the '+f)||has(line,'of '+f)||has(line,'from the '+f+' faction'))
  const event={who,person,place:w.place,faction,entry:story.id,good}
  // These are potential follow-ups, never an assertion that a rumor is true.
  plan(g,'word/'+clean(person)+'/'+who+'/'+good,{...event,kind:'word',due:w.hour+6})
  plan(g,'return/'+clean(person)+'/'+who+'/'+good,{...event,kind:'return',due:w.hour+24})
 }
}
function deliver(g){
 const w=g.world,d=book(g),future=g.duo.future||[]
 for(const x of future.filter(x=>x.due<=w.hour)){
  const name=identityOf(g,x.person)
  if(g.duo.amendments?.some(a=>a.entry===x.entry&&a.target==='Story')){d.issued=d.issued.filter(id=>id!==x.id);continue}
  if(w.people[name]?.dead||g.trail?.people.some(p=>p.name===name&&p.status==='dead')||g.duo.battles?.some(b=>b.foes.some(f=>f.name===name&&f.status==='defeated')))continue
  if(x.kind==='word'){
   air(g,'Rumor','Unverified from '+nameOf(x.place)+'. '+(x.good?'They say '+x.who+' brought half a rescue squad for '+name+'. The number grows with every telling.':'Somebody says '+x.who+' sold out an entire camp. All we have is a complaint from '+name+'.'),x.entry)
   continue
  }
  const f=w.factions[x.faction]
  if(f){
   f.rep=Math.max(-5,Math.min(5,f.rep+(x.good?1:-1)))
   w.standing=[...(w.standing||[]),{name:x.faction,rep:f.rep,round:g.duo.round,quote:name+' gave an account of '+x.who+'’s actions.'}].slice(-60)
  }
  const impact=x.good?'Road warning · lower danger for 12 hours.':'Watch notice · higher danger for 12 hours.'
  const text=name+(x.good?' returns the favor with a warning for ':' has put patrols on notice about ')+x.who+'. '+nameOf(x.place)+' · '+impact+(f?' '+x.faction+' standing '+f.rep+'.':'')
  w.roadReports=[...(w.roadReports||[]).filter(e=>e.until>w.hour),{place:x.place,delta:x.good?-10:10,until:w.hour+12,entry:x.entry}].slice(-12)
  d.recoveries=[{hour:w.hour,entry:x.entry,text},...d.recoveries].slice(0,10)
  log(g,'Valley wire',text+' · From #'+x.entry,'event')
  air(g,'Road report',text,x.entry)
 }
 if(future.length)g.duo.future=future.filter(x=>x.due>w.hour)
}
function townUpdate(g){
 const w=g.world,d=book(g),day=Math.floor(w.hour/24),areas=district(w).towns
 for(const [i,f] of d.factions.entries()){
  const town=w.towns[f.base],r=areas.find(x=>x.id===f.base)
  const shortage=town?.shortage?.length>0
  const crisis=w.valley?.alerts.some(a=>a.id===f.base)
  const underPressure=shortage||crisis||f.strength<=2
  f.strain=underPressure?f.strain+1:Math.max(0,f.strain-1)
  if(!underPressure&&f.strength<10&&(i===3?day%2===0:r?.population>=4)){
   f.strength++;f.recruits++
  }
  if(shortage&&f.strength>2&&day%2===0)f.strength--
  if(f.strain>=3){
   f.term++;f.strain=0
   air(g,'Election',f.name+' leadership passes to the '+leaders[i][f.term%3]+'. Supply trouble forced a vote.')
   if(f.strength<3)f.strength=3
   const rival=d.factions.find(x=>treaty(w,x.name,f.name)==='Hostile')
   if(rival)connect(g,f.name,rival.name,'Truce','The new leadership orders a pause for relief deliveries.')
  }
  if(shortage&&town.shortage.length)air(g,'Supply desk',nameOf(f.base)+' needs '+town.shortage.join(' and ')+'. Check supplies before setting out.')
 }
 // Existing pledges, deliveries and outposts materially affect diplomacy.
 if(w.valley?.completed.length>=3&&treaty(w,'Lanterns','Pump Union')==='Neutral'&&w.factions.Lanterns.rep>=1&&w.factions['Pump Union'].rep>=1)
  connect(g,'Lanterns','Pump Union','Allied','The camps agree to escort each other’s shipments.')
 if(w.factions.Cutters.rep<=-2&&treaty(w,'Lanterns','Cutters')==='Neutral')connect(g,'Lanterns','Cutters','Hostile','Failed negotiations put the supply road at risk.')
 for(const [a,b] of d.factions.flatMap((f,i)=>d.factions.slice(i+1).map(x=>[f,x]))){
  if(treaty(w,a.name,b.name)!=='Hostile')continue
  const clash=key(a.name,b.name)
  const aPower=a.strength+(areas.find(x=>x.id===a.base)?.defense||0)
  const bPower=b.strength+(areas.find(x=>x.id===b.base)?.defense||0)
  const [winner,loser]=aPower===bPower?day%2?[a,b]:[b,a]:aPower>bPower?[a,b]:[b,a]
  loser.strength=clamp(loser.strength-2);loser.losses+=2
  winner.strength=clamp(winner.strength-1);winner.losses++
  const site=day%2?'relay':'salt'
  if(!w.valley?.outposts?.[site]?.active&&w.discovered.includes(site)&&[a.name,b.name,'Unclaimed'].includes(controlOf(w,site))){
   ;(w.control??={})[site]=winner.name
   d.fronts=[{site,hour:w.hour,pair:clash,winner:winner.name},...d.fronts.filter(f=>f.site!==site)]
  }
  air(g,'Conflict',winner.name+' won a skirmish with '+loser.name+'. Three patrol casualties.'+(d.fronts[0]?.site===site&&d.fronts[0].hour===w.hour&&d.fronts[0].pair===clash?' '+winner.name+' now controls '+nameOf(site)+'.':''))
  if(loser.strength<=2||winner.strength<=2)connect(g,a.name,b.name,'Truce','Patrols stand down to recover their wounded.')
 }
 for(const id of ['relay','salt']){
  const post=w.valley?.outposts?.[id]
  if(post?.active&&w.discovered.includes(id)&&controlOf(w,id)==='Unclaimed'){
   const name=w.towns[post.id].faction
   ;(w.control??={})[id]=name
   air(g,'Territory',name+' set up a patrol around '+post.name+'.')
  }
 }
}
export function tickFrontier(g){
 const w=g.world
 if(g.table?.adventure||!w.towns?.camp||!g.duo)return
 const d=book(g)
 if(d.last!=null&&d.last>=w.hour)return
 d.last=w.hour
 deliver(g)
 if(w.hour%24===0)townUpdate(g)
 if(w.hour%6!==0)return
 const missing=w.valley?.alerts?.find(x=>x.kind==='a missing caravan')
 if(missing)air(g,'Missing persons','The drivers bound for '+nameOf(missing.id)+' are overdue. Bring '+missing.item+' to the relief desk before the search ends.')
 const notice=wanted(g)[0]
 if(notice)air(g,'Wanted',notice.faction+' has posted '+notice.caps+' caps for '+notice.seat+'. Settle the bounty in faction territory.')
 const plea=w.valley?.alerts?.find(x=>x.until>w.hour)
 if(plea)air(g,'Emergency',nameOf(plea.id)+' reports '+plea.kind+'. Relief requested within '+(plea.until-w.hour)+' hours.')
 const forecast=w.weather==='Clear'?'Clear skies. Watch for dust on open stretches.':w.weather+' now. Next weather check in six hours.'
 air(g,'Weather',forecast+' '+(w.trader?'Kit Bell is trading at '+nameOf(w.trader.place)+'.':''))
}
export function frontierView(g){
 if(g.table?.adventure)return null
 const w=g.world,d=g.duo.frontier||init(),v=district(w)
 const factions=d.factions.map((f,i)=>({...f,leader:leaders[i][f.term%3],rep:w.factions[f.name].rep,land:w.discovered.filter(id=>controlOf(w,id)===f.name).map(nameOf),needs:w.towns[f.base]?.shortage||[]}))
 const relations=[]
 for(const [i,a] of names.entries())for(const b of names.slice(i+1)){
  const stance=treaty(w,a,b)
  if(stance!=='Neutral')relations.push({a,b,stance})
 }
 return {factions,relations,wanted:wanted(g),news:d.paper.slice(0,16),results:d.recoveries,fronts:d.fronts,orders:d.interventions.slice(-5),alerts:v.alerts,routes:v.routes,
   danger:(w.roadReports||[]).filter(x=>x.until>w.hour),leak:Math.max(0,(w.leakUntil||0)-w.hour)}
}
export function mediation(g,k,b){
 const w=g.world,d=g.duo
 check(!g.table?.adventure&&b.tableId===g.table.id&&b.roundId===d.id&&!d.job&&!g.enemy&&!g.pending&&!Object.keys(d.plans).length&&!Object.keys(g.offers).length&&g.players[k].hp,'Finish the current turn and trade before negotiating.')
 const a=w.towns[w.place]?.faction,t=b.other
 check(a&&b.place===w.place&&names.includes(t)&&t!==a&&treaty(w,a,t)==='Hostile','Visit a faction town involved in an active war.')
 check(w.factions[a].rep>=1&&w.factions[t].rep>=0,'Earn at least +1 locally and neutral standing with the other faction.')
 const p=g.players[k]
 check(p.stock.Caps>=15,'The couriers need 15 caps.')
 add(p.stock,'Caps',-15);sync(p)
 const text=k+' paid 15 caps to carry ceasefire terms from '+nameOf(w.place)+'.'
 connect(g,a,t,'Truce',text)
 const state=book(g)
 state.interventions=[...state.interventions,{hour:w.hour,text}].slice(-16)
 log(g,'Diplomacy',text+' '+a+' and '+t+' agree to a truce.','event')
}
