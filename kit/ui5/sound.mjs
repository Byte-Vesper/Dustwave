import {cinema} from './voice90.mjs'
const $=id=>document.getElementById(id)
// Accept uncompressed 16-bit mono WAV directly, including in browsers without Web Audio.
function wavSamples(bytes){
 const view=new DataView(bytes)
 if(bytes.byteLength<44||view.getUint32(0)!==0x52494646||view.getUint32(8)!==0x57415645)return
 let supported=false
 for(let pos=12;pos+8<=bytes.byteLength;){
  const chunk=view.getUint32(pos),n=view.getUint32(pos+4,true)
  pos+=8
  if(pos+n>bytes.byteLength)break
  if(chunk===0x666d7420&&n>=16){
   supported=view.getUint16(pos,true)===1&&view.getUint16(pos+2,true)===1&&view.getUint32(pos+4,true)===16000&&view.getUint16(pos+14,true)===16
  }
  if(chunk===0x64617461&&supported&&n%2===0)return new Int16Array(bytes,pos,n/2)
  pos+=n+n%2
 }
}
async function mono(blob){
 const bytes=await blob.arrayBuffer(),pcm=wavSamples(bytes)
 if(pcm)return pcm
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio||!window.OfflineAudioContext)throw Error('Use a 16 kHz mono WAV file or keyboard dictation on this browser.')
 const ac=new Audio()
 let data
 try{data=await ac.decodeAudioData(bytes)}finally{await ac.close()}
 if(data.duration>30.5)throw Error('Use a clip under 30 seconds.')
 const ctx=new OfflineAudioContext(1,Math.min(480000,Math.ceil(data.duration*16000)),16000)
 const src=ctx.createBufferSource();src.buffer=data;src.connect(ctx.destination);src.start()
 return Int16Array.from((await ctx.startRendering()).getChannelData(0),v=>Math.max(-32768,Math.min(32767,v*32767)))
}
export function audioPanel({current,esc,toast,modal,resizeMessage}){
 const canRecord=!!(window.isSecureContext&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder)
 let hold,recording,working=false,session,monitor
 const safe=t=>session===t&&current().accessId===t.id&&current().canSpeak&&!document.hidden&&!$('dialog').open
 async function listen(){
  if(working||hold||!current().canSpeak||$('message').value.trim())return toast('Start with an empty action draft.')
  const t=session={id:current().accessId}
  await start(t)
 }
 function autoStop(stream,t){
  const ctx=new (window.AudioContext||window.webkitAudioContext)()
  const meter=ctx.createAnalyser();meter.fftSize=1024
  ctx.createMediaStreamSource(stream).connect(meter)
  ctx.resume().catch(()=>stop(true))
  const data=new Uint8Array(1024)
  let count=0,quiet=0,heard=0
  const loop=setInterval(()=>{
   if(!safe(t))return stop(true)
   meter.getByteTimeDomainData(data)
   const rms=Math.sqrt(data.reduce((sum,x)=>sum+(x-128)**2,0)/data.length)
   if(rms>4){heard++;quiet=0}else quiet++
   count++
   if(heard>=3&&quiet>15)stop()
   else if(count>(t.draft?105:145)&&heard<3){stop(true);toast('No speech detected. Your draft stays here.')}
  },80)
  monitor=()=>{clearInterval(loop);ctx.close().catch(()=>{})}
 }
 async function transcribe(blob,t,captured=current().accessId){
  if(!blob||working)return
  const seat=captured
  let next=false
  working=true;$('mic').disabled=true
  try{
   if(blob.size>25000000)throw Error('Choose a smaller audio recording.')
   toast('Transcribing on the host…')
   const pcm=await mono(blob)
   if(pcm.length>480000)throw Error('Use a clip under 30 seconds.')
   if(current().accessId!==seat||!current().g)return
   const r=await fetch('/dictate',{method:'POST',headers:{'content-type':'application/octet-stream'},body:pcm})
   const result=await r.json()
   if(!r.ok)throw Error(result.error)
   if(current().accessId!==seat||!current().g)return
   const box=$('message')
   if(t){
    if(!safe(t))return
    if(t.draft){
     session=null
     if(box.value===t.draft&&/^send my action[.!]?$/i.test(result.text.trim())&&!$('ask').disabled)$('ask').click()
     else toast('Action kept as a draft.')
     return
    }
    if(box.value.trim()||!result.text?.trim())return
    box.value=result.text.trim().slice(0,box.maxLength);resizeMessage();t.draft=box.value
    toast('Review your draft. Say “send my action” to submit.')
    next=true
    setTimeout(()=>{if(safe(t)&&box.value===t.draft)start(t);else if(session===t)session=null},800)
    return
   }
   box.value=[box.value,result.text].filter(Boolean).join(' ').slice(0,box.maxLength)
   resizeMessage();toast('Review your draft before sending.')
  }catch(e){toast(e.message||'Could not read audio. Use keyboard dictation.')}
  finally{if(t&&!next&&session===t)session=null;working=false;$('mic').disabled=false}
 }
 function fallback(){
  modal('Speak your action','<p>Tap <b>Use keyboard</b>, then tap the microphone on your iPhone keyboard. Keyboard dictation uses your device settings.</p><button type="button" id="dictation">Use keyboard</button><p>Or choose a recording up to 30 seconds. Only the audio goes to your PC for local transcription.</p><input type="file" id="clip" accept="audio/*,video/mp4,video/quicktime"><p>Hold-to-talk needs a trusted HTTPS link. Your current connection is HTTP or microphone capture is unavailable.</p>')
  $('dictation').onclick=()=>{$('dialog').close();$('message').focus()}
  $('clip').onchange=e=>{const file=e.target.files[0];if(file){$('dialog').close();transcribe(file)}}
 }
 const mic=$('mic')
 function stop(cancel=false){
  if(cancel)session=null
  monitor?.();monitor=null;hold=null;mic.classList.remove('live')
  if(recording){
   recording.discard=cancel;recording.stop()
   recording.stream.getTracks().forEach(t=>t.stop());recording=null
  }
 }
 async function start(t){
  if(hold||working)return
  const ticket=hold={},captured=current().accessId
  if(!t)session=null
  let stream
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(hold!==ticket||captured!==current().accessId||t&&!safe(t)){stream.getTracks().forEach(t=>t.stop());if(hold===ticket)stop(true);return}
   const rec=recording=new MediaRecorder(stream),chunks=[]
   rec.ondataavailable=e=>chunks.push(e.data)
   rec.onstop=()=>{if(!rec.discard)transcribe(new Blob(chunks,{type:rec.mimeType}),t,captured)}
   rec.start();mic.classList.add('live')
   if(t){autoStop(stream,t);toast(t.draft?'Say “send my action” or tap the mic to cancel.':'Listening for your action…')}
   setTimeout(()=>{if(hold===ticket)stop()},29000)
  }catch{stream?.getTracks().forEach(t=>t.stop());hold=null;recording=null;stop(true);fallback()}
 }
 if(!canRecord)mic.onclick=fallback
 else{
  mic.onpointerdown=e=>{e.preventDefault();if(session){stop(true);return}mic.setPointerCapture(e.pointerId);start()}
  mic.onpointerup=()=>stop()
  mic.onpointercancel=mic.onlostpointercapture=()=>stop(true)
  mic.oncontextmenu=e=>e.preventDefault()
  mic.onkeydown=e=>{if(e.key===' '&&!e.repeat){e.preventDefault();start()}}
  mic.onkeyup=e=>{if(e.key===' ')stop()}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(true)})
 return cinema({current,esc,toast,modal,canRecord,listen,stop})
}
