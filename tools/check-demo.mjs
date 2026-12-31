// Optional real browser checks. Install Playwright and its Chromium and WebKit browsers first.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {chromium,webkit}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright')
const url=process.env.DEMO_URL||pathToFileURL(resolve('kit/PLAY NOW.html')).href
for(const engine of [chromium,webkit]){
 const browser=await engine.launch({headless:true,...(engine===chromium&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})})
 try{
  const failures=[]
  for(const [width,duo] of [[390,false],[320,true],[1180,true]]){
   const p=await browser.newPage({viewport:{width,height:width===320?680:832},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'})
   p.setDefaultTimeout(4500)
   p.on('pageerror',e=>failures.push(e.message))
   p.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,170))})
   p.on('request',r=>{if(r.url()!==url&&!r.url().startsWith('data:'))failures.push('Unexpected request '+r.url().slice(0,75))})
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
   // Fixed faces in the test page only. Exercise carry-over, missed rolls and a bonus die.
   await p.addInitScript(win=>{
    const dice=win?[1,8,3,4,15,3,4,10,17,1,3,4,17,19,1,8]:[19,20,1,20,19,2,19,19,2,2,2,2,2,2]
    Object.defineProperty(crypto,'getRandomValues',{value(array){
     if(!dice.length)throw Error('Unexpected reroll')
     array[0]=dice.shift()-1
     return array
    }})
   },width!==320)
   const body=()=>p.innerText('#game')
   const fit=async()=>assert(await p.evaluate(()=>['html','body','main','#game','.stack','.clue','.dice','.llstats','.llgrid','.llreceipt','.llcrew','footer'].every(sel=>{
    const box=document.querySelector(sel)
    return !box||box.scrollWidth<=box.clientWidth+2
   })),engine.name()+' '+width+'px overflow')
   const go=async id=>{await p.locator('[data-do='+id+']').click();await fit()}
   await p.goto(url)
   await fit()
   await go('rooms')
   assert.match(await p.innerText('#detail'),/Start Rooms\.cmd/)
   await p.click('dialog form button')
   await go('help')
   assert(await p.isVisible('#dialog'))
   await p.click('dialog form button')
   await p.waitForSelector('dialog',{state:'hidden'})
   await go(duo?'duo':'solo')
   assert((await body()).includes('Rowan Pike'))
   await go('job0')
   if(duo){
    assert((await body()).includes('Finch Hale'))
    await go('job1')
   }
   for(const chapter of [1,2]){
    const first=chapter===1?'BELL':'channel six',second=chapter===1?'washed-out':'back road'
    const cover=async()=>{
     await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
     assert(!/BELL|washed-out|midwife|brother Kit|back road|channel six/.test(await body()))
     await go('reveal')
    }
    if(duo){
     assert((await body()).includes('Hand to Player '+chapter))
     assert(!(await body()).includes(first))
     await go('reveal')
     await cover()
    }
    assert((await body()).includes(first))
    assert(!(await body()).includes(second))
    if(chapter===1){
     const toggle=p.locator('[data-ear=toggle]')
     await toggle.click()
     assert.equal(await toggle.innerText(),'Pause')
     await toggle.click()
     assert.equal(await toggle.innerText(),'Resume')
     await toggle.click()
     assert.equal(await p.evaluate(()=>window.heard.length),2)
     assert(await p.evaluate(()=>window.heard.every(([t,v])=>v!=='Alex'&&!/BELL|washed-out|midwife|brother Kit/.test(t))))
     if(!duo){
      await p.locator('[data-ear=stop]').click()
      assert.equal(await toggle.innerText(),'Listen')
     }
    }
    if(chapter===2)assert((await body()).includes(duo?'on foot':'truck rattles'))
    if(duo){
     await go('signal')
     assert(!(await body()).includes(first))
     assert.equal(await p.evaluate(()=>window.currentLine),null)
     assert.equal(await p.locator('[data-ear]').count(),0)
     assert((await body()).includes('Hand to Player '+(3-chapter)))
     await go('reveal')
     assert((await body()).includes(second))
     assert(!(await body()).includes(first))
     assert(!(await body()).includes(chapter===1?'midwife':'brother Kit'))
     await go('signal')
     await go('plan0')
     assert(!(await body()).includes(second))
     await go('reveal')
     assert(!(await body()).includes(second))
    }else{
     assert.equal(await p.locator('[data-do=plan2]').count(),0)
     await go('signal')
    }
    assert.equal(await p.locator('[data-do=plan2]').count(),Number(chapter===1||duo))
    if(duo&&chapter===2)assert.match(await body(),/Tap out the bridge code/)
    await go(duo&&(chapter===1||width===1180)?'plan2':'plan0')
    if(!duo&&chapter===1){
     await go('rethink')
     await go('plan0')
     await p.click('summary')
     await go('aid1')
     assert((await body()).includes('Seal the spare cooler'))
    }
    if(duo)assert(!/midwife|brother Kit|washed-out|BELL/.test(await body()))
    const bonus=chapter===2&&width!==320
    assert.equal(await p.locator('[data-do=extra]').count(),Number(bonus))
    await go(bonus?'extra':'roll')
    assert.equal(await p.locator('.die').count(),bonus?4:3)
    assert((await body()).includes(width===320?'Missed':'Passed'))
    if(width===320)assert((await body()).includes('Unused'))
    await p.locator('summary').filter({hasText:'How did the dice'}).click()
    await fit()
    assert((await body()).includes('You needed'))
    if(chapter===1)await go('advance')
   }
   await go('decide')
   if(duo){
    await go('reveal')
    assert((await body()).includes('midwife'))
    assert.equal(await p.locator('[data-do=vote2]').count(),Number(width!==320))
    await go('vote0')
    assert(!/midwife|Dry Creek/.test(await body()))
    await go('reveal')
    assert(!(await body()).includes('midwife'))
    assert((await body()).includes('brother Kit'))
    await go('vote1')
    assert(/Two votes/i.test(await body()))
    assert(!/midwife|brother Kit/.test(await body()))
    await go('change0')
    await go('reveal')
    await go('discuss')
    await go('change0')
    await go('reveal')
    await go('vote1')
   }else await go('vote2')
   assert(/hold the frequency/i.test(await body()))
   assert(!/You promised|brother Kit/i.test(await body()))
   assert.equal(await p.locator('[data-do=backing0]').count(),Number(width===320))
   if(width===1180)assert.match(await body(),/Favor spent/)
   await go(width===1180?'backing1':duo?'backing0':'backing2')
   await p.locator('.llnotes summary').first().click()
   assert((await body()).includes('Damage resistance'))
   await go('strike0')
   if(width===320)assert(/mast down/i.test(await body()))
   else{
    assert(/turn 2 of 2/i.test(await body()))
    await go('strike2')
    assert(/gun offline/i.test(await body()))
   }
   await go('dawn')
   assert(/After the last transmission/i.test(await body()))
   assert(/What the crew left behind/i.test(await body()))
   if(width===1180)assert.match(await body(),/three taps become/)
   assert((await p.locator('.llvoice').count())>=3)
   if(duo){
    assert(/light in the ward/i.test(await body()))
    await go('review0')
    await go('reveal')
    assert(/promise broken/i.test(await body()))
    await go('return')
    await go('review1')
    await go('reveal')
    assert(/promise kept/i.test(await body()))
    await go('return')
   }else{
    assert(/price of passage/i.test(await body()))
    assert(/two new checkpoints/i.test(await body()))
   }
   assert(await p.locator('a.primaryLink').isVisible())
   await go('again')
   await go('reset')
   await go('confirm')
   assert(await p.isVisible('[data-do=duo]'))
   await p.close()
  }
  assert.deepEqual(failures,[])
  console.log(engine.name(),'· local voices, solo, handoffs, hidden clues, background cover, route unlocks, private votes, consensus, backgrounds, radio favors, combat, three epilogues, AP, replay and reset at 320, 390 and 1180 passed')
 }finally{await browser.close()}
}
