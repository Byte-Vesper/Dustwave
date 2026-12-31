// Set PLAYWRIGHT_PATH and optional CHROME_PATH to use local browser installations.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {preview} from '../kit/rooms150.mjs'
const {chromium,webkit}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright')
const server=process.env.ROOM_URL?null:await preview()
const url=server?.url||process.env.ROOM_URL
const errors=[],browsers=[]
async function device(engine,width){
 const browser=await engine.launch({headless:true,...(engine===chromium&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})})
 browsers.push(browser)
 const p=await browser.newPage({viewport:{width,height:812},hasTouch:true,isMobile:true})
 await p.addInitScript(()=>{
  const pool=['Alex','Morgan','Sky'].map((name,i)=>({name,localService:i>0,lang:'en-US'}))
  window.heard=[]
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(text){this.text=text}}})
  Object.defineProperty(window,'speechSynthesis',{value:{
   getVoices:()=>pool,
   speak(u){window.currentLine=u;window.heard.push([u.text,u.voice.name])},
   cancel(){window.currentLine=null}
  }})
 })
 p.setDefaultTimeout(server?9500:24000)
 if(process.env.TRACE_ROOM)p.on('response',async r=>{
  if(!r.url().endsWith('/api/room'))return
  const s=await r.json().catch(()=>null)
  console.log(width,r.request().postDataJSON().op,r.status(),s?.version,s?.seq,s?.play?.linked,s?.message)
 })
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(r.url().includes('#join')||r.url().includes('?key='))errors.push('Unexpected invitation request')})
 return p
}
const btn=(p,id)=>p.locator('[data-do="'+id+'"]')
const go=async(p,id)=>{await btn(p,id).click()}
const ready=(p,id)=>btn(p,id).waitFor({state:'visible'})
async function fit(p,id){
 const ok=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
  [...document.querySelectorAll('#game button, #game input')].every(b=>b.getBoundingClientRect().right<=innerWidth))
 assert(ok,id+' overflow')
 if(process.env.ROOM_SHOTS)await p.screenshot({path:process.env.ROOM_SHOTS+id+'.png',fullPage:true})
}
const a=await device(chromium,390),b=await device(webkit,320)
let closed=false
const close=async()=>{await go(a,'room');await go(a,'close');await ready(a,'create');closed=true}
try{
 await a.goto(url)
 await ready(a,'create');await fit(a,'online')
 await go(a,'create')
 await ready(a,'copy');await fit(a,'lobby')
 const old=await a.locator('#link').inputValue()
 await go(a,'replace')
 await a.waitForFunction(old=>document.querySelector('#link')?.value!==old,old)
 const link=await a.locator('#link').inputValue()
 assert(link.startsWith(new URL(url).origin+'/#join='))
 await b.goto(link)
 await ready(b,'join')
 assert(!b.url().includes('#join='))
 await fit(b,'join')
 await go(b,'join')
 await ready(b,'job1');await ready(a,'job0')
 const c=await browsers[0].newPage()
 await c.goto(link)
 await go(c,'join');await ready(c,'create')
 assert.match(await c.locator('#notice').innerText(),/used|unavailable/)
 await c.close()
 await Promise.all([go(a,'job0'),go(b,'job1')])
 await ready(a,'signal');await ready(b,'signal')
 await fit(b,'plan')
 await b.click('[data-ear=toggle]')
 assert(await b.evaluate(()=>window.heard.length===1&&!/BELL|washed-out/.test(window.heard[0][0])))
 assert.equal(await a.evaluate(()=>window.heard.length),0)
 await go(a,'signal');await go(b,'signal')
 await b.getByText(/Both tips shared/).waitFor();await ready(a,'plan2')
 await go(a,'plan2');await ready(a,'withdraw')
 await a.reload();await ready(a,'withdraw')
 await go(b,'plan0');await ready(a,'roll')
 await b.locator('[data-ear=toggle]').waitFor({state:'detached'})
 assert.equal(await b.evaluate(()=>window.currentLine),null)
 // Simulate losing the response after the server has committed the roll.
 let rolls=0
 if(server)await a.route('**/api/room',async route=>{
  if(route.request().postDataJSON().op!=='roll')return route.continue()
  rolls++
  await route.fetch()
  return route.abort('failed')
 })
 await go(a,'roll');await ready(a,'again');await ready(b,'again')
 if(server){
  assert.equal(rolls,1)
  await a.unroute('**/api/room')
 }
 assert.equal(await a.locator('.dice').innerText(),await b.locator('.dice').innerText())
 await Promise.all([go(a,'again'),go(b,'again')])
 await ready(a,'plan0');await ready(b,'plan0')
 await Promise.all([go(a,'plan0'),go(b,'plan1')])
 await go(b,'roll')
 await go(a,'decide');await go(b,'decide')
 await go(b,'vote0');await ready(b,'undoVote')
 await go(a,'vote1')
 await ready(b,'vote1');await fit(b,'vote')
 await go(b,'vote1');await go(b,'backing3');await ready(a,'strike2')
 await fit(a,'yard')
 await go(a,'strike2')
 await b.locator('[data-do=dawn],[data-do=strike2]').first().waitFor()
 if(await btn(b,'strike2').isVisible())await go(b,'strike2')
 await go(a,'dawn');await go(b,'dawn')
 await fit(b,'ending')
 await Promise.all([go(a,'again'),go(b,'again')])
 await ready(a,'job0');await ready(b,'job1')
 await close();await ready(b,'create')
 assert.deepEqual(errors,[])
 console.log('Two screens passed · Chromium + WebKit, reload, spent invite, tip unlock, dice, conflict, combat, replay and room closure')
}finally{
 if(!closed&&await btn(a,'room').isVisible())await close().catch(()=>{})
 if(errors.length)console.log(errors.map(s=>s.slice(0,120)))
 await Promise.all(browsers.map(b=>b.close()))
 server?.stop()
}
