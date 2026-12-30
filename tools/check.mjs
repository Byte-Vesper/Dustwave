// Run from the repository root. No service or game data is needed.
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const base=resolve('kit')
const load=f=>import(pathToFileURL(join(base,f+'.mjs')).href)
const manifest=readFileSync(join(base,'SHA256SUMS'),'utf8').trimEnd().split('\n')
assert.equal(manifest.length,154)
for(const line of manifest){
 const f=line.slice(66)
 assert(!f.includes(".."))
 assert.match(f,/^(?:(?:ui4|ui5)\/)?[a-z0-9_ .-]+$/i)
 assert.equal(createHash('sha256').update(readFileSync(join(base,f))).digest('hex'),line.slice(0,64),f)
}
await import('./check-light.mjs')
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
