import {readLines} from './field-kit.mjs'
import {narratorKit} from './narrator153.mjs'
import {projector} from './film90.mjs'
import {mixer,mood} from './score90.mjs'
const $=id=>document.getElementById(id)
export function offset(cue,row,serverNow){
 return cue?.id===row?.id&&Number.isFinite(serverNow)?Math.max(0,Math.min(4500,cue.at-serverNow)):0
}
export function cinema({current,esc,toast,modal,canRecord,listen,stop}){
 const audio=mixer(),project=projector(esc),speech=window.speechSynthesis
 const kit=narratorKit(),voices=kit.voices
 voices()
 let last,mode='Off',score=false,effects=false,enabled=false,sync=false,timer
 let voice='',rate=1,art=false,volume=.45,expressive=true,book=[]
 try{
  const pref=JSON.parse(localStorage.getItem('dw.cinema')||'{}')
  voice=String(pref.voice||'');rate=Math.min(1.5,Math.max(.7,+pref.rate||1));art=pref.art===true;sync=pref.sync===true
  expressive=pref.expressive!==false
  if(Array.isArray(pref.book))book=pref.book.filter(x=>Array.isArray(x)&&typeof x[1]==='string').slice(-96)
 }catch{}
 const save=()=>{try{localStorage.setItem('dw.cinema',JSON.stringify({voice,rate,art,sync,expressive,book}))}catch{}}
 const castOf=g=>[...g.casebook?.contacts||[],...g.residents||[]]
 const pinKey=name=>current().g.table.id+'|'+kit.key(name)
 const pinned=name=>book.find(x=>x[0]===pinKey(name))?.[1]||''
 let playing='',status={phase:'idle'},source='',previousRadio=false
 const player=kit.reader(s=>{
  status=s
  audio.duck(s.phase==='playing')
  if(s.phase==='playing'&&s.radio&&!previousRadio)audio.radio()
  previousRadio=s.radio
  if(!s.count){playing='';source=''}
  report()
  if(s.phase==='unavailable')toast('Install a local English voice on this device for narration.')
  if(s.phase==='error')toast('Speech stopped. Tap Listen to try again.')
 })
 function silence(){
  clearTimeout(timer);player.stop()
 }
 function play(lines,title,origin=''){
  silence()
  if(!lines.length||document.hidden)return
  source=origin;playing=title
  player.start(lines,{voice,rate,expressive,pinned})
 }
 function speak(text,radio=false,actor='',title='',origin=''){
  const {g}=current()
  if(!text||!g)return
  const lines=radio?[{text,radio:true,name:'Mara Vale'}]:actor?[{name:actor,text}]:readLines(text,castOf(g))
  play(lines,title||actor||(radio?'Valley Radio':'Scene'),origin)
 }
 function report(){
  const {phase,name,index,count}=status,paused=phase==='paused'
  for(const el of document.querySelectorAll('.fmStop,[data-stop153]'))el.hidden=!playing
  for(const el of document.querySelectorAll('[data-pause153]')){
   el.hidden=!playing;el.textContent=paused?'Resume':'Pause'
  }
  for(const el of document.querySelectorAll('[data-voice-state]')){
   el.hidden=!playing;el.textContent=playing?(paused?'Paused · ':'')+(name||playing)+' · '+(index+1)+' / '+count:''
  }
 }
 function fillCast(){
  const pick=$('actorVoice')
  if(!pick)return
  const pool=voices(),name=$('actor153').value,chosen=pinned(name)
  pick.innerHTML='<option value="">Automatic</option>'+pool.map(v=>'<option '+(v.name===chosen?'selected':'')+'>'+esc(v.name)+'</option>').join('')
  pick.disabled=$('sample153').disabled=!pool.length
 }
 function update(g){
  const {state}=current(),row=g.log.findLast(x=>x.kind==='story'||x.kind==='aside')
  audio.update(g,state.who);refreshMic()
  if(enabled&&!g.paths?.active&&last!=null&&row&&row.id>last&&!document.hidden){
   silence();stop(true)
   const wait=sync?offset(state.cue,row,state.serverNow):0
   timer=setTimeout(()=>{if(!document.hidden)speak(row.text,false,row.kind==='aside'?row.who:'')},wait)
  }
  last=row?.id||0
 }
 function refreshVoices(){
  const select=$('voice')
  if(!select||!$('dialog').open)return
  fillCast()
  const list=voices()
  select.innerHTML=list.map(v=>'<option '+(v.name===voice?'selected':'')+'>'+esc(v.name)+'</option>').join('')||'<option>No local English voice</option>'
  select.disabled=$('autoRead').disabled=$('replay').disabled=$('radioRead').disabled=!list.length
  $('voiceHelp').hidden=!!list.length
 }
 function micReady(){
  const {canSpeak,g}=current()
  if(!canRecord)return 'Use keyboard dictation or choose a recording from the Game mic.'
  if(g.turn.mine)return 'Your action is already in. Hands-free input returns on your next planning turn.'
  if(!canSpeak)return 'Available when you can plan your action in Game.'
  if($('message').value.trim())return 'Your draft is safe. Start with an empty action box to use hands-free input.'
  return ''
 }
 function refreshMic(){
  if(!$('listen90')||!$('dialog').open)return
  const why=micReady()
  $('listen90').disabled=!!why
  $('micHelp').textContent=why||'Ready for one action. Hold the Game mic for ordinary dictation.'
 }
 function settings(){
  const g=current().g,sound=!!(window.AudioContext||window.webkitAudioContext)
  const toggle=(id,label,value)=>'<label class="cinToggle"><input type="checkbox" id="'+id+'" '+(value?'checked':'')+'><span>'+esc(label)+'</span></label>'
  const tab=(name,active)=>'<button type="button" data-sound-tab="'+name+'" aria-pressed="'+active+'">'+name+'</button>'
  const actors=[...new Set(['Mara Vale',...castOf(g).map(c=>c.name),...g.log.filter(r=>r.kind==='story').slice(-6).flatMap(r=>readLines(r.text,castOf(g)).map(l=>l.name))].filter(Boolean))].slice(0,64)
  const voicePanel='<section data-sound-page="Voice">'+
   '<div class="voiceButtons"><button type="button" class="prime" id="replay">Read scene</button><button type="button" id="radioRead">Read radio</button></div>'+
   '<label>Narrator<select id="voice"></select></label><p id="voiceHelp" hidden>Choose an English voice installed on this phone. Reopen after downloading one.</p>'+
   '<label><span>Speed <output id="rateRead">'+rate.toFixed(2)+'×</output></span><input type="range" id="pace90" min=".7" max="1.5" step=".05" value="'+rate+'"></label>'+
   toggle('expression153','Expressive delivery and dramatic pauses',expressive)+
   '<details class="role153"><summary>Character voices</summary><label>Speaker<select id="actor153">'+actors.map(n=>'<option>'+esc(n)+'</option>').join('')+'</select></label>'+
    '<label>Voice on this device<select id="actorVoice"></select></label><button type="button" id="sample153">Preview voice</button>'+
    '<p>Automatic uses the same voice for each name with the same installed voices. Choose a voice to keep it for this campaign.</p></details>'+
   toggle('autoRead','Read new scenes and dialogue',enabled)+toggle('paired90','Start together on both phones',sync)+
   '<p>Turn on both switches on each phone for shared narration. Timing may vary. Turn reading back on after a reload.</p><button type="button" data-do="preferences154">Story preferences</button></section>'
  const atmosphere='<section data-sound-page="Ambience" hidden>'+(sound?'<label>Background<select id="ambient">'+['Off','Adaptive','Weather','Wind','Rain','Blizzard','Machines','Radio'].map(k=>'<option '+(k===mode?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'+
   '<label><span>Background volume <output id="volumeRead">'+Math.round(volume*100)+'%</output></span><input type="range" id="mix90" min="0" max="1" step=".05" value="'+volume+'"></label>'+
   toggle('music90','Adaptive score · '+mood(g).music,score)+toggle('effects90','Combat and radiation sounds',effects)+
   '<button type="button" id="quiet90">Turn off background audio</button>':'<p>Background audio needs Web Audio support in this browser.</p>')+
   toggle('art90','Illustrate the latest scene',art)+'<p>Illustrations are drawn on this phone. Sound settings reset after a reload.</p></section>'
  const mic='<section data-sound-page="Mic" hidden><p id="micHelp"></p><button type="button" class="prime" id="listen90" disabled>Start hands-free action</button>'+
   '<ol><li>Wait for the mic to light up. Speak your action, then pause.</li><li>Review the draft transcribed on the host.</li><li>Say “send my action” separately when prompted to submit.</li></ol><p>Tap the live mic to cancel. Editing your draft prevents voice submission.</p></section>'
  modal('Voice & ambience','<div class="cinema"><nav class="soundTabs" aria-label="Sound settings">'+tab('Voice',true)+tab('Ambience',false)+tab('Mic',false)+'</nav><div data-voice-state role="status" hidden></div>'+voicePanel+atmosphere+mic+'</div>','',null,'<button type="button" data-pause153 hidden>Pause</button><button type="button" id="silence">Stop voice</button>')
  const tabs=$('body').querySelectorAll('[data-sound-tab]')
  for(const el of tabs)el.onclick=()=>{
   for(const t of tabs)t.setAttribute('aria-pressed',String(t===el))
   for(const page of $('body').querySelectorAll('[data-sound-page]'))page.hidden=page.dataset.soundPage!==el.dataset.soundTab
   refreshMic();$('body').scrollTop=0
  }
  refreshVoices();refreshMic();report()
  $('expression153').onchange=e=>{expressive=e.target.checked;save()}
  $('actor153').onchange=fillCast
  $('actorVoice').onchange=e=>{
   const key=pinKey($('actor153').value)
   book=book.filter(x=>x[0]!==key).slice(-95)
   if(e.target.value)book.push([key,e.target.value])
   save()
  }
  $('sample153').onclick=()=>{
   const name=$('actor153').value
   speak('Hold on… did you hear that? Stay by the radio.',name==='Mara Vale',name,'Preview','preview')
  }
  $('voice').onchange=e=>{voice=e.target.value;save()}
  $('pace90').oninput=e=>{rate=+e.target.value;$('rateRead').textContent=rate.toFixed(2)+'×';save()}
  $('autoRead').onchange=e=>{enabled=e.target.checked;if(enabled)speak('Narration on.',false,'','Narration');else silence()}
  $('paired90').onchange=e=>{sync=e.target.checked;save()}
  $('replay').onclick=()=>{
   const scene=current().g.log.findLast(x=>x.kind==='story')
   if(scene)speak(scene.text);else toast('No scene to read yet.')
  }
  $('radioRead').onclick=()=>{const rows=current().g.world.radio.slice(0,4);if(rows.length)speak(rows.map(r=>r.source+'. '+r.text).join('\n'),true,'','Recent broadcasts');else toast('No broadcasts received yet.')}
  $('silence').onclick=silence
  $('art90').onchange=e=>{art=e.target.checked;save();project(current().g,art)}
  $('listen90').onclick=()=>{
   if(micReady())return refreshMic()
   silence();$('dialog').close();document.querySelector('[data-page=game]')?.click();listen()
  }
  function apply(){
   const next=$('ambient').value,music=$('music90').checked,fx=$('effects90').checked,vol=+$('mix90').value
   try{
    audio.configure(next,music,fx,vol)
    mode=next;score=music;effects=fx;volume=vol
   }catch(e){
    $('ambient').value=mode;$('music90').checked=score;$('effects90').checked=effects;$('mix90').value=volume
    toast(e.message)
   }
   $('volumeRead').textContent=Math.round(volume*100)+'%'
  }
  if(sound){
   for(const id of ['ambient','music90','effects90','mix90'])$(id).onchange=apply
   $('mix90').oninput=e=>{$('volumeRead').textContent=Math.round(e.target.value*100)+'%'}
   $('quiet90').onclick=()=>{$('ambient').value='Off';$('music90').checked=$('effects90').checked=false;apply()}
  }
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-pause153]'))player.toggle()
  if(e.target.closest('[data-stop153]'))silence()
 })
 window.addEventListener('pagehide',silence)
 speech?.addEventListener?.('voiceschanged',refreshVoices)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
 return {settings,update,speak,silence,refreshStatus:report,
  stopPanel(kind){if(source&&(!kind||kind===source))silence()},
  practice(p,step){play(kit.publicLines(p,step),'Last Light','practice')},draw:g=>project(g,art),reset(){stop(true);silence();audio.reset();last=undefined;enabled=score=effects=false;mode='Off';project(null,false)}}
}
