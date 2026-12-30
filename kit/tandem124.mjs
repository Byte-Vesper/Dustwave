// Team moves are opt-in declarations. Never parse a pending declaration on load.
// The lead still rolls the normal check, including genuine published checks.
import {check,seats,skills,log} from './game.mjs'
import {reach} from './space112.mjs'
import {layout} from './interior.mjs'
import {situate,costFor} from './rulings.mjs'
import {setupChecks} from './referee.mjs'
import {weatherPenalty} from './ui5/frost.mjs'
import {attackIntent} from './engagement.mjs'
const other=k=>seats.find(x=>x!==k)
const clean=s=>s.trim().replace(/^(?:please )?(?:i(?:['’]ll| will)? )?/i,'').replace(/[.!]+$/,'').trim()
const moves={
 ambush:['Shared ambush','Sneak',['Sneak'],'Both start hidden if the ambush succeeds and combat starts here next turn.'],
 distraction:['Distraction','Speech',['Sneak','Lockpick','Science','Repair','Explosives','Athletics'],'Keep attention off your partner.'],
 boost:['Boost','Athletics',['Athletics'],'Brace your partner for a climb or crossing.'],
 cover:['Cover','Survival',['Repair','Lockpick','Science','Medicine','Explosives','Athletics','Survival','Sneak'],'Watch for danger while they work. No shot or ammo cost.'],
 intimidate:['Show of force','Athletics',['Speech'],'Back their threat with a show of strength.'],
 negotiate:['Negotiation','Speech',['Barter'],'Support their bargaining with a persuasive argument.'],
 tools:['Technical support','Repair',['Science','Explosives'],'Keep the hardware steady while they work.'],
 diagram:['Read schematics','Science',['Repair'],'Guide their repairs with the diagrams.']
}
const ambush=/^(?:set (?:up )?(?:(?:an?|the) )?(?:(?:joint|coordinated) )?ambush|lie in wait)\b/i
const danger=/\b(?:shoot|fire|kill|attack|stab|strike|spend|give|use|eat|drink|drop|reload|equip|throw|trade|pick up|take|loot|grab|buy|sell|unlock and|and then|then|otherwise|unless|might|would|maybe|never|not|don't|won't)\b|[?;"“”\n]|[.!]\s/i
function together(g,who,kind){
 const target=other(who),path=reach(g,who,target),at=layout(g).at
 check(!g.soloSeat&&!g.paths,'Team moves require shared play.')
 check(seats.every(k=>g.players[k].hp&&!g.players[k].dying),'Both players need to be able to act.')
 check(!path?.apart&&(!at.Seat1||!at.Seat2||at.Seat1===at.Seat2)&&path?.voice!=='Blocked','Meet in the same room before coordinating a move.')
 if(kind==='cover')check(path?.sight!=='Blocked','You need a clear view to cover your partner.')
}
function follower(g,who,raw){
 const action=clean(raw)
 const q=situate(g,who,action)
 const simple=/^(?:read|watch|observe|listen|look at|inspect|check|examine|wait|hold position)\b/i.test(action)
 check(action.length<=220&&!danger.test(action)&&!attackIntent(action,'')&&!/[,/]|\b(?:and|or|if|when|before|after|once|while|without|scavenge|steal|pickpocket|search|forage|collect|talk|persuade|negotiate)\b/i.test(action)&&
  (q?['Sneak','Repair','Athletics','Lockpick','Science','Explosives','Speech'].includes(q.skill)&&!q.pocket&&/^(?:sneak|creep|slip|repair|fix|climb|scale|jump|leap|pick|hack|disarm|defuse|disable|distract|intimidate|bypass|rewire|decode|reprogram)\b/i.test(action):simple),
  'Follow with one observation or one clear skill test. Submit attacks and supply changes separately.')
 return {action,q}
}
export function teamMove(g,who,raw){
 const lead=other(who),s=clean(raw),t=s.toLowerCase(),k=lead.toLowerCase()
 const cond=s.match(/^(?:if|when|once)\s+(Seat1|Seat2|my partner)\s+([^,]+?)(?:,\s*|\s+then\s+)(.+)$/i)
 if(cond){
  check([k,'my partner'].includes(cond[1].toLowerCase()),'Name the other player as the lead.')
  together(g,who,'follow')
  check(!/[?"“”]/.test(s),'Ask the GM a question separately from a conditional move.')
  const leadText=cond[2].replace(/\s+(?:successfully|first)$/i,'').trim()
  const needs=/^(?:succeeds|passes(?: (?:the|their) (?:roll|check|test))?|makes (?:the|their) (?:roll|check|test))$/i.test(leadText)?'':leadText.toLowerCase()
  check(!needs||/^(?:succeeds (?:at|in) |successfully )?(?:distracts?|hacks?|climbs?|repairs?|picks?|disarms?|sneaks?|persuades?|intimidates?|negotiates?)\b/i.test(needs)&&!danger.test(needs),'Start with “If '+lead+' succeeds,” then give your action.')
  const {action,q}=follower(g,who,cond[3])
  return {who,lead,kind:'follow',name:'On success',needs,action,skill:q?.skill,detail:'Only after '+lead+' succeeds at a skill test. On a miss you hold position.'}
 }
 if(new RegExp('^(?:if|when|once) (?:'+k+'|my partner) (?:succeeds|passes|makes the roll)\\b','i').test(s))throw Error('Use a comma after “If '+lead+' succeeds,” and add one follow-up.')
 if(!t.includes(k)&&!t.includes('my partner'))return
 const a=t.replace(/\bmy partner\b/g,k).replace(new RegExp('\\b'+k+'\\b','g'),'partner')
 const kind=/^(?:cover partner|watch partner['’]s back|keep watch for partner)\b/.test(a)?'cover':
  /^(?:give partner a boost|boost partner|help partner (?:climb|over|up))\b/.test(a)?'boost':
  /^(?:help partner (?:set (?:up )?(?:an? )?ambush|lie in wait)|set (?:up )?(?:an? )?(?:joint |coordinated )?ambush (?:with|for) partner)\b/.test(a)?'ambush':
  /^(?:distract\b.*|create a distraction|cause a distraction) (?:for partner|so partner can|while partner)\b/.test(a)?'distraction':
  /^(?:back partner (?:up )?(?:in|during) (?:the )?negotiations?|help partner (?:negotiate|haggle|bargain|barter))\b/.test(a)?'negotiate':
  /^(?:help partner intimidate|back partner up (?:with a show of force|to intimidate)|stand (?:beside|behind) partner (?:to intimidate|menacingly))\b/.test(a)?'intimidate':
  /^(?:hold the wiring steady for partner|help partner with the hardware)\b/.test(a)?'tools':
  /^(?:read the schematics for partner|guide partner through the schematics)\b/.test(a)?'diagram':''
 if(!kind)return
 check(!danger.test(kind==='boost'?s.replace(/^give /i,''):s)&&!/\b(?:and|if|or|but|before|after)\b/i.test(s),'Use one supporting move. Keep attacks and other actions separate.')
 together(g,who,kind)
 const [name,skill,compatible,detail]=moves[kind]
 return {who,lead,kind,name,skill,compatible,detail}
}
export function teamPreview(t){
 return {kind:'team',title:t.name+' · '+t.lead+' leads',detail:t.detail,
  changes:t.kind==='follow'?[t.lead+' rolls first',t.who+' · '+(t.skill?t.skill+' test':'Observe')+' · '+t.action]:
  [t.who+' · '+(t.kind==='cover'?'P':skills[t.skill])+' + '+t.skill+' · 1d20',t.lead+' · '+t.compatible.join(' / ')],
  effect:t.kind==='follow'?'If the first roll fails, no second roll or automatic pack action.':'Your successes count if the lead rolls at least one. Complications always count. Both players use their actions.'}
}
const current=(job,k)=>job.sequences?.[k]?.focus??job.actions[k]
export function linkTeam(g,job,t){
 together(g,t.who,t.kind)
 const text=clean(current(job,t.lead)||'')
 check(!job.assist&&text&&!attackIntent(text,''),'Choose one lead and a skill test. Attacks need a separate turn.')
 check(!/\b(?:if|unless|maybe|could|might|would|should)\b|[?"“”]/i.test(text),'Use a definite lead action for this team move.')
 const q=situate(g,t.lead,text)
 check(q,'The lead needs a specific skill test. Revise your draft or withdraw the team move.')
 if(t.kind==='follow'){
  if(t.needs){
   const stem=x=>x.toLowerCase().replace(/^(?:succeeds (?:at|in) |successfully )/,'').replace(/^(\w+?)s\b/,'$1').replace(/\b(?:the|a|an)\b\s*/g,'').trim()
   check(stem(t.needs)===stem(text),'The declared condition does not match the lead action. Agree on a target or use “If '+t.lead+' succeeds,”.')
  }
 }else{
  check(t.compatible.includes(q.skill)&&(t.kind!=='ambush'||ambush.test(text))&&(t.kind!=='intimidate'||/\b(?:intimidate|threaten|scare)\b/i.test(text))&&
   (t.kind!=='boost'||/\b(?:climb|scale|jump|leap|vault)\b/i.test(text)),t.name+' needs a matching lead action. Agree on a plan or withdraw the support move.')
  job.assist={who:t.who,skill:t.skill,...(t.kind==='cover'?{attr:'P'}:{})}
 }
 job.team={...t,leadSkill:q.skill}
 log(g,'Team',t.name+' · '+t.lead+' leads with '+q.skill+' · '+t.who+(t.kind==='follow'?' waits for success':' helps with '+t.skill+' (1d20)'),'event')
}
// Run only after a final result (including the player's cost choice). In
// particular, do not draw opposed dice for a follow-up before the trigger.
export function triggerFollow(g,result){
 const d=g.duo,j=d.decision,t=j?.team
 if(t?.kind!=='follow'||t.lead!==result?.player||t.resolved)return false
 t.resolved=result.success?'proceed':'held'
 if(!result.success){
  j.actions[t.who]='Pass this turn.'
  delete t.action;delete t.needs
  log(g,'Team',t.lead+' missed · '+t.who+' holds position. No follow-up.','event')
  return false
 }
 const {action,q}=follower(g,t.who,t.action)
 j.actions[t.who]=action
 log(g,'Team',t.lead+' succeeded · '+t.who+' follows up'+(q?' with '+q.skill:'')+'.','event')
 if(!q)return false
 const {difficulty,...rest}=q
 const req={...rest,who:t.who,diff:difficulty,modifier:q.modifier||'',cost:difficulty>0&&difficulty<=3?costFor(q):undefined}
 setupChecks(g,[req],{...j,reason:'actions'})
 const inc=weatherPenalty(g,q.attr,q.skill,action+' '+q.stakes)
 if(inc){req.diff+=inc;req.modifier=[req.modifier,'Winter weather +'+inc+' · p. 27'].filter(Boolean).join(' · ')}
 g.pending=req
 return true
}
export const teamRules='turn.team is binding. Name both players, the lead outcome and the specific contribution. An assisted check is a single outcome. Never grant another roll, spend ammo or add an attack for support. For follow, held means the partner stayed put and did nothing else. Proceed means use the separate follow-up result or only what is directly observable. Keep failed moves failed. No additional rolls.'

