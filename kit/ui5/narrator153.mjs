// The file, room and installed editions share a single, local-only speech engine.
export function narratorKit(){
 const key=name=>String(name||'').trim().toLowerCase().replace(/\s+/g,' ')
 const hash=name=>Array.from(key(name)).reduce((n,c)=>Math.imul(n^c.codePointAt(0),16777619)>>>0,2166136261)
 const voices=()=>{
  try{
   return (window.speechSynthesis?.getVoices()||[]).filter(v=>v.localService===true&&/^en(?:[-_]|$)/i.test(v.lang))
    .sort((a,b)=>(a.lang+a.name+a.voiceURI).localeCompare(b.lang+b.name+b.voiceURI,'en'))
  }catch{return []}
 }
 function split(text){
  let rest=text.trim(),out=[]
  while(rest){
   const end=rest.search(/(?<=[!?.…])\s+(?=\S)/)
   let i=end<0?rest.length:end
   if(i>168){
    const first=rest.slice(0,169)
    const cut=first.match(/^.{56,166}[,;:—]\s/u)?.[0].length
    i=cut||first.lastIndexOf(' ')
    if(i<=0)i=/[\uD800-\uDBFF]/.test(rest[167])?167:168
   }
   out.push(rest.slice(0,i).trim())
   rest=rest.slice(i).trimStart()
  }
  return out
 }
 function score(lines,pool,{voice='',rate=1,expressive=true,pinned=()=>''}={}){
  if(!pool.length)return []
  const base=pool.find(v=>v.name===voice)||pool[0],others=pool.filter(v=>v!==base)
  const result=[]
  for(const l of lines){
   const name=String(l.name||'').trim(),id=hash(name),radio=!!l.radio
   const selected=name&&(pool.find(v=>v.name===pinned(key(name)))||others[id%others.length])||base
   for(const text of split(String(l.text||'').replace(/\s+/g,' '))){
    const soft=expressive&&(l.soft||/(?:…|\.\.\.)$/.test(text)),urgent=expressive&&/!$/.test(text)
    const inflection=soft?-.065:urgent?.06:expressive&&/\?$/.test(text)?.045:0
    const pitch=(radio?.89:1)+(name?((id%9)-4)*.043:0)+inflection
    const speed=Math.min(1.65,Math.max(.62,rate*(1+inflection+(name?((id%5)-2)*.021:0))))
    const prev=result.at(-1)
    const gap=!prev||!expressive?0:/(?:…|\.\.\.)$/.test(prev.text)?560:prev.name!==name?360:/[!?]$/.test(prev.text)?310:/[.]$/.test(prev.text)?205:90
    result.push({name,text,voice:selected,pitch,rate:speed,gap,radio})
   }
  }
  return result
 }
 function reader(report){
  let queue=[],index=0,epoch=0,timer,phase='idle',live
  const synth=window.speechSynthesis
  function emit(){
   report({phase,index,count:queue.length,name:queue[index]?.name||'',radio:queue[index]?.radio||false})
  }
  function halt(next='idle'){
   ++epoch;clearTimeout(timer)
   if(live){live=null;try{synth.cancel()}catch{}}
   phase=next
   if(next!=='paused'){queue=[];index=0}
   emit()
  }
  function say(token){
   if(epoch!==token)return
   if(document.hidden||!queue[index])return halt()
   const line=queue[index]
   try{
    const u=live=new window.SpeechSynthesisUtterance(line.text)
    u.voice=line.voice;u.lang=line.voice.lang;u.pitch=line.pitch;u.rate=line.rate
    u.onend=()=>{
     if(epoch!==token||live!==u)return
     live=null
     if(!queue[++index])return halt()
     timer=setTimeout(()=>say(token),queue[index].gap)
    }
    u.onerror=()=>{if(epoch===token&&live===u)halt('error')}
    phase='playing';emit();synth.speak(u)
   }catch{halt('error')}
  }
  return {
   stop:()=>halt(),
   toggle(){
    if(phase==='playing')halt('paused')
    else if(phase==='paused')say(++epoch)
   },
   start(lines,settings={}){
    if(queue.length)halt()
    queue=score(lines,voices(),settings);index=0
    if(!queue.length)return halt('unavailable')
    say(++epoch)
   }
  }
 }
 // Only public, already revealed story fields are eligible. Never read from the DOM.
 function publicLines(p,step){
  const narration=text=>({text}),contact=c=>({name:c.key==='crew'?'':c.name,text:c.line,radio:c.key!=='crew'})
  if(!p)return []
  if(step==='opening')return [narration(p.opening),contact(p.voice)]
  if(step==='result'&&p.result)return [narration(p.result.story),contact(p.voice)]
  const f=p.fight
  if(step==='yard'&&f)return f.finished?[narration(f.beat),narration(f.ending.line)]:
   f.call&&!f.log.length?[contact(f.call)]:[narration(f.beat)]
  if(step==='end'&&f?.finished&&p.decision.final)return [narration(p.decision.final.text),narration(f.ending.line),...f.ending.notes.map(contact),...(f.ending.crew||[]).map(narration)]
  return []
 }
 return {score,reader,voices,publicLines,key}
}
