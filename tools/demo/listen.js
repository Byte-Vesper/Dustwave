// One player per tab. Leave the story, pass the phone or hide the tab to stop.
const listen=(()=>{
 const kit=narratorKit()
 let lines=[],signature='',state={phase:'idle'},speed=1,ambience=false,context,texture
 function quiet(){
  if(context){context.close().catch(()=>{});context=null}
 }
 function air(radio){
  if(!ambience||state.phase!=='playing')return quiet()
  try{
   if(!context){
    const ctx=context=new (window.AudioContext||window.webkitAudioContext)()
    const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
    const channel=noise.getChannelData(0)
    for(let i=0;i<channel.length;i++)channel[i]=Math.random()*2-1
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    texture=ctx.createBiquadFilter()
    source.buffer=noise;source.loop=true;texture.type='bandpass';texture.Q.value=.74
    gain.gain.value=.039
    source.connect(texture).connect(gain).connect(ctx.destination);source.start()
   }
   texture.frequency.setTargetAtTime(radio?1750:main.classList.contains('night')?165:430,context.currentTime,.09)
  }catch{quiet();ambience=false}
 }
 const player=kit.reader(s=>{state=s;air(s.radio);paint()})
 function paint(){
  const bar=get('listening')
  if(!bar)return
  const {phase,index,count,name}=state,active=count>0,paused=phase==='paused'
  bar.querySelector('[data-ear=toggle]').textContent=active?paused?'Resume':'Pause':'Listen'
  bar.querySelector('[data-ear=stop]').hidden=!active
  const pace=bar.querySelector('[data-ear=pace]')
  pace.hidden=active;pace.textContent=speed.toFixed(2).replace(/0$/,'')+'×'
  const air=bar.querySelector('[data-ear=air]')
  air.hidden=!(window.AudioContext||window.webkitAudioContext)
  air.setAttribute('aria-pressed',String(ambience))
  bar.querySelector('small').textContent=active?(name||'Narrator')+' · '+(index+1)+' / '+count:
   phase==='unavailable'?'Install a local English voice to listen.':phase==='error'?'Speech stopped. Tap Listen to try again.':''
 }
 function show(p,step){
  const next=kit.publicLines(p,step),id=JSON.stringify([p?.id,step,next])
  if(id!==signature)player.stop()
  signature=id;lines=next
  if(!lines.length)return
  const anchor=game.querySelector('h2')
  if(!anchor)return
  anchor.insertAdjacentHTML('afterend','<div id="listening" role="group" aria-label="Read public story aloud">'+
   '<button data-ear="toggle" type="button"></button><button data-ear="stop" type="button">Stop</button>'+
   '<button data-ear="pace" type="button" title="Change reading speed"></button>'+
   '<button data-ear="air" type="button" title="Background sound while reading">Ambience</button><small role="status"></small></div>')
  paint()
 }
 game.addEventListener('click',e=>{
  const cmd=e.target.closest('[data-ear]')?.dataset.ear
  if(!cmd||!lines.length||document.hidden||dialog.open)return
  if(cmd==='toggle'){
   if(state.count)player.toggle()
   else player.start(lines,{rate:speed})
  }else if(cmd==='stop')player.stop()
  else if(cmd==='pace')speed=speed===1?1.2:speed>1?.85:1
  else if(cmd==='air'){ambience=!ambience;air(state.radio)}
  paint()
 })
 const stop=()=>player.stop()
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('pagehide',stop)
 document.addEventListener('click',e=>{if(e.target.closest('header,footer'))stop()},true)
 kit.voices()
 return {show,stop}
})()
