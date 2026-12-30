import {supplyRun,searched} from './rulings.mjs'
import {randomInt} from 'node:crypto'
import {log,seats,check,resolve} from './game.mjs'
import {grantXP} from './characters.mjs'
import {actionCap,vitals} from './ui4/items.mjs'
import {derived} from './ui4/creation.mjs'

// Core 15–19, 315. Use the explicit GM AP alternative, never undo a success.
export function complications(g,who,n){
 if(!n)return
 g.gm+=n
 log(g,'Table',who+' · '+n+' complication'+(n===1?'':'s')+' → +'+n+' GM AP instead of a new setback.','event')
}
export function account(g,who,r,exposed=false){
 const pos=exposed&&g.enemy?.field?.positions[who]
 let remaining=r.comp
 if(remaining>0&&pos?.cover){
  pos.cover=false;remaining--
  log(g,'Table',who+' · Firing complication · forced out of cover. The shot still resolves.','event')
 }
 complications(g,who,remaining)
 const gain=Math.min(Math.max(0,actionCap(g)-g.ap),Math.max(0,r.gain-(g.players[who]?.fatigue||0)))
 g.ap+=gain
 return gain
}
export function oppose(g,who,skill,roll=n=>randomInt(1,n+1),name=''){
 const bar=skill==='Barter',tn=bar?11:10,vs=bar?'Barter':'Survival',attr=bar?'C':'P'
 const r=resolve({[attr]:tn-3,ranks:{[vs]:3},tags:[]},vs,attr,0,0,roll)
 const opponent=name||(bar?'Trader':'Lookout')
 log(g,opponent,'Opposes '+who+' · '+vs+' · '+r.hits+' successes','roll',{dice:r.dice,label:attr+' + '+vs+' · Target '+tn})
 if(r.comp){
  const gain=Math.min(actionCap(g)-g.ap,r.comp)
  g.ap+=gain;log(g,'Table','NPC complication · +'+gain+' party AP','event')
 }
 return {opponent,skill:vs,dice:r.dice,hits:r.hits}
}
export function opposedCheck(g,skill,t){
 return !g.table?.adventure&&(skill==='Barter'||skill==='Sneak'&&/\b(?:guards?|patrol|sentr(?:y|ies)|watchman|lookout|raiders?|pickpocket|steal from|past [A-Z]\w+|brute|cutters?)\b/.test(t.replace(/\b(?:Guard|Patrol|Sentry|Lookout|Brute|Cutters)\b/g,x=>x.toLowerCase())))
}
export function setupChecks(g,requests,job){
 if(g.table?.adventure||job.reason!=='actions')return
 const actions=job.actions||{}
 if(!job.assist&&requests.length===2&&requests[0].skill===requests[1].skill&&['Sneak','Survival','Athletics','Repair','Science','Medicine'].includes(requests[0].skill)&&Object.values(actions).some(t=>/\b(together|as a team|side by side|both of us|as a group|help each other)\b/i.test(t))){
  const [lead,helper]=requests.sort((a,b)=>{const score=x=>g.players[x.who][x.attr]+g.players[x.who].ranks[x.skill];return score(b)-score(a)})
  if(g.players[helper.who].hp&&g.players[lead.who].hp){
   job.assist={who:helper.who,skill:helper.skill}
   requests.pop()
   log(g,'Table','Group test · '+lead.who+' leads, '+helper.who+' assists with 1d20.','event')
  }
 }
 for(const q of requests){
  const t=actions[q.who]||''
  if(opposedCheck(g,q.skill,t)){
   q.opposed=oppose(g,q.who,q.skill)
   const adj=q.pocket?(q.pocket>=3?-1:0):q.modifier?q.diff-1:0
   q.diff=Math.max(0,Math.min(5,q.opposed.hits+adj))
   q.modifier=[q.opposed.opponent+' rolled '+q.opposed.hits,q.modifier].filter(Boolean).join(' · ')
   if(!q.diff)delete q.cost
  }
 }
}
const cleanText=(v)=>String(v||'').replace(/[.*+?^$()|[\]\\]/g,'\\$&')
const positive=/\b(?:finds?|found|discovers?|reveals?|gains?|pockets?|takes?|bags?|stows?|collects?|recovers?|salvages?|secures?|receives?|obtains?|gets?|picks? up|acquires?|adds?|loots?|earns?|unlocks?|repairs?|restores?|heals?|stabilizes?|succeeds?|works?|opens?|access granted|disarms?|bypasses?|convinces?|agrees?|safe passage|undetected|unseen|slips? past|sn[e]aks? past)\b/i
const negative=/\b(?:fail\w*|cannot|can't|can't|couldn't|doesn['’]t|didn['’]t|not|nothing|no|never|won['’]t|unable|remains? locked|without finding|refuses?|still locked)\b/i
export function failedSeats(g){
 const job=g.duo?.job
 if(job?.reason!=='checks')return []
 const failed=(job.results||[]).filter(x=>x.success===false).map(x=>x.player)
 if(failed.length&&job.assist)failed.push(job.assist.who)
 return failed
}
export function allowedOutcome(g,row){
 const run=supplyRun(g)
 if(run&&['gain','loot','take'].includes(String(row.action).trim().toLowerCase())&&(row.player===run.player||row.player===g.duo.job.assist?.who||!g.duo.job.results.some(x=>x.player===row.player&&x.success)))return false
 const failed=failedSeats(g)
 if(!failed.length)return true
 if(['gain','loot','take','heal','equip'].includes(String(row.action).trim().toLowerCase())){
  const permitted=g.duo.job.results.some(x=>x.success&&x.player===row.player)
  return permitted&&!failed.includes(row.player)&&(!row.to||!failed.includes(row.to))
 }
 return true
}
// Mechanical changes are filtered independently of the prose, including the
// bookkeeping retry and locally inferred pickups. Keep unrelated successes.
export function enforce(g,r){
 const job=g.duo.job,failed=failedSeats(g)
 if(!job?.results?.length||job.reason!=='checks'||typeof r?.story!=='string')return r
 const ok=job.results.filter(x=>x.success),bad=job.results.filter(x=>!x.success)
 const mentions=(line,s)=>new RegExp('\\b(?:'+cleanText(s)+'|'+cleanText(g.players[s].name)+')\\b','i').test(line)
 const run=supplyRun(g)
 const lost=[],parts=r.story.split(/(?<=[.!?])\s+|\n+/)
 const kept=parts.filter(line=>{
  const good=ok.filter(x=>mentions(line,x.player)),wrong=failed.some(s=>mentions(line,s))
  const claims=positive.test(line)&&!negative.test(line)
  if(run&&(!good.length||mentions(line,run.player))&&/\b(?:finds?|found|took|takes?|pockets?|bags?|collects?|stows?|picks? up|recovers?|salvages?|gets?|receives?|supplies|loot|stash|cache)\b/i.test(line)&&(!negative.test(line)||run.success&&!searched(g))){
   lost.push(line);return false
  }
  if(failed.length&&claims&&(wrong||!good.length)||good.length&&!wrong&&/\b(?:fails? (?:the|to)|test failed|roll failed|cannot manage to|unsuccessful)\b/i.test(line)){
   lost.push(line);return false
  }
  return true
 })
 if(!lost.length&&!failed.length&&!run)return r
 const copy={...r}
 if(Array.isArray(r.changes))copy.changes=r.changes.filter(x=>x&&allowedOutcome(g,x))
 if(run)delete copy.milestone
 if(failed.length){
  delete copy.milestone;delete copy.discover;delete copy.reputation;delete copy.control
  if(!ok.length){
   if(Array.isArray(r.facts))copy.facts=r.facts.filter(f=>f&&(!positive.test(f.text)||negative.test(f.text)))
   for(const k of ['records','resolution','objectives','reward','roadResolved','threads','progress','advance','quest','quests','complete','outcome','cache','discoveries'])delete copy[k]
  }
 }
 if(lost.length){
  const lead=job.results.map(x=>x.player+' · '+x.skill+' '+(x.success?'succeeded':'failed')+(x.acceptedCost?' · '+x.acceptedCost:'')).join('\n')
  copy.story=(lead+'\n'+(kept.join(' ').trim()||'The result stands. What do you do next?')).slice(0,4800)
  copy.summary=copy.story.slice(0,400)
  for(const k of ['facts','memory','private','situation','options','decision','personal','records','radio'])delete copy[k]
 }
 return copy
}
const challenge=[[5,10,15],[8,17,25],[12,24,36],[15,31,45],[19,38,57],[22,45,67],[26,52,78],[30,60,90],[33,67,100],[37,74,111],[40,81,121],[44,88,132],[47,95,142],[51,102,153],[54,109,163],[58,116,174],[61,123,184],[65,130,195],[68,137,205],[72,144,216]]
const level=g=>Math.max(1,...seats.map(s=>g.players[s].level||1))
export function challengeXP(g,job){
 if(g.table?.adventure||job.reason!=='checks')return
 for(const r of job.results||[]){
  if(!r.success||!Number.isInteger(r.difficulty)||r.difficulty<3||r.difficulty>5)continue
  const key=[g.world.place,r.skill,String(job.actions?.[r.player]||'').toLowerCase().replace(/\W+/g,' ').trim()].join('|')
  const done=g.duo.challenges??=[]
  if(done.includes(key))continue
  done.push(key)
  const n=level(g),i=r.difficulty-3
  grantXP(g,challenge[Math.min(n,20)-1][i]+Math.max(0,n-20)*[4,7,11][i],r.skill+' D'+r.difficulty)
 }
}
export function milestone(g,name,major=false){
 const n=level(g)
 const xp=n<=20?10*n*(n+1):4200+(n-20)*20
 grantXP(g,xp*(major?2:1),name)
 for(const s of seats)g.players[s].luck=derived(g.players[s]).luck
 log(g,'Table','Quest milestone · Luck refreshed for both players.','event')
}
export function useMinor(g,who,what){
 const e=g.enemy
 check(e?.turn===who&&g.players[who].hp,'Wait for your turn.')
 const pos=e.field.positions[who],used=pos.minors??Number(!!pos.minor)
 check(used<2,'Both minor actions are spent.')
 if(used){
  check(g.ap>=1,'A second minor action needs 1 AP.')
  g.ap--;log(g,who,what+' · second minor action −1 AP','event')
 }
 pos.minors=used+1;pos.minor=true
}
export function interrupt(g,who){
 const e=g.enemy,p=g.players[who]
 check(e&&e.index>=0&&e.turn!==who&&p.hp&&p.luck>0&&e.order.indexOf(who)>e.index&&!e.second&&!e.field.positions[e.turn].minor&&!e.interrupt,'Only before the next player acts, once per round.')
 e.interrupt={resume:e.turn,early:who};e.turn=who;p.luck--
 Object.assign(e.field.positions[who],{minor:false,minors:0,moved:false})
 log(g,who,'Lucky timing · −1 Luck to act now instead of later this round.','event')
}

