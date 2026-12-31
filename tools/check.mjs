// Run from the repository root. No service or game data is needed.
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const base=resolve('kit')
const load=f=>import(pathToFileURL(join(base,f+'.mjs')).href)
const manifest=readFileSync(join(base,'SHA256SUMS'),'utf8').trimEnd().split('\n')
assert.equal(manifest.length,162)
for(const line of manifest){
 const f=line.slice(66)
 assert(!f.includes(".."))
 assert.match(f,/^(?:(?:ui4|ui5)\/)?[a-z0-9_ .-]+$/i)
 assert.equal(createHash('sha256').update(readFileSync(join(base,f))).digest('hex'),line.slice(0,64),f)
}
await import('./check-light.mjs')
await import('./check-narration.mjs')
await import('./check-story.mjs')
await import('./check-continuity.mjs')
const {practice}=await load('practice140')
const {playtest,scenarios}=await load('playtest133')
const {pairSweep}=await load('pairs140')
const {seats}=await load('game')
assert.deepEqual(seats,['Seat1','Seat2'])
assert.deepEqual(scenarios.map(s=>s.id),['dead-air'])
const [a,b]=seats
const dice=[18,20,1]
const pair=practice(()=>dice.shift()),id=pair.view(a,false).id
const call=(who,op,choice)=>pair.run(who,{op,choice,id})
assert.throws(()=>call('unknown','read'))
assert.throws(()=>call(b,'again'))
assert.throws(()=>call(b,'plan',0))
call(a,'background',0)
call(a,'reselect')
call(a,'background',1)
assert.throws(()=>call(a,'background',0))
assert.throws(()=>call(b,'background','1'))
call(b,'background',0)
assert.throws(()=>call(a,'reselect'))
assert.throws(()=>call(a,'plan',-1))
call(b,'plan',1)
assert.throws(()=>call(b,'plan',0))
assert.throws(()=>call(a,'roll'))
assert.equal(call(a,'read').mine,null)
assert.equal(call(a,'read').partner,true)
assert.equal(pair.view(a,true).partner,false)
assert.equal(practice().view(a,false).partner,false)
call(a,'plan',1)
assert.throws(()=>call(b,'withdraw'))
assert.throws(()=>call(b,'roll'))
const {result}=call(a,'roll')
assert.equal(result.hits,0)
assert.deepEqual(result.points,[0,0])
assert.equal(result.action.target,result.target)
const good=[1,10,2],demo=practice(()=>good.shift())
const one=demo.view(a,true).id
demo.run(a,{op:'background',demo:true,choice:1,id:one})
demo.run(a,{op:'plan',demo:true,choice:0,id:one})
const pass=demo.run(a,{op:'roll',demo:true,id:one}).result
assert.deepEqual(pass.points,[2,1])
assert.equal(pass.assist.counted,2)
assert.equal(pass.hits,5)
assert.equal(pass.gain,4)
assert.equal(result.comp,1)
assert.equal(result.assist.hits,2)
assert.equal(result.assist.counted,0)
assert.equal(result.ok,false)
assert.deepEqual(call(b,'read').result,result)
assert.throws(()=>call(a,'roll'))
call(a,'again');call(a,'again')
assert.equal(call(b,'read').id,id)
const next=call(b,'again')
assert(next.lead&&next.id!==id&&next.round===2&&!next.partner&&!next.result)
assert.throws(()=>call(a,'plan',1))
const test=pairSweep()
test.stop()
assert.equal((await test.done).status,'stopped')
const sweep=await pairSweep(b,console.error).done
assert.equal(sweep.passed,64)
assert.equal(sweep.failed,0)
const basic=await playtest({},undefined,console.error).done
assert.equal(basic.status,'complete')
assert.equal(basic.failed,0)
assert.equal(basic.passed,10)
console.log(manifest.length,'file hashes verified. Private choices, dice, role changes and cancellation passed.')
console.log(sweep.passed,'player checks and',basic.passed,'Dead Air checks passed.')

// Use the production guided scene handler with a simulated save and reload.
const {fresh}=await load('game')
const {initTable}=await load('vault')
const {loadCampaign,transition,view}=await load('campaign')
const reload=g=>initTable(loadCampaign(JSON.parse(JSON.stringify(g))))
let guided=0
for(const from of seats)for(const scene of ['road','phone','guard','tower']){
 const other=from===a?b:a,base=reload(fresh())
 base.scene=scene
 const team=view(base,from).guideTeam
 assert.deepEqual(team.moves.map(m=>m.label),view(base,from).choices)
 for(const m of team.moves){
  let g=reload(base)
  const move=(who,op,rest={},ready=false)=>transition(g,who,{type:'pairGuide',roundId:g.duo.id,op,...rest},false,ready)
  const request={choice:m.label}
  assert(m.risk)
  assert.throws(()=>move(from,'propose',{choice:'Other'}))
  assert.throws(()=>move(from,'propose',request,true))
  assert.throws(()=>move(from,'propose',{...request,roundId:'old'}))
  move(from,'propose',request)
  const offer=view(g,other).guideTeam.offer
  assert.throws(()=>move(other,'propose',request))
  assert.throws(()=>move(from,'agree',{id:offer.id}))
  assert.throws(()=>transition(g,from,{type:'choose',...request},false,false))
  move(other,'dismiss',{id:offer.id})
  assert.equal(g.scene,scene)
  assert.deepEqual(g.log,base.log)
  move(from,'propose',request)
  const id=view(g,other).guideTeam.offer.id
  g=reload(g)
  assert.throws(()=>move(other,'agree',{id:offer.id}))
  move(other,'agree',{id,choice:'Other',help:'Other'})
  assert(!g.duo.guideOffer)
  assert.throws(()=>move(other,'agree',{id}))
  if(m.skill){
   assert.equal(g.pending.who,from)
   assert.equal(g.pending.skill,m.skill)
   assert(m.task&&m.help&&m.helpAttr)
   assert.deepEqual(g.pending.assist,{who:other,skill:m.help,attr:m.helpAttr})
   g=reload(g)
   assert.throws(()=>transition(g,other,{type:'roll',extra:0},false,false))
   transition(g,from,{type:'roll',extra:0},false,false)
   assert(!g.pending)
   assert(g.log.some(row=>row.text.includes('Assisted '+from)))
  }else assert.notEqual(g.scene,scene)
  guided++
 }
}
const saved=reload(fresh())
saved.duo.plans[a]='Wait here'
assert(!view(saved,a).guideTeam)
assert.throws(()=>transition(saved,b,{type:'pairGuide',op:'propose',choice:'Answer the phone',roundId:saved.duo.id},false,false))
assert.equal(saved.duo.plans[a],'Wait here')
console.log(guided,'guided pairings passed from both seats, including assisted rolls, refusals and reloads.')

// Make a test roll certain without mutating the dice engine or a player save.
const {voiceCard}=await load('social84')
for(const route of ['Talk Nell through it','Trace the signal','Force the gate'])for(const joined of [true,false]){
 let g=reload(fresh())
 const play=(who,type,values={})=>transition(g,who,{type,...values,roundId:g.duo.id},false,false)
 const choose=choice=>play(a,'choose',{choice})
 const propose=choice=>{
  play(a,'pairGuide',{op:'propose',choice})
  play(b,'pairGuide',{op:'agree',id:view(g,b).guideTeam.offer.id})
 }
 const score=who=>voiceCard(g,'Nell',who)
 const trusted=route.startsWith('Talk'),forced=route.startsWith('Force')
 choose('Answer the phone')
 if(joined)propose(route)
 else choose(route)
 if(!forced){
  assert(!g.duo.relay145)
  g.players[a].ranks[g.pending.skill]=24
  play(a,'roll',{extra:0})
 }
 g=reload(g)
 assert.equal(g.duo.relay145.kind,trusted?'trusted':forced?'forced':'traced')
 assert.equal(score(a).relationship.trust,trusted?62:forced?42:54)
 assert.equal(score(a).memories.length,1)
 assert.equal(score(b).memories.length,Number(joined))
 if(forced){
  choose('Disable the crawler')
  g.players[a].ranks.Repair=24
  play(a,'roll',{extra:0})
 }
 assert.equal(g.scene,'tower')
 const preview=()=>view(g,a).guideTeam.moves.find(m=>m.label==='Broadcast a warning')
 assert.equal(preview().diff,trusted?1:2)
 const prior=g.duo.amendments
 g.duo.amendments=[{entry:g.duo.relay145.entry,target:'Story'}]
 assert.equal(preview().diff,2)
 assert.equal(score(a).memories.length,0)
 g.duo.amendments=prior
 if(joined)propose('Broadcast a warning')
 else choose('Broadcast a warning')
 assert.equal(g.pending.diff,trusted?1:2)
 g.players[a].ranks.Repair=24
 play(a,'roll',{extra:0})
 assert.equal(g.scene,'signal')
 assert.equal(score(a).memories.length,2)
 assert.equal(score(b).memories.length,joined?2:0)
 assert(g.log.some(e=>e.text.includes('thirty-seven people')))
}
console.log('Nell remembers all three phone routes for the participants. Saved trust, corrections and broadcast difficulty passed.')
