// Capture the engine result while the combatants still exist. The record
// travels with the campaign and its restore points, never across tables.
import {shareTactic} from './counter124.mjs'
const location=g=>g.table?.adventure?g.table.adventure.id+':'+(g.table.adventure.side||(g.table.adventure.hub?'hub-':'')+g.table.adventure.index):g.world?.place||'local'
const key=v=>String(v??'').trim().toLowerCase()
export function recordBattle(g,e,outcome,event=g.log.at(-1)?.id){
 if(!g.duo||!e||!event)return
 const history=g.duo.battles??=[]
 if(history.at(-1)?.event===event)return
 const foes=[e,...(e.others||[])].map(t=>({
  name:t.name,status:t.departed?(t.morale==='Surrendered'?'surrendered':'retreated'):t.hp===0?'defeated':'standing',
  hp:t.departed?t.remainingHP??null:t.hp
 }))
 shareTactic(g,e,event)
 history.push({event,round:g.duo.round,place:location(g),outcome,foes})
}
export function currentResult(g){
 const last=g.duo?.battles?.at(-1)
 return g.duo?.job?.reason==='combat'&&last?.round===g.duo.job.round?last:null
}
function aliases(name){
 const n=key(name),short=n.match(/\s(brute|lookout|sniper|overseer|foreman|commander|chieftain|captain|boss)$/)?.[1]
 return short?[n,short]:[n]
}
const escaped=v=>v.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')
const pattern=n=>new RegExp('(?:^|[^a-z0-9])('+escaped(n)+')(?=$|[^a-z0-9])','ig')
const other=/\b(?:another|second|different|new|fresh|other|next|replacement|third)\s+(?:[\w-]+ ){0,2}$/i
const generic=/^(?:raider|cutter|lookout|guard|bandit|robot|enemy|opponent|feral ghoul|sentry|scout|gunner|soldier|sniper|mutant|mole rat|turret|drone|ghoul|hound|brute|synth|radroach)s?(?: \d+)?$/i
function inactive(g){
 const result=currentResult(g),seen=new Set(),all=[]
 for(const b of [...(g.duo?.battles||[])].reverse()){
  for(const f of b.foes){
   if(seen.has(key(f.name)))continue
   // A generic label elsewhere need not mean the same individual.
   if(generic.test(f.name)&&b!==result&&(b.place!==location(g)||g.duo.round-b.round>2))continue
   seen.add(key(f.name))
   if(f.status==='defeated')all.push(f)
  }
 }
 return all
}
export function battleBrief(g){
 const result=currentResult(g),defeated=inactive(g)
 if(!result&&!defeated.length)return
 return {result,defeated:defeated.slice(0,32).map(f=>f.name),rule:'These rolls override older scenes, memories and plans. Defeated opponents cannot act, talk, attack or be targeted again. Give different opponents distinct identities. Retreat and surrender are not kills.'}
}
export const outcomeRules='The combatRecord is binding. Ignore older versions of that fight. If combatRecord.result is present, the fight is OVER. Dustwave supplies its closing line. Write only the aftermath, surroundings and a new decision. Do not name opponents again or replay attacks, invent player actions, loot, damage or new combat. Update options, situation, summary and memory accordingly.'
export function blockedTarget(g,name,story=''){
 const candidate=key(name)
 if(!candidate)return false
 return inactive(g).some(f=>aliases(f.name).some(n=>{
  if(candidate!==n&&candidate!=='the '+n)return false
  return !new RegExp('\\b(?:another|different|new|second|fresh|replacement|third) (?:[\\w-]+ ){0,2}'+escaped(n)+'\\b','i').test(story)
 }))
}
const action=/^(?:\s*[,—-]?\s*(?:is |still |now |suddenly |again |then |slowly |remains |keeps |starts |tries to |begins to |has |can |who |he |she |it |they |barely |somehow |back |up to )){0,5}\s*(?:alive|standing|upright|moving|breathing|on (?:his|her|its|their) feet|in (?:the )?fight|not down|not dead|doesn['’]t (?:drop|fall|go down|stay down)|won['’]t (?:drop|fall|stay down)|isn['’]t (?:down|dead)|attacks?|stagger\w*|turn\w*|reach\w*|swing\w*|grab\w*|rais\w*|charg\w*|mov\w*|open\w* fire|fire[sd]?|shoot\w*|aim\w*|reload\w*|step\w*|lung\w*|crawl\w*|block\w*|strike\w*|slash\w*|stabs?|rush\w*|stand\w*|ris\w*|gets? (?:back )?up|recover\w*|advanc\w*|clos\w* in|regain\w*|draw\w*|fight\w*|growl\w*|bark\w*|shout\w*|snarl\w*|say\w*|speak\w*|answer\w*|call\w*|warn\w*|laugh\w*|threaten\w*|scream\w*|order\w*|run\w*|grip\w*|kick\w*|bear\w* down|hauls? (?:himself|herself)|push\w* (?:himself|herself)|lifts?|emerg\w*|approach\w*|wait\w*|brandish\w*|watch\w*|tracks?|flank\w*|pursu\w*|pivots?|prepar\w*|loom\w*|dodg\w*|escap\w*|retreat\w*|flee\w*|guards?|breath\w*|towers?|locks? eyes)\b/i
const attack=/\b(?:shoot|attack|stab|charge|aim at|fire at|fight|dodge|rush|kill|shoot at|open fire on|take down|distract|talk to|negotiate with|question|ambush|strike|disarm|flank|fight off|threaten|fire on|cover|hold off|evade|avoid|stop|hide from|escape from|weapon on|knife on|knife at)\s+(?:the |that |a )?$/i
const replay=/\b(?:machete|blade|axe|hammer|fist|club) (?:comes down|swings|slashes|connects)|\b(?:ducks? under|opens? fire|fires? (?:at|on)|swings? at|lunges? at|attacks? (?:seat1|seat2)|charges? (?:seat1|seat2)|(?:doesn['’]t|won['’]t) (?:drop|go down|stay down))\b/i
function contradicts(text,names,closing){
 if(closing&&replay.test(text))return true
 for(const n of names){
  for(const m of text.matchAll(pattern(n))){
   const before=text.slice(0,m.index+m[0].length-m[1].length),after=text.slice(m.index+m[0].length)
   if(other.test(before)&&!closing)continue
   if(closing&&!/^(?:['’]s (?:body|corpse|gear|weapon|remains)|\s+(?:(?:is|lies|stays|remains|was|has been|went|fell|goes)\s+)?(?:motionless|still\b|down\b|defeated|dead\b|lifeless|unconscious|silent\b|fallen|slumped|collapsed|crumpled))/i.test(after)&&!/\b(?:defeated|fallen|dead|downed|unconscious|body of|remains of) (?:the )?$/i.test(before))return true
   if(action.test(after)||attack.test(before)||/^\s*:\s*["“A-Za-z]/.test(after)||/^['’]s (?:machete|blade|arm|hand|gun|rifle|fist|eyes?) (?:rises?|lifts?|swings?|comes? down|fires?|grabs?|reaches?|tracks?|locks?|opens?)/i.test(after))return true
  }
 }
 return false
}
function* prose(v){
 if(typeof v==='string')yield v
 else if(v&&typeof v==='object')for(const item of Object.values(v))yield* prose(item)
}
export function conflict(g,r){
 if(!r||!g.duo?.battles?.length)return false
 const end=currentResult(g),defeated=inactive(g),names=[...new Set(defeated.flatMap(f=>aliases(f.name)))]
 if(end&&(r.enemy||r.encounter||r.check||r.checks?.length))return true
 for(const e of [r.enemy].flat())if(blockedTarget(g,e?.name,r.story))return true
 if(!names.length&&!end)return false
 if(end&&end.outcome!=='victory'&&/\b(?:every (?:foe|enemy) (?:is |lies )?(?:dead|defeated)|all (?:foes|enemies) (?:are |lie )?(?:dead|defeated)|you won the fight)\b/i.test(r.story))return true
 for(const s of prose(r))if(contradicts(s,names,!!end))return true
 for(const f of [...(Array.isArray(r.facts)?r.facts:[]),...(Array.isArray(r.cast)?r.cast:[])]){
  if(blockedTarget(g,f?.name)&&[f.text,f.status,f.goal].some(v=>typeof v==='string'&&action.test(' '+v)))return true
 }
 return false
}
export function verdict(b){
 const lines=[]
 for(const [status,word] of [['defeated','down'],['retreated','gone'],['surrendered','no longer fighting']]){
  const names=b.foes.filter(f=>f.status===status).map(f=>f.name)
  if(names.length)lines.push(names.map((n,i)=>/^(?:Cutters Brute|Lookout)$/.test(n)?(i?'the ':'The ')+n:n).join(' and ')+(names.length===1?' is ':' are ')+word+'.')
 }
 if(b.outcome==='withdrawal')lines.push('The party broke contact.')
 if(b.outcome==='party down')lines.push('Both players are down and need aid.')
 return lines.join(' ')||'The encounter has ended.'
}
export function afterReply(g,r){
 const end=currentResult(g)
 if(!end)return r
 const line=verdict(end)
 const summary=(line+' '+(typeof r.summary==='string'?r.summary:'')).trim()
 const story=line+'\n\n'+r.story
 const memory=(String(r.memory||g.memory||'').slice(-1300)+'\n'+line).trim()
 return {...r,story,summary,memory,changes:[],minutes:0}
}
export function safeEnding(g){
 const b=currentResult(g)
 return {story:b.outcome==='party down'?'Who can reach you to help?':'The noise dies away. What do you do next?',changes:[],minutes:0}
}