// Build the standalone demo from the same rules and scenarios as the LAN host.
// No host files, sessions or credentials are copied into the browser edition.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {narratorKit} from '../kit/ui5/narrator153.mjs'
import {radioCards} from '../kit/ui5/lastlight145.mjs'
import {damage} from '../kit/game.mjs'
import {lastMile,makeSession,scenes} from '../kit/practice140.mjs'
import {combine,score} from '../kit/ui5/team.mjs'
const part=name=>readFileSync('tools/demo/'+name,'utf8').replaceAll('\r','')
const js=[
 "'use strict'",
 "const seats=['Seat1','Seat2']",
 "function check(ok,msg){if(!ok)throw Error(msg)}",
 'const scenes='+JSON.stringify(scenes),
 'const score='+score.toString(),
 combine.toString(),
 damage.toString(),
 lastMile.toString(),
 radioCards.toString(),narratorKit.toString(),
 makeSession.toString(),
 part('cards.js'),part('listen.js'),
 part('play.js')
].join('\n')
const fields={css:part('style.css')+'\n'+readFileSync('kit/ui5/lastlight145.css','utf8').replaceAll('\r',''),scene:part('road.svg'),hash:createHash('sha256').update(js).digest('base64'),script:js}
const page=part('template.html').replace(/\{\{(\w+)\}\}/g,(_,key)=>fields[key])
assert.equal(page.split('<script>').length,2)
assert(!/http:\/\/(?:localhost|127\.)|\.env\b|fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|<\/script.+<\/script/i.test(page))
for(const name of ['kit/PLAY NOW.html','docs/index.html']){
 if(process.argv.includes('--check'))assert.equal(readFileSync(name,'utf8'),page,'Rebuild '+name+' with node tools/build-demo.mjs')
 else writeFileSync(name,page)
}
console.log('Browser edition ·',Buffer.byteLength(page),'bytes')
