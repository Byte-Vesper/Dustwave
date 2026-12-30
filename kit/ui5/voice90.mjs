import {readLines} from './field-kit.mjs'
import {hashName,projector} from './film90.mjs'
import {mixer,mood} from './score90.mjs'
const $=id=>document.getElementById(id)
export function offset(cue,row,serverNow){
 return cue?.id===row?.id&&Number.isFinite(serverNow)?Math.max(0,Math.min(4500,cue.at-serverNow)):0
}
export function cinema({current,esc,toast,modal,canRecord,listen,stop}){
 const audio=mixer(),project=projector(esc),speech=window.speechSynthesis
 const voices=()=>speech?.getVoices().filter(v=>v.localService&&/^en[-_]/i.test(v.lang))||[]
 voices()
 let last,mode='Off',score=false,effects=false,enabled=false,sync=false,timer,run=0
 let voice='',rate=1,art=false,volume=.45
 try{
  const pref=JSON.parse(localStorage.getItem('dw.cinema')||'{}')
  voice=String(pref.voice||'');rate=Math.min(1.5,Math.max(.7,+pref.rate||1));art=pref.art===true;sync=pref.sync===true
 }catch{}
 const save=()=>{try{localStorage.setItem('dw.cinema',JSON.stringify({voice,rate,art,sync}))}catch{}}
 function silence(){
  run++;clearTimeout(timer);speech?.cancel();audio.duck(false);report('')
 }
 function speak(text,radio=false,actor='',title=''){
  silence()
  const pool=voices(),{g}=current()
  if(!text||!g)return
  if(!pool.length){toast('Install an English voice on this device for narration.');return}
  const narrator=pool.find(v=>v.name===voice)||pool[0]
  const others=pool.filter(v=>v!==narrator)
  const cast=[...g.casebook.contacts,...g.residents||[]]
  const lines=actor?[{name:actor,text}]:readLines(text,cast)
  const queue=lines.flatMap(l=>(l.text.match(/[\s\S]{1,185}(?:\s+|$)|[\s\S]{1,185}/g)||[]).map(part=>({...l,text:part})))
  if(radio)audio.radio()
  report(title||actor||(radio?'Valley Radio':'Scene'))
  const ticket=run
  audio.duck(true)
  function next(){
   if(ticket!==run)return
   const part=queue.shift()
   if(!part){audio.duck(false);report('');return}
   const name=radio?'Mara Vale':part.name,id=hashName(name||'narrator'),u=new SpeechSynthesisUtterance(part.text)
   u.voice=name&&others.length?others[id%others.length]:narrator
   u.pitch=radio?.83:name?.78+(id%6)*.085:1;u.rate=rate*(name?.93+(id%6)*.026:1)
   u.onend=next;u.onerror=()=>{if(run===ticket){report('');audio.duck(false);toast('Tap Read scene to resume speech.')}};speech.speak(u)
  }
  next()
 }
 function update(g){
  const {state}=current(),row=g.log.findLast(x=>x.kind==='story'||x.kind==='aside')
  audio.update(g,state.who);refreshMic()
  if(enabled&&last!=null&&row&&row.id>last&&!document.hidden){
   silence();stop(true)
   const wait=sync?offset(state.cue,row,state.serverNow):0
   timer=setTimeout(()=>{if(!document.hidden)speak(row.text,false,row.kind==='aside'?row.who:'')},wait)
  }
  last=row?.id||0
 }
 let playing=''
 function report(title){
  playing=title
  const stopButton=document.querySelector('.fmStop')
  if(stopButton)stopButton.hidden=!title
  for(const el of document.querySelectorAll('[data-voice-state]')){
   el.hidden=!title;el.textContent=title?'Playing · '+title:''
  }
 }
 function refreshVoices(){
  const select=$('voice')
  if(!select||!$('dialog').open)return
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
  const voicePanel='<section data-sound-page="Voice">'+
   '<div class="voiceButtons"><button type="button" class="prime" id="replay">Read scene</button><button type="button" id="radioRead">Read radio</button></div>'+
   '<label>Narrator<select id="voice"></select></label><p id="voiceHelp" hidden>Choose an English voice installed on this phone. Reopen after downloading one.</p>'+
   '<label><span>Speed <output id="rateRead">'+rate.toFixed(2)+'×</output></span><input type="range" id="pace90" min=".7" max="1.5" step=".05" value="'+rate+'"></label>'+
   toggle('autoRead','Read new scenes and dialogue',enabled)+toggle('paired90','Start together on both phones',sync)+
   '<p>Turn on both switches on each phone for shared narration. Timing may vary. Turn reading back on after a reload.</p></section>'
  const atmosphere='<section data-sound-page="Ambience" hidden>'+(sound?'<label>Background<select id="ambient">'+['Off','Adaptive','Weather','Wind','Rain','Blizzard','Machines','Radio'].map(k=>'<option '+(k===mode?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'+
   '<label><span>Background volume <output id="volumeRead">'+Math.round(volume*100)+'%</output></span><input type="range" id="mix90" min="0" max="1" step=".05" value="'+volume+'"></label>'+
   toggle('music90','Adaptive score · '+mood(g).music,score)+toggle('effects90','Combat and radiation sounds',effects)+
   '<button type="button" id="quiet90">Turn off background audio</button>':'<p>Background audio needs Web Audio support in this browser.</p>')+
   toggle('art90','Illustrate the latest scene',art)+'<p>Illustrations are drawn on this phone. Sound settings reset after a reload.</p></section>'
  const mic='<section data-sound-page="Mic" hidden><p id="micHelp"></p><button type="button" class="prime" id="listen90" disabled>Start hands-free action</button>'+
   '<ol><li>Wait for the mic to light up. Speak your action, then pause.</li><li>Review the draft transcribed on the host.</li><li>Say “send my action” separately when prompted to submit.</li></ol><p>Tap the live mic to cancel. Editing your draft prevents voice submission.</p></section>'
  modal('Voice & ambience','<div class="cinema"><nav class="soundTabs" aria-label="Sound settings">'+tab('Voice',true)+tab('Ambience',false)+tab('Mic',false)+'</nav><div data-voice-state role="status" hidden></div>'+voicePanel+atmosphere+mic+'</div>','',null,'<button type="button" id="silence">Stop voice</button>')
  const tabs=$('body').querySelectorAll('[data-sound-tab]')
  for(const el of tabs)el.onclick=()=>{
   for(const t of tabs)t.setAttribute('aria-pressed',String(t===el))
   for(const page of $('body').querySelectorAll('[data-sound-page]'))page.hidden=page.dataset.soundPage!==el.dataset.soundTab
   refreshMic();$('body').scrollTop=0
  }
  refreshVoices();refreshMic();report(playing)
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
 speech?.addEventListener?.('voiceschanged',refreshVoices)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
 return {settings,update,speak,silence,refreshStatus:()=>report(playing),draw:g=>project(g,art),reset(){stop(true);silence();audio.reset();last=undefined;enabled=score=effects=false;mode='Off';project(null,false)}}
}
