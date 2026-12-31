// Compare the standalone dice pool with the rules used by a full campaign.
import assert from 'node:assert/strict'
import {practice,scenes,makeSession} from '../kit/practice140.mjs'
import {check,resolve,seats} from '../kit/game.mjs'
import {aidRoll,combine,score} from '../kit/ui5/team.mjs'
const [one,two]=seats
const lead={I:8,C:8,tags:['Repair','Speech'],ranks:{Repair:3,Speech:2}}
const help={E:7,I:8,tags:['Survival','Science'],ranks:{Survival:3,Science:3}}
const punch={skill:'Unarmed',attr:'E'}
const fighter={E:7,ranks:{Unarmed:3},tags:[]}
assert.equal(aidRoll(fighter,punch,19).complications,0)
assert.equal(aidRoll({...fighter,traits:['Heavy Handed']},punch,19).complications,1)
assert.equal(aidRoll(fighter,punch,20).complications,1)
let processed=0
for(const driver of [0,1])for(const operator of [0,1])
for(let a=0;a<3;a++)for(let b=0;b<2;b++){
 const action=scenes[0].moves[0][a],assist=scenes[0].moves[1][b]
 const driverSheet={...lead,I:driver?8:10,C:driver?10:8}
 const partnerSheet={...help,E:operator?9:7,I:operator?8:10}
 for(let x=1;x<=20;x++)for(let y=1;y<=20;y++)for(let z=1;z<=20;z++){
  const pool=[x,y,z]
  let i=0
  const expected=combine(resolve(driverSheet,action.skill,action.attr,action.difficulty,0,()=>pool[i++]),aidRoll(partnerSheet,assist,z),action.difficulty)
  i=0
  const s=makeSession({seats,scenes,check,score,combine,die:()=>pool[i++],randomId:()=>'practice'})
  const id=s.view(one).id
  s.run(one,{id,op:'background',choice:driver})
  s.run(two,{id,op:'background',choice:operator})
  if(a===2)for(const k of seats)s.run(k,{op:'signal',id})
  s.run(one,{op:'plan',choice:a,id})
  s.run(two,{op:'plan',choice:b,id})
  const r=s.run(one,{op:'roll',id}).result
  for(const k of ['target','hits','ok','comp','gain'])assert.equal(r[k],expected[k])
  assert.equal(r.assist.target,expected.assist.target)
  assert.equal(r.assist.counted,expected.assist.counted)
  assert.equal(r.points.reduce((n,v)=>v+n,0)+r.assist.counted,r.hits)
  assert.equal(i,3)
  processed++
 }
}
for(const result of ['miss','close','bonus']){
 const first=result==='miss'?[19,20,1]:result==='bonus'?[1,1,1]:[9,12,18]
 const dice=[...first,3,11,20,6]
 const session=practice(()=>dice.shift())
 let id=session.view(one).id
 const run=(who,op,choice,extra)=>session.run(who,{id,op,choice,extra})
 run(one,'background',1);run(two,'background',1)
 run(one,'plan',0);run(two,'plan',1)
 assert.throws(()=>run(one,'roll',undefined,1))
 const initial=run(one,'roll')
 assert.equal(initial.result.ok,result!=='miss')
 assert.equal(initial.result.gain>0,result==='bonus')
 run(two,'again')
 assert.equal(run(two,'read').chapter,1)
 const next=run(one,'again')
 assert.equal(next.chapter,2)
 assert.equal(next.lead,false)
 assert.equal(next.onFoot,result==='miss')
 assert.equal(next.ap,initial.result.gain)
 assert.throws(()=>run(one,'plan',0))
 id=next.id
 run(one,'plan',0);run(two,'plan',1)
 for(const bad of [-1,2,true,'1'])assert.throws(()=>run(two,'roll',undefined,bad))
 assert.throws(()=>run(one,'roll'))
 if(!next.ap)assert.throws(()=>run(two,'roll',undefined,1))
 const r=run(two,'roll',undefined,next.ap?1:0).result
 assert.equal(r.dice.length,next.ap?3:2)
 assert.equal(r.spent,next.ap?1:0)
 assert.equal(r.hits,3+(next.ap?1:0))
 assert.throws(()=>run(two,'roll'))
 assert.deepEqual(run(one,'read').result,r)
 assert.throws(()=>run(two,'again'))
 const vote=(who,choice,revision=0)=>session.run(who,{op:'vote',id,choice,revision})
 vote(one,0)
 assert.equal(session.view(two).decision.other,null)
 vote(two,1)
 assert(session.view(one).decision.conflict)
 assert.throws(()=>vote(one,1))
 vote(one,1,1)
 assert.throws(()=>run(one,'again'))
 dice.splice(0,dice.length,1,1)
 session.run(two,{id,op:'backing',choice:3,revision:0})
 session.run(one,{id,op:'strike',choice:2,revision:1})
 assert.equal(session.view(one).decision.kept,false)
 assert.equal(session.view(two).decision.kept,true)
 assert.throws(()=>vote(two,0,2))
 run(two,'again')
 const replay=run(one,'again')
 assert.equal(replay.lead,true)
 assert.equal(replay.ap,0)
 assert.equal(replay.chapter,1)
 assert(!replay.result&&!replay.partner)
}
console.log(processed,'first-scene dice pools match campaign scoring. Both transfers, AP limits and replay passed.')

// Cover all bridge and clinic pairs with a clean pass, a miss, and
// complications on either die pool. Only a mutually accepted route can finish.
const faces=[[1,1,1],[19,19,19],[1,20,19],[19,19,20]]
let routes=0
for(const road of [0,1,2])for(const rescue of [true,false])
for(const radio of [true,false])for(const scrub of [true,false])
for(const bridge of faces)for(const clinic of faces)
for(const tips of [true,false])for(const destination of [0,1,2]){
 const pool=bridge.concat(clinic),s=practice(()=>pool.shift())
 const op=(who,op,choice,revision=0)=>s.run(who,{id:s.view(who).id,op,choice,revision})
 const hidden=(seat,other)=>{
  const mine=JSON.stringify(s.view(seat)),theirs=s.view(other)
  assert(!mine.includes(theirs.promise)&&!mine.includes(theirs.clue))
 }
 op(one,'background',0);op(two,'background',1)
 hidden(one,two);hidden(two,one)
 assert.throws(()=>op(one,'plan',2))
 op(one,'signal')
 assert.equal(s.view(two).signal,s.view(one).tip)
 assert.throws(()=>op(one,'signal'))
 assert.throws(()=>op(one,'plan',2))
 op(two,'signal')
 assert.throws(()=>op(two,'plan',2))
 op(two,'plan',rescue?0:1)
 assert.equal(s.view(one).joint,null)
 op(one,'plan',road)
 const first=op(one,'roll').result
 const alert=road===0||bridge.includes(20)
 const saved=(bridge[0]===1?road===2?2:3:rescue?1:2)-Number(alert&&!rescue)
 assert.equal(first.outcome.alert,alert)
 assert.equal(first.outcome.toll,Number(alert&&!rescue))
 assert.equal(first.outcome.cargo,saved)
 assert.equal(s.view(one).voice.key,rescue?'nix':'ruth')
 assert.equal(s.view(one).voice.line,s.view(two).voice.line)
 assert.equal(s.view(two).voice.line.includes('pay a case'),!rescue&&alert)
 assert.equal(first.outcome.truck,bridge[0]===1&&road!==2)
 assert.throws(()=>op(two,'vote',0))
 op(one,'again');op(two,'again')
 assert.equal(s.view(two).signal,'')
 assert.equal(s.view(two).cargo,saved)
 hidden(two,one)
 op(two,'signal')
 if(tips)op(one,'signal')
 op(one,'plan',scrub?0:1);op(two,'plan',radio?0:1)
 const p=op(two,'roll'),v=p.decision,r=p.result.outcome
 const cargo=saved-Number(scrub&&clinic[0]!==1&&saved>1)
 assert.equal(r.cargo,cargo)
 assert.equal(p.voice.key,'mae')
 assert.equal(p.voice.line.includes('move the ward'),radio&&!scrub)
 assert.equal(p.voice.line.includes('warm case'),!!r.lost)
 assert(!/undefined|null/.test(p.result.story+p.voice.line))
 assert.equal(r.patrol,alert||clinic.includes(20))
 assert.equal(r.exposed,radio&&!scrub)
 assert.equal(v.choices.length,tips&&cargo>=2?3:2)
 assert.equal(pool.length,0)
 if(destination===2&&v.choices.length===2){
  assert.throws(()=>op(two,'vote',2))
  assert(v.blocked)
  continue
 }
 if(destination===2)assert.equal(v.choices[2].cost.includes('two permanent'),r.patrol)
 for(const bad of [true,'1',-1,3])assert.throws(()=>op(one,'vote',bad))
 op(two,'vote',destination)
 assert.equal(s.view(one).decision.other,null)
 assert.throws(()=>op(two,'vote',destination))
 op(two,'undoVote')
 assert(!s.view(one).decision.partnerVoted)
 op(one,'vote',destination)
 const agreed=op(two,'vote',destination)
 assert.equal(agreed.decision.final,null)
 assert(!agreed.decision.conflict)
 assert.deepEqual(agreed.contacts.map(c=>c.ok),[rescue,!r.exposed,destination!==1])
 assert.equal(agreed.fight.armor,r.patrol?2:1)
 assert.throws(()=>op(one,'again'))
 assert.throws(()=>op(one,'backing',3))
 assert.throws(()=>op(two,'strike',0))
 for(const [i,contact] of agreed.contacts.entries())if(!contact.ok)assert.throws(()=>op(two,'backing',i))
 const index=agreed.contacts.findIndex(c=>c.ok)
 const backing=op(two,'backing',index<0?3:index)
 assert.equal(backing.fight.armor,index===0?0:r.patrol?2:1)
 assert.equal(backing.fight.ammo,index===2?4:2)
 assert.equal(backing.fight.mast,index===1?7:index===-1?5:4)
 assert.throws(()=>op(one,'strike',2,0))
 pool.push(1,1)
 op(one,'strike',2,1)
 const v2=s.view(two).decision
 assert.throws(()=>op(one,'strike',2,1))
 assert(!pool.length)
 assert.equal(v2.final.choice,destination)
 assert.match(s.view(one).fight.beat,/Rowan cuts the feed/)
 assert.equal(s.view(one).fight.beat,s.view(two).fight.beat)
 assert.equal(v2.final.creek,destination===0?cargo:destination===2?1:0)
 assert.equal(v2.final.creek+v2.final.ward,cargo)
 assert.equal(v2.kept,destination!==0)
 assert.equal(s.view(one).decision.kept,destination!==1)
 assert.deepEqual(v2.final,s.view(one).decision.final)
 assert.throws(()=>op(two,'undoVote',null,v2.revision))
 hidden(two,one);hidden(one,two)
 op(two,'again')
 const replay=op(one,'again')
 assert.equal(replay.cargo,3)
 assert(!replay.sent&&!replay.signal&&!replay.decision&&!replay.joint&&!replay.fight&&!replay.crew.ready&&!replay.contacts.length)
 routes++
}
for(const seat of seats){
 const s=practice(()=>1)
 const solo=(op,choice,revision=0)=>s.run(seat,{demo:true,id:s.view(seat,true).id,op,choice,revision})
 solo('background',0)
 assert.throws(()=>solo('aid',1))
 solo('signal');solo('plan',2)
 solo('aid',1);solo('withdraw')
 solo('plan',1);solo('aid',0)
 assert.equal(solo('roll').result.outcome.cargo,3)
 solo('again')
 solo('signal');solo('plan',0);solo('roll')
 solo('vote',2)
 solo('backing',0)
 assert.equal(solo('strike',2,1).decision.kept,true)
 assert(!s.view(one).sent&&!s.view(two).result)
}
console.log(routes,'completed story paths, cargo, locked routes, private tips, votes and solo practice passed.')

// Cover the whole combat tutorial using the same damage helper as the campaign.
// Keep the first two scenes and votes fixed, then branch across both turns.
function atMast(call,faces=[]){
 const q=[1,1,1,1,1,1,...faces]
 const s=practice(sides=>{
  const n=q.shift()
  assert(n>0&&n<=sides,'Bad or unexpected die')
  return n
 })
 const move=(k,op,choice,revision=0)=>s.run(k,{id:s.view(k).id,op,choice,revision})
 move(one,'background',1);move(two,'background',0)
 for(const [i,k] of [one,two].entries()){
  move(one,'signal');move(two,'signal')
  move(one,'plan',0);move(two,'plan',0)
  move(k,'roll')
  if(!i){move(one,'again');move(two,'again')}
 }
 move(two,'vote',2);move(one,'vote',2)
 const before=s.view(one)
 assert(before.contacts.every(c=>c.ok))
 assert.throws(()=>move(two,'backing',4))
 assert.throws(()=>move(two,'backing',-1))
 const armed=move(two,'backing',call)
 assert.equal(armed.fight.actor,one)
 assert.equal(armed.fight.choices[0].target,13)
 assert.equal(armed.fight.choices[2].target,11)
 assert.throws(()=>move(two,'backing',0))
 assert.throws(()=>move(two,'strike',1,1))
 assert.throws(()=>move(one,'strike','1',1))
 assert.throws(()=>move(one,'strike',3,1))
 assert.throws(()=>move(one,'vote',0,1))
 return {move,s,armed,q}
}
for(const call of [0,1,2,3]){
 const {move,s,armed,q}=atMast(call,[19,20,19,19,1,10])
 const r=move(one,'strike',1,1)
 const f=r.fight
 assert(!f.finished&&f.actor===two&&f.log[0].roll.comp)
 assert.equal(f.mast,call===1?7:call===3?5:4)
 assert.equal(f.ammo,call===2?2:0)
 assert.equal(f.choices[2].target,13)
 assert.equal(f.choices[1].available,call===2)
 if(call!==2)assert.throws(()=>move(two,'strike',1,2))
 assert.throws(()=>move(one,'strike',1,1))
 assert.throws(()=>move(one,'strike',2,2))
 assert.throws(()=>move(two,'strike',2,1))
 assert.deepEqual(f,s.view(two).fight)
 const last=move(two,'strike',2,2)
 assert(last.fight.finished&&last.fight.ending.notes.length===3)
 assert.equal(last.fight.gun,0)
 assert.equal(last.fight.log[1].counter,null)
 assert.equal(last.decision.final.creek,1)
 assert.throws(()=>move(two,'strike',2,3))
 assert.equal(q.length,0)
 assert.equal(armed.fight.ammo,call===2?4:2)
}
{
 const {move,q}=atMast(0,[13,17,2,2,2])
 const f=move(one,'strike',0,1).fight
 assert(f.finished&&f.gun===0&&f.log[0].roll.damage.total===6&&f.ammo===1)
 assert.equal(f.log[0].counter,null)
 assert.equal(q.length,0)
}
{
 const {move,q}=atMast(1,[6,17,6,4,5,20,18,20,19,12,19,1,2,3,4,5])
 const r=move(one,'strike',0,1).fight
 assert.equal(r.log[0].roll.damage.total,0)
 assert.equal(r.log[0].roll.damage.effects,2)
 assert(r.log[0].counter.comp&&r.gun===3)
 const f=move(two,'strike',2,2).fight
 assert.equal(f.log[1].counter.damage.dice.length,5)
 assert(f.finished&&f.mast===3&&f.gun===3)
 assert.equal(q.length,0)
}
{
 const {move,q}=atMast(3,[18,16,1,1,2,2,2,2])
 const p=move(one,'strike',1,1)
 assert(p.fight.finished&&p.fight.mast===0&&p.fight.ending.title==='A quieter dawn')
 assert.equal(p.decision.final.creek+p.decision.final.ward,3)
 assert.equal(q.length,0)
}
console.log('All four support choices, depleted ammo, stale turns, armor, damage, complications and mast loss passed.')

// An earned shortcut with a visible cost. No access before sharing both tips,
// no free second favor and no change to the number of medical cases.
let diversions=0
for(const rescue of [true,false])for(const route of [0,1,2])for(const aid of [0,1])
for(const roll of [[1,1,1],[19,19,19],[1,20,1],[20,20,20]])for(const choice of [0,1]){
 const faces=[1,1,1,...roll],s=practice(()=>faces.shift())
 const run=(who,op,choice,revision=0)=>s.run(who,{id:s.view(who).id,op,choice,revision})
 run(one,'background',0);run(two,'background',1)
 run(one,'signal');run(two,'signal')
 run(one,'plan',route);run(two,'plan',rescue?0:1)
 const cargo=run(one,'roll').result.outcome.cargo
 run(one,'again');run(two,'again')
 run(two,'signal')
 assert.throws(()=>run(two,'plan',2))
 run(one,'signal')
 if(!rescue){assert.throws(()=>run(two,'plan',2));continue}
 run(one,'plan',aid);run(two,'plan',2)
 const p=run(two,'roll'),r=p.result.outcome
 assert.equal(r.cargo,cargo);assert(r.diversion&&!r.exposed&&!r.lost)
 assert.equal(r.patrol,!p.result.ok||!!p.result.comp)
 assert.equal(r.path,'Bridge code')
 assert.deepEqual(p.result,s.view(one).result)
 assert(!p.contacts[0].ok&&p.contacts[1].ok)
 assert(!faces.length)
 run(one,'vote',choice);run(two,'vote',choice)
 assert.throws(()=>run(two,'backing',0))
 const armed=run(two,'backing',1)
 assert.equal(armed.fight.mast,7)
 assert.equal(armed.fight.armor,r.patrol?2:1)
 diversions++
}
console.log(diversions,'bridge-code outcomes, failed unlocks, patrol diversion, shared cargo and spent favors passed.')
