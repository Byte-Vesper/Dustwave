// Forecast one seat in isolation. No partner declaration, model call or live mutation.
import {teamMove,teamPreview} from './tandem124.mjs'
import {planLines} from './plans122.mjs'
import {transition} from './campaign.mjs'
import {freeStarterMove} from './starter131.mjs'
import {check,str} from './game.mjs'
import {routine,steps} from './actions.mjs'
import {freeLook} from './interior.mjs'
import {attackIntent} from './engagement.mjs'
import {testGate,quietTheft} from './rulings.mjs'
import {opposedCheck} from './referee.mjs'
import {packIntent,packSummary} from './ui5/pack.mjs'
import {weatherPenalty} from './ui5/frost.mjs'


export function forecast(game,who,raw){
 const text=str(raw,1200),d=game.duo
 check(!game.pending&&!game.enemy&&!d.job&&!d.plans[who],'Reopen the action when you can plan.')
 const op=packIntent(text)
 if(op?.kind==='lookup')return {kind:'lookup',title:'Check your pack',detail:packSummary(game.players[who],op),effect:'No roll or turn. Only you see this lookup.'}
 const g=structuredClone(game)
 delete g.duo.sequences;delete g.duo.team;delete g.duo.assist
 for(const k of Object.keys(g.duo.plans))g.duo.plans[k]='Pass this turn.'
 const start=g.log.length
 try{
  const t=teamMove(g,who,text)
  if(t)return teamPreview(t)
  transition(g,who,{type:'ready',roundId:d.id,text},false,true)
  if(!g.duo.plans[who]&&!g.duo.job){
   const searched=g.duo.bodies?.find((x,i)=>x.searched&&!d.bodies?.[i]?.searched)
   if(searched)return {kind:'local',title:'Search the fallen',detail:searched.name+' · Any finds go to shared loot. Contents stay hidden until you search.',effect:'Immediate, one-time search. No story turn.'}
   const label=op?.kind==='drink'?'Drink 1 purified water':g.offers[who]&&!game.offers[who]?'Offer a trade':'Use table controls'
   const changes=[]
   for(const k of Object.keys({...game.players[who].stock,...g.players[who].stock})){
    const before=game.players[who].stock[k]||0,after=g.players[who].stock[k]||0
    if(before!==after)changes.push(k+' · '+before+' → '+after)
   }
   return {kind:'local',title:label,detail:g.log.slice(start).filter(x=>x.kind==='event').map(x=>x.text).join(' ').slice(0,360)||text,effect:'Takes effect immediately. No story turn.',changes:changes.slice(0,8)}
  }
 }catch(e){
  return {kind:'blocked',title:'Revise this action',detail:e.message,effect:'Nothing spent or submitted.'}
 }
 if(freeStarterMove(game.table?.adventure,text,game.players[who]))return {kind:'routine',title:'Free tutorial action',detail:'This lesson idea needs no skill test. Changing the action can change the risk.',effect:'Ready submits your action for this story turn.'}
 const scene=game.log.findLast(x=>x.kind==='story')?.text
 const attack=g.players[who].hp&&attackIntent(text,scene)
 if(attack)return {kind:'combat',title:'Initiate combat',detail:[attack.name||'Opponent in the scene',attack.called].filter(Boolean).join(' · '),effect:'Expect initiative if the target is active. Roll in Combat to spend ammo and resolve damage.'}
 const seq=g.duo.sequences?.[who]||g.duo.job?.sequences?.[who]
 const orders=seq?planLines(seq):steps(g,who,text).map(x=>x.qty+' × '+x.item+' → '+x.to)
 const q=testGate(g,{reason:'actions',actions:{[who]:text},sequences:seq?{[who]:seq}:undefined})?.checks[0]
 if(q){
  const tasks={Lockpick:'Pick a lock',Barter:'Negotiate a trade',Sneak:'Avoid detection',Medicine:'Assess or treat an injury',Explosives:'Handle an explosive',Repair:'Work on equipment',Speech:'Influence someone',Athletics:'Overcome an obstacle'}
  if(/\bhack\b/i.test(text))tasks.Science='Hack a system'
  if(/\b(?:scavenge|search|forage)\b/i.test(text))tasks.Survival='Search the area'
  const opposed=opposedCheck(g,q.skill,seq?.focus||text)
  const weather=weatherPenalty(g,q.attr,q.skill,text+' '+q.stakes)
  const theft=quietTheft(text)
  const title=q.source==='Published adventure'?'Adventure test':theft?'Steal the '+theft:tasks[q.skill]||q.skill+' test'
  return {kind:'test',title,detail:q.stakes,changes:orders,
   test:{...q,opposed,difficulty:q.difficulty+weather,modifier:[q.modifier,weather?'Winter weather +'+weather:''].filter(Boolean).join(' · ')},
   effect:(seq?'Earlier pack steps still count if the final test fails. ':'')+(opposed?'Opposition rolls after submission. Final difficulty depends on their successes.':'An estimate until both actions are in.')}
 }
 if(seq)return {kind:'sequence',title:'Your plan · '+orders.length+' step'+(orders.length===1?'':'s'),changes:orders,
  detail:'Pack steps resolve in order when the turn finishes.',effect:seq.focus?'The final step goes to the GM. A risk may require a roll.':'No test expected. Your partner can still act.'}
 if(orders.length)return {kind:'supply',title:'Use supplies',changes:orders,detail:'Resolve these steps in order with your partner’s action.',effect:'No skill test expected. Supplies are checked again on resolution.'}
 if(routine(text)||freeLook(g,text))return {kind:'routine',title:'Routine action',detail:'No check expected for this action.',effect:'Ready still submits a story turn.'}
 return {kind:'story',title:'Story action',detail:'No fixed test matched. Qwen will consider your wording and the scene.',effect:'A risk or an opponent could still trigger a roll or combat.'}
}
