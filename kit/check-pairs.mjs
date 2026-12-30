import {pairSweep} from './pairs140.mjs'
const r=await pairSweep().done
for(const entry of r.runs)console.log(entry.title,entry.checks.filter(v=>v.state!=='pass').map(v=>v.label))
console.log(r.status,r.passed,'passed',r.failed,'failed')
if(r.status!=='complete'||r.failed)process.exitCode=1
