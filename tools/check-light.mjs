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
for(let a=0;a<2;a++)for(let b=0;b<2;b++){
 const action=scenes[0].moves[0][a],assist=scenes[0].moves[1][b]
 for(let x=1;x<=20;x++)for(let y=1;y<=20;y++)for(let z=1;z<=20;z++){
  const pool=[x,y,z]
  let i=0
  const expected=combine(resolve(lead,action.skill,action.attr,action.difficulty,0,()=>pool[i++]),aidRoll(help,assist,z),action.difficulty)
  i=0
  const s=makeSession({seats,scenes,check,score,combine,die:()=>pool[i++],randomId:()=>'practice'})
  const id=s.view(one).id
  s.run(one,{op:'plan',choice:a,id})
  s.run(two,{op:'plan',choice:b,id})
  const r=s.run(one,{op:'roll',id}).result
  for(const k of ['target','hits','ok','comp','gain'])assert.equal(r[k],expected[k])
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
 run(two,'again')
 const replay=run(one,'again')
 assert.equal(replay.lead,true)
 assert.equal(replay.ap,0)
 assert.equal(replay.chapter,1)
 assert(!replay.result&&!replay.partner)
}
console.log(processed,'first-scene dice pools match campaign scoring. Both transfers, AP limits and replay passed.')
