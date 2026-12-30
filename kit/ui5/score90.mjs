// An original, procedurally voiced score. Schedule sparse tones in audio time.
// All oscillators, noise loops and timers belong to this phone's one mixer.
export function mood(g){
 const weather=g.world.winter?.weather||g.world.weather
 const text=g.log.findLast(r=>r.kind==='story')?.text||''
 const indoor=/\b(tunnel|basement|bunker|interior|inside|corridor|generator|machine room|vault)\b/i.test(text)
 return {bed:indoor?'Machines':/snow|blizzard|freez|winter|whiteout/i.test(weather)?'Blizzard':/rain/i.test(weather)?'Rain':/rad/i.test(weather)?'Radio':'Wind',
 music:g.enemy?'Battle':g.pending||/rad storm|blizzard|whiteout/i.test(weather)?'Danger':/discover|uncover|reveal|arrive|first time|emerges?|opens? onto/i.test(text)?'Discovery':'Trail'}
}
export function mixer(){
 let ctx,bus,noise,scene,mode='Off',music=false,fx=false,timer,cursor=0,bar=0,prev,bed,hum=[],volume=.45
 function activate(){
  if(!ctx){
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio)throw Error('Web Audio unavailable on this device.')
   ctx=new Audio();bus=ctx.createGain();bus.gain.value=volume;bus.connect(ctx.destination)
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }
 function tone(freq,t,d,v,wave='sine',end=0){
  const o=ctx.createOscillator(),level=ctx.createGain()
  o.type=wave;o.frequency.setValueAtTime(freq,t)
  if(end)o.frequency.exponentialRampToValueAtTime(end,t+d)
  level.gain.setValueAtTime(.0001,t);level.gain.exponentialRampToValueAtTime(v,t+Math.min(.065,d*.15));level.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(level).connect(bus);o.start(t);o.stop(t+d+.01)
 }
 function air(type,duration=0){
  noise??=ctx.createBuffer(1,Math.floor(ctx.sampleRate*3),ctx.sampleRate)
  if(!noise.filled){
   const a=noise.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(.72+.22*Math.cos(2*Math.PI*i/a.length))
   noise.filled=true
  }
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain()
  src.buffer=noise;src.loop=!duration
  filter.type=type==='Radio'?'bandpass':'lowpass'
  filter.frequency.value=({Radio:2150,Rain:5500,Wind:420,Blizzard:1300,Machines:185})[type]||900
  level.gain.value=duration?.32:type==='Wind'||type==='Blizzard'?.22:.105
  src.connect(filter).connect(level).connect(bus);src.start()
  if(duration){level.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration);src.stop(ctx.currentTime+duration)}
  return src
 }
 function changeBed(){
  const type=mode==='Adaptive'?scene?.bed:mode==='Weather'&&scene?.bed!=='Machines'?scene?.bed:mode==='Weather'?'Wind':mode
  if(type===bed)return
  hum.forEach(o=>o.stop());hum=[];bed=type
  if(!type||type==='Off')return
  hum.push(air(type))
  if(type==='Machines'||type==='Blizzard'){
   const o=ctx.createOscillator(),g=ctx.createGain()
   o.frequency.value=type==='Machines'?58:164;g.gain.value=.043;o.connect(g).connect(bus);o.start();hum.push(o)
  }
 }
 function tick(){
  if(!music||document.hidden||ctx.state!=='running')return
  if(cursor<ctx.currentTime)cursor=ctx.currentTime+.02
  if(cursor>ctx.currentTime+.24)return
  const [step,pitches]=({Trail:[1.55,[0,7,14,3,10,5,15,7]],Discovery:[1.14,[0,12,16,7,19,11,14,4]],Danger:[.86,[0,1,7,6,0,13,6,1]],Battle:[.49,[0,0,6,3,1,8,6,1]]})[scene.music]
  const f=98*2**(pitches[bar%8]/12)
  if(bar%4===0)tone(f/2,cursor,step*3.8,.072)
  tone(f,cursor,step*1.74,.042,'triangle');tone(f*2.007,cursor,step*.85,.019)
  if(step<1)tone(97,cursor,step*.52,.075,'sine',37)
  bar++;cursor+=step
 }
 function configure(next,score,effects,vol){
  if(next!=='Off'||score||effects)activate()
  mode=next;music=score;fx=effects;volume=vol
  if(ctx)bus.gain.setTargetAtTime(volume,ctx.currentTime,.02)
  clearInterval(timer);changeBed()
  if(music){cursor=0;tick();timer=setInterval(tick,160)}
 }
 function update(g,who){
  const next=mood(g)
  if(next.music!==scene?.music){bar=0;cursor=0}
  scene=next;changeBed()
  const p=g.players[who],now={enemy:!!g.enemy,id:g.log.at(-1)?.id,rads:p?.rads||0,hp:p?.hp}
  if(prev&&fx&&ctx&&!document.hidden){
   const t=ctx.currentTime
   if(now.enemy&&!prev.enemy){tone(164,t,.55,.18,'triangle',52);air('Wind',.36)}
   else if(now.hp<prev.hp||(now.enemy||prev.enemy)&&g.log.some(x=>x.id>prev.id&&x.kind==='roll')){tone(128,t,.2,.25,'sine',34);air('Radio',.16)}
   if(now.rads>prev.rads||now.id!==prev.id&&g.world.weather==='Rad storm'){
    for(let i=0;i<Math.min(13,4+now.rads-prev.rads);i++)tone(1800+i*90,t+i*.075+Math.random()*.04,.018,.052,'square',400)
   }
  }
  prev=now
 }
 function radio(){
  try{activate();air('Radio',.27);tone(910,ctx.currentTime+.09,.09,.054)}catch{}
 }
 function reset(){
  clearInterval(timer);music=fx=false;mode='Off';changeBed();prev=scene=null
  if(ctx){ctx.close().catch(()=>{});ctx=bus=noise=null}
 }
 return {configure,update,radio,reset,duck:on=>{if(ctx)bus.gain.setTargetAtTime(on?volume*.34:volume,ctx.currentTime,.09)}}
}
