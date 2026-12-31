import {friends} from './friends140.mjs'
import {hostTools} from './host136.mjs'
import {profilePanel,player,playerName,badge,castView} from './profiles135.mjs'
import {tableFetch,ids,roomId,face} from './table-options.mjs'
import {pathConsole} from './paths.mjs'
import {shotBase,shotDistance,locationCost,firingMods} from './field-rules.mjs'
import {figure,updateFigure,practice} from './field-kit.mjs'
import {reviewButton} from './explore.mjs'
import {sessionStrip} from './story-desk.mjs'
import {reportHTML,refreshDesk} from './gm-tools.mjs'
import {explainRoll,packIntent,packSummary} from './pack.mjs'
import {calendar} from './valley.mjs'
import {genders} from './identity.mjs'
import {chances,percent} from './team.mjs'
import {battlePanel,ammoLabel,coachHTML} from './combat.mjs'
import {drafts,heading,logReader} from './radio.mjs'
import {controls} from './control.mjs'
import {openKit,confirmKit} from './signal120.mjs'
import {audioPanel} from './sound.mjs'
import {television} from './atlas.mjs'
import {dispatchButton} from './bus130.mjs'
import {terminal} from './console.mjs'
import {poolCosts,stormAim} from './frost.mjs'
import {locations,vitals,foes,attackProfile,difficulty,testTarget} from './items.mjs'
const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=id=>'<svg><use href="#'+id+'"/></svg>'
const btn=(id,name,cls='',label='')=>'<button type="button" '+(label?'aria-label="'+esc(label)+'" ':'')+'data-do="'+id+'" class="'+cls+'">'+name+'</button>'
const field=(name,label,v='',type='text',max=9999,min=0)=>'<label>'+label+'<input required name="'+name+'" type="'+type+'" value="'+esc(v)+'" '+(type==='number'?'min="'+min+'" max="'+max+'"':'')+'></label>'
const select=(name,label,items,val)=>'<label>'+label+'<select name="'+name+'">'+items.map((s,i)=>'<option '+(s===val?'selected':'')+' value="'+esc(s)+'">'+esc(s)+'</option>').join('')+'</select></label>'
const hostPage=['127.0.0.1','localhost'].includes(location.hostname)
let showPhones=location.hash==='#phones'&&hostPage
if(showPhones)history.replaceState({},'','/')
// Invitation links only request a seat. The host still approves a matching device label.
let invitation=hostPage?null:/^#guest=([-_A-Za-z0-9]{43})$/.exec(location.hash)?.[1]
if(!hostPage&&location.hash)history.replaceState({},'',location.pathname+location.search)
try{sessionStorage.removeItem('seat');localStorage.removeItem('dustwave.seat')}catch{}
const cast=castView()
let numbered=!!roomId
const joining=p=>numbered||p?.room?'Player '+(ids.indexOf(p.seat)+1):p.seat
function numberSeats(){
 numbered=true
 for(const [i,b] of [...$('seatChoices').children].entries()){
  b.querySelector('b').textContent=i+1
  b.childNodes[1].textContent='Join as player '+(i+1)+' '
 }
}
numberSeats()
let accessId=0,pollTimer,waiting=null
function joinScreen(reason,pending=null){
 input.reset();reader.reset();cast.set(null);delete document.body.dataset.reading;delete document.body.dataset.motion
 if(g){
  audio.reset();exitTV();device.close()
  $('dialog').close();showParty(false)
  for(const id of ['entries','players','actions','pools','poolChanges','device'])$(id).replaceChildren()
  $('players').lastRoster=null
  $('message').value=''
 }
 accessId++;g=null;state={}
 lastJournal=undefined;document.body.removeAttribute('data-new-clue')
 waiting=pending
 if(waiting)invitation=null
 $('joinReason').textContent=invitation?'You’re invited as Player 2. Join, then tell the host your device name.':reason
 $('seatChoices').children[0].hidden=!!invitation
 $('seatChoices').hidden=!!waiting
 $('pendingPhone').hidden=!waiting
 $('deviceName').textContent=waiting?.label||''
 $('joinError').textContent=''
 document.body.dataset.access='join'
}
async function phoneCall(type,data={},signal){
 const res=await tableFetch('/api',{signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type,boot:state.boot,...data})})
 const reply=await res.json()
 if(!res.ok)throw Error(reply.error||'Unable to update phone access.')
 return reply
}
async function pair(seat){
 if(sending)return
 sending=true;accessId++;clearTimeout(pollTimer)
 try{
  const result=await phoneCall('pair',{seat,invitation:invitation||undefined})
  joinScreen('Waiting for approval as '+joining(result.waiting)+'.',result.waiting)
 }catch(e){
  if(invitation){invitation=null;joinScreen('Ask for a new link or choose your player manually.')}
  $('joinError').textContent=e.message
 }
 finally{sending=false;pollTimer=setTimeout(poll,1200)}
}
async function signOut(){
 if(sending)return false
 sending=true;accessId++;clearTimeout(pollTimer)
 try{
  await phoneCall('leave')
  if(state.room?.profiles.some((p,i)=>p.name!==ids[i]))numberSeats()
  joinScreen('Choose a player to request access.')
  return true
 }catch(e){if(g)problem(e.message);else $('joinError').textContent=e.message;return false}
 finally{sending=false;pollTimer=setTimeout(poll,1400)}
}
$('seatChoices').onclick=e=>{const seat=e.target.closest('[data-seat]')?.dataset.seat;if(seat)pair(seat)}
$('cancelPair').onclick=signOut
let state={},g,sending=false,timer,handler,modalRev,modalBoot
const admin=()=>state.admin===true
const mobile=matchMedia('(max-width:760px), (max-height:500px) and (max-width:1024px) and (pointer:coarse)')
const logView=$('log')
let follow=true,missed=false,layoutFrame
const input=drafts($('message'),resizeMessage)
const reader=logReader({feed:logView,list:$('entries'),latestBtn:$('latest'),unreadBtn:document.querySelector('[data-page=game]'),readout:$('latestLabel'),onLatest:latest})
function latest(){
 if(!logView.clientHeight)return
 reader.clear();logView.scrollTop=logView.scrollHeight
 follow=true;missed=false;$('latest').hidden=true
}
function keepReadingPosition(){
 if(!follow||!logView.clientHeight)return
 if(g?.log.length===1&&logView.scrollTop===0&&document.activeElement!==$('message'))return
 latest()
}
logView.addEventListener('scroll',()=>{
 if(!logView.clientHeight)return
 follow=logView.scrollHeight-logView.scrollTop-logView.clientHeight<32
 $('latest').hidden=follow;if(follow)reader.clear()
})
function showParty(open){
 document.body.classList.toggle('inParty',open)
 $('partyToggle').setAttribute('aria-expanded',String(open))
 $('partyLabel').textContent=open?'Back to game':'Party'
 if(!open){poolEditor(false);if(follow)latest()}
}
function arrange(){
 showParty(false)
 if(mobile.matches)logView.append($('actions'))
 else $('composer').before($('actions'))
 if(!g)$('message').placeholder=mobile.matches?'What do you do?':'Describe your action or talk to the party…'
 $('message').rows=mobile.matches?1:2
 resizeMessage()
}
function packLabel(){
 if(!g||!state.ready||state.busy||g.pending||g.enemy||g.turn.retry||g.turn.mine)return
 const preview=document.querySelector('#actions .previewLink')
 if(preview)preview.hidden=!$('message').value.trim()
 const op=packIntent($('message').value)
 $('ask').textContent=op?.kind==='drink'?'Drink 1':op?'Check pack':'Ready'
}
function resizeMessage(){
 packLabel()
 const el=$('message')
 el.style.height=''
 if(mobile.matches&&el.value)el.style.height=Math.min(94,el.scrollHeight)+'px'
 keepReadingPosition()
}
function fitScreen(){
 cancelAnimationFrame(layoutFrame)
 layoutFrame=requestAnimationFrame(()=>{
 const v=window.visualViewport
 if(v&&v.scale!==1)return
 const height=Math.floor(v?.height||innerHeight)
 const root=document.documentElement
 root.style.setProperty('--screen',height+'px')
 root.style.setProperty('--pan',(v?.offsetTop||0)+'px')
 root.classList.toggle('short',height<600)
 root.classList.toggle('tiny',height<425)
 keepReadingPosition()
 if($('dialog').open&&$('body').contains(document.activeElement)){
 const r=document.activeElement.getBoundingClientRect()
 if(r.bottom>$('bottom').getBoundingClientRect().top||r.top<$('title').getBoundingClientRect().bottom)document.activeElement.scrollIntoView({block:'center'})
 }
 })
}
mobile.addEventListener('change',arrange)
window.visualViewport?.addEventListener('resize',fitScreen)
window.visualViewport?.addEventListener('scroll',fitScreen)
window.addEventListener('resize',fitScreen)
$('message').addEventListener('input',resizeMessage)
arrange();fitScreen()
function toast(s){$('toast').textContent=s;$('toast').style.display='block';clearTimeout(timer);timer=setTimeout(()=>$('toast').style.display='none',4300)}
function problem(s){if($('dialog').open)$('err').textContent=s;else toast(s)}
let disconnected=false,polling=false
function signal(down){
 if(down===disconnected)return
 disconnected=down
 $('signal').hidden=!down
 $('signalText').textContent=down?'Connection lost · Draft kept':''
 if(g)render(false)
}
async function request(type,data={}){
 const id=accessId,requestedBoot=state.boot
 const r=await tableFetch('/api',{method:'POST',redirect:'manual',headers:{'Content-Type':'application/json'},...(type==='state'?{signal:AbortSignal.timeout(9000)}:{}),body:JSON.stringify({type,viewAs:state.who,boot:state.boot,rev:state.rev,...(type==='state'&&admin()&&$('play133')&&$('dialog').open?{watchTest:true}:{}),...(g?.paths?.active?{tableId:g.table.id,roundId:g.turn.id}:{}),...data})})
 if(r.type==='opaqueredirect'||!r.headers.get('content-type')?.includes('application/json')){
  signal(true);throw Error('Reconnect to sign in again. Your draft stays in this tab.')
 }
 const reply=await r.json()
 if(id!==accessId)return
 if(reply.release)$('version').textContent='v'+reply.release
 signal(false)
 if(r.status===403){
  if(reply.numbered)numberSeats()
  if(waiting&&waiting.id===reply.waiting?.id){$('joinError').textContent='';return}
  const reason=reply.waiting?'Waiting for approval as '+joining(reply.waiting)+'.':waiting?'Request expired or declined. Choose a player to try again.':g?'This device was signed out. Choose your player to reconnect.':'Choose your player. The host will ask for approval once.'
  if(!invitation&&!waiting&&document.body.dataset.access==='join'&&!reply.waiting&&$('joinError').textContent)return
  joinScreen(reason,reply.waiting)
  return
 }
 if(r.status===409){location.reload();return}
 if(!r.ok&&roomId&&!g&&type==='state'){
  joinScreen(reply.error)
  $('seatChoices').hidden=true
  $('joinError').innerHTML='<a href="/">Open my regular table</a>'
  return
 }
 if(!r.ok)throw Error(reply.error)
 if(type==='state'&&(sending||requestedBoot!==state.boot))return
 if(reply.boot===state.boot&&reply.rev<state.rev)return
 if(g&&reply.g&&(!!g.paths?.active!==!!reply.g.paths?.active||g.table.id!==reply.g.table.id||state.boot!==reply.boot&&!$('phoneCards'))){
  $('dialog').close();reader.reset();device.close();audio.reset();latest()
  if(g.table.id!==reply.g.table.id){
   input.park()
   toast('Now playing '+reply.g.table.name+' · Round '+reply.g.turn.round)
  }
 }
 const update=!!reply.g||!!g&&reply.profileEdits&&ids.some(k=>state.profileEdits?.[k]!==reply.profileEdits[k])
 waiting=null
 state={...state,...reply};g=state.g
 state.room??={id:'',title:'Home table',profiles:ids.map(name=>({name,avatar:'initial'}))}
 cast.set(g,state)
 document.body.dataset.access='playing'
 render(update)
 if(state.admin&&state.setup)host.welcome()
 else beta.arrive()
}
async function send(type,data={}){
 if(sending)return false
 sending=true
 try{await request(type,data);return !!g}
 catch(e){if(e.name==='TypeError'||e.name==='TimeoutError')signal(true);problem(e.message);return false}
 finally{sending=false}
}
window.addEventListener('online',()=>poll())
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()})
async function poll(){
 if(polling)return
 polling=true;clearTimeout(pollTimer)
 if(!sending)try{await request('state')}catch(e){
 signal(true)
 $('mobileMode').textContent=$('mode').textContent='Reconnecting…'
 if(waiting)$('joinError').textContent='Reconnecting to the table…'
 if(!g)$('loading').textContent='Can’t reach the table. Check your connection and the table host. Retrying…'
 }
 polling=false
 if(document.body.dataset.access!=='join'||waiting)pollTimer=setTimeout(poll,document.hidden?10000:1400)
}
function entry(item){
 const {who,text,kind,details}=item,story=kind==='story'
 if(item.tracking)return '<section class="trackedChanges" data-log="'+Number(item.id)+'"><strong>Auto-tracked</strong><div>'+esc(text)+'</div>'+(admin()&&g.table.refund?.event===item.id?btn('refund','Return items'):'')+'</section>'
 if(kind==='brief')return '<div class="combatBrief" data-log="'+Number(item.id)+'"><b>'+esc(who)+'</b> · '+esc(text)+'</div>'
 if(kind==='event')return '<div data-log="'+Number(item.id)+'" class="event">'+esc(who)+' · '+esc(text)+'</div>'
 const review=story&&g.audit?reviewButton(g,item):''
 const owner=ids.includes(who)?player(state,who):null
 const role=kind==='aside'?'Conversation':story?'Game master':kind==='roll'?'Roll':'Player'
 return '<article data-log="'+Number(item.id)+'" class="entry '+(story?'storyText':esc(who))+'"><div class="avatar '+(story?'storyIcon':esc(who))+'">'+(story?icon('radio'):kind==='roll'?icon('dice'):esc(owner?face(owner):who[0]))+'</div><div><h3 data-literal>'+esc(owner?owner.name:who)+'<span class="role">'+role+'</span>'+review+'</h3><p'+(kind==='chat'&&!/^Assist /.test(text)?' data-literal':'')+'>'+esc(kind==='chat'&&/\b(cover|help|hand|pass|give|guide|once|if|when|assist|boost|back)\b/i.test(text)?cast.translate(text):text)+'</p>'+(details?'<div class="rolls">'+details.dice.map(d=>'<b>'+d+'</b>').join('')+'</div><div class="info">'+esc(details.label)+'</div>':'')+(item.refs?.length?'<details class="refs"><summary>Rules consulted</summary>'+item.refs.map(r=>'<span>'+refLabel(r)+'</span>').join('')+'</details>':'')+'</div></article>'
}
function refLabel(r){return esc(r.book)+' p. '+r.page+(r.pdf!==r.page?' (PDF '+r.pdf+')':'')}
const battle=battlePanel({$,esc,btn,field,select,modal,guarded,roll,current:()=>({g,state})})
let lastPhase='',ideaList=[],lastPoolBoot,lastPoolTable
function canPlan(){return state.ready&&!g.pending&&!g.enemy&&!g.turn.retry}
function turns(){
 const {turn:t,pending:q,enemy:e}=g,{who,busy,ready}=state
 const {task,other,online,partner,mine}=heading(g,state),active=canPlan()
 const own=!!t.mine
 const blocked=busy||t.retry||t.submitted.length>0
 const status=busy&&(state.diagnostics?.active||g.paths?.active&&Number.isInteger(state.pathSeconds))?'Round '+t.round+' · '+calendar(g.world).time:busy?(state.stage||'GM responding…'):t.retry?'Turn saved':q?.offer?q.who+' to decide':q?q.who+' to roll':e?e.turn+' to act':active?'Round '+t.round+' · '+calendar(g.world).time:g.mode==='ai'?'Qwen paused':g.world.place==='relay'?'Guided adventure':'Exploration'
 $('mobileMode').textContent=$('mode').textContent=status
 $('roll').disabled=!!(disconnected||blocked||(e&&e.turn!==who)||(q&&q.who!==who))
 $('roll').innerHTML=icon(e?'target':'dice')+(e?'Attack':q?.offer?'Decide':q?'Roll '+esc(q.skill):'Skill test')
 $('manual').hidden=g.paths?.active||!ready||!!q||!!e||blocked
 const waitingForPartner=active&&own&&!busy
 $('ask').hidden=!!(q||e||waitingForPartner)
 $('roll').hidden=waitingForPartner
 $('waitingGM').hidden=!waitingForPartner
 $('mic').hidden=true
 $('ask').disabled=disconnected||busy||!!q||!!e
 $('ask').classList.toggle('ready',active&&!own)
 $('ask').textContent=busy?'Thinking…':!ready?'Connect':t.retry?'Retry GM':q||e?'In play':g.paths?.active?'Act solo':'Ready'
 packLabel()
 $('message').placeholder=active&&!own?'What do you do?':'Talk to the party…'
 $('message').maxLength=active&&!own?1200:2000
 $('post').disabled=disconnected||busy||t.retry
 $('post').innerHTML=active&&!own?'Chat':icon('send')
 $('post').setAttribute('aria-label',active&&!own?'Open party chat':active?'Send public chat':'Send to table')
 $('post').title=$('post').getAttribute('aria-label')
 $('goScene').hidden=!g.log.some(r=>r.kind==='story')
 $('roll').classList.toggle('myRoll',mine&&!blocked)
 $('journal').textContent='Journal'
 showClueBadge()
 const bar=$('roundBar')
 bar.hidden=!!(busy&&(state.diagnostics?.active||g.paths?.active&&Number.isInteger(state.pathSeconds)))||!ready&&!t.retry&&!q&&!e&&!t.submitted.length
 const line=g.paths?.active&&!busy&&!t.retry&&!q&&!e?'Private action · Chat by radio':!ready&&t.submitted.length?'Reconnect Qwen to continue':waitingForPartner?'Waiting for '+other:task
 const tag=partner?'Ready':online?'Online':'Away'
 const statusBadge='<span class="partner '+(partner?'locked':online?'here':'')+'" aria-label="'+other+' '+tag+'"><i></i>'+(waitingForPartner?'':esc(other)+' · ')+tag+'</span>'
 const lineContent='<span class="nextTask">'+esc(line)+(q&&t.next?' · '+esc(t.next)+' next':'')+'</span>'
 const content=lineContent+(active&&admin()&&t.submitted.length===1?btn('solo','Pass for absent player','flat'):partner&&!own?'<span class="partner locked">Your move</span>':statusBadge)
 if(bar.innerHTML!==content)bar.innerHTML=content
 if(q?.offer){
  $('actions').innerHTML='<section class="testCall"><strong>'+esc(q.who)+' · Success at a cost?</strong><span>'+esc(q.offer)+'</span><small>+1 GM AP · '+(who===q.who?'Tap Decide to choose.':'Waiting for '+esc(q.who))+'</small></section>'
 }
 if(!e&&!q&&(busy||t.retry)){$('actions').replaceChildren();$('actions').classList.remove('options');return}
 if(busy)return
 if(!active)return
 if(own){
  $('actions').classList.remove('options')
  const plan=esc(t.mine)
  const summary=t.mine.length>140||t.mine.split('\n').length>3?'<details><summary>View your action</summary><p>'+plan+'</p></details>':'<p>'+plan+'</p>'
  $('actions').innerHTML='<div class="submittedRow"><div class="intent"><b>✓ Action ready</b>'+summary+'</div>'+btn('withdraw','Withdraw','undoPlan')+'</div>'
  $('actions').querySelector('.undoPlan').disabled=disconnected
 }else{
  $('actions').classList.remove('options')
  const ideas=g.adventure?.lesson?btn('lesson131','Lesson <b>'+(g.adventure.lesson.proposer?'!':g.adventure.chapter)+'</b>','suggestLink'):t.options.length&&g.table.rules?.ideas!=='hide'?btn('suggest','Ideas <b>'+t.options.length+'</b>','suggestLink'):''
  const help=g.paths?.active?'':g.players[who].hp&&g.players[other].hp?btn('assist','Assist','assistLink','Assist '+playerName(state,other)):''
  $('actions').innerHTML='<div class="actionTools">'+btn('previewAction','Preview','previewLink')+ideas+help+btn(g.paths?.active?'path-ask':'talkGM','Ask GM','talkLink')+'</div>'
  packLabel()
 }
}
async function previewAction(){
 const text=$('message').value.trim()
 if(!text||input.kind!=='action'||!canPlan()||state.busy||g.turn.mine)return
 const stamp={roundId:g.turn.id,tableId:g.table.id,rev:state.rev,boot:state.boot,viewAs:state.who}
 const fresh=()=>canPlan()&&!state.busy&&!g.turn.mine&&state.who===stamp.viewAs&&stamp.rev===state.rev&&stamp.boot===state.boot&&g.turn.id===stamp.roundId&&g.table.id===stamp.tableId&&$('message').value.trim()===text
 modal('Action preview','<p id="previewWait" role="status">Checking your draft…</p>')
 const panel=$('previewWait')
 try{
  const r=await tableFetch('/api',{method:'POST',redirect:'manual',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(8000),body:JSON.stringify({type:'forecast',text,...stamp})})
  const data=await r.json()
  if(!panel.isConnected||!$('dialog').open)return
  if(!r.ok||data.error)throw Error(data.error||'Preview unavailable. Your draft is still here.')
  if(!fresh()||['roundId','tableId','rev','boot'].some(k=>stamp[k]!==data[k]))throw Error('The table changed. Reopen Preview.')
  const {kind,title,detail,test:q,effect,changes=[]}=data.forecast
  const caption={team:'Team move',sequence:'Planned actions',local:'Immediate action',test:'Likely test',combat:'Combat',blocked:'Cannot proceed',story:'GM judgment',routine:'No roll expected',lookup:'Private lookup',supply:'Supply plan'}
  const player=g.players[state.who]
  const test=q?'<section class="forecastTest"><strong>'+esc(q.attr+' + '+q.skill)+' · '+(q.opposed?'Opposed':'D'+q.difficulty)+'</strong>'+
    '<span>Target '+testTarget(player,q.attr,q.skill)+(q.opposed?' · Difficulty pending':' · '+esc(percent(chances(player,q.attr,q.skill,q.difficulty)[0]))+' on 2d20')+'</span></section>':''
  const why=q?'<details><summary>Why this test?</summary><p>'+esc([q.source,q.page?'p. '+q.page:'',q.reason,q.modifier].filter(Boolean).join(' · '))+'</p></details>':''
  const html='<div id="actionForecast" class="gmPane"><div class="gmSignal"><small>'+esc(caption[kind])+'</small><strong>'+esc(title)+'</strong></div>'+
   '<p class="forecastDraft">'+esc(text)+'</p>'+test+'<p>'+esc(detail)+'</p>'+changes.map(c=>'<div class="gmLine">'+esc(c)+'</div>').join('')+
   '<p class="forecastEffect">'+esc(effect)+'</p>'+why+'<small>Private preview · Nothing submitted</small></div>'
  const label=kind==='blocked'||kind==='lookup'?null:g.paths?.active?'Act solo':kind==='local'?'Apply now':'Ready'
  modal('Action preview',html,label,!label?null:async()=>{
   if(!fresh())throw Error('The table or draft changed. Reopen Preview.')
   const ok=await guarded('ready',{roundId:stamp.roundId,text,reviewed:true})
   if(ok){input.clear('action',text);latest()}
   return ok
  },btn('editPreview','Edit draft'))
 }catch(e){
  if(panel.isConnected)panel.textContent=e.name==='Error'?e.message:'Preview unavailable. Your draft is still here.'
 }
}
let lessonStamp
function sameLesson(){
 return lessonStamp&&modalBoot===state.boot&&lessonStamp===JSON.stringify([g.table.id,g.turn.id,g.adventure?.chapter,state.who,g.turn.lesson?.team,g.turn.options])
}
function ideaCards(inLesson=false){
 const {who}=state,t=g.turn
 ideaList=[...t.options]
 const role=t.lesson?.role
 const cards=ideaList.map((label,i)=>({label,i})).sort((a,b)=>Number(b.label===role?.text)-Number(a.label===role?.text)).map(({label,i})=>{
   const hint=t.previews?.[i]
   const odds=hint&&chances(g.players[who],hint.attr,hint.skill,hint.difficulty)[0]
   const op=packIntent(label)
   const details=t.lesson?.free[i]?'<small class="testHint">No roll · story action</small>':op?'<small class="testHint" aria-hidden="true">'+esc(packSummary(g.players[who],op).slice(0,110))+' · No roll</small>':hint?'<small class="testHint" aria-hidden="true">'+esc(hint.skill)+' · D'+hint.difficulty+' · '+esc(percent(odds))+' on 2d20<br>'+esc(g.adventure?.lesson&&hint.source==='Published adventure'?hint.attr+' + '+hint.skill+' · Adventure p. '+hint.page:hint.source)+'</small>':''
   const team=t.lesson?.team,featured=team?.index===i
   if(inLesson&&featured&&team.lead===who)return ''
   const origin=role&&role.text===label
   const cue=origin?'<small class="role132">'+esc(g.players[who].origin+' · '+role.theme)+'</small>':featured?'<small class="leadHint">'+esc(team.lead===who?'Suggested lead':'Lead instead')+'</small>':''
   return btn('idea'+i,'<span>'+cue+esc(label)+details+'</span>'+icon('next'),origin?'origin132':featured?'leadChoice':'')
  }).join('')
 return '<div class="ideaList">'+cards+'</div>'
}
function suggestions(){
 if(!canPlan()||g.turn.mine||state.busy)return
 modal('Action ideas','<p class="ideaGuide">Tap an idea to fill your draft or check your pack.</p>'+ideaCards())
}
function teamworkCard(){
 const t=g.turn.lesson?.team
 if(!t)return ''
 const {lead,helper,skill,attr,difficulty,target,crit}=t
 const mine=lead===state.who
 const odds=chances(g.players[lead],attr,skill,difficulty,g.players[helper],t)
 const price=poolCosts(g.players[lead],skill)[1]
 const pool=difficulty>1?' · '+percent(odds[0])+' with help · '+percent(odds[1])+' with help and '+price+' AP':''
 const why=attr+' + '+skill+' · D'+difficulty+' · target '+target+(crit>1?' · 1–'+crit+' score two':'')+pool
 const label=mine?'Try leading · '+helper+' can assist':'Try assisting · '+lead+' leads'
 const form=mine?btn('idea'+t.index,'Draft '+esc(skill)+' check'):btn('lessonAssist','Review Assist for '+esc(lead))
 return '<section class="duo131"><b>'+esc(label)+'</b><p>'+esc(g.turn.options[t.index])+'</p><small>'+esc(lead+' · '+why)+'</small>'+form+'</section>'
}
function lessonResults(l){
 const rows=(l.recent||[]).map(r=>{
  const result=r.cost?'Success at a cost':r.success?'Success':'Miss'
  const assist=r.helper?(r.leadHits?r.helper+' added '+r.counted+' '+(r.counted===1?'success':'successes')+'.':r.helper+' rolled, but the lead needs a success first.'):''
  const note=[assist,r.complications&&!r.cost?r.complications+' complication'+(r.complications===1?'':'s')+'.':'',!r.success?'Follow the consequence or try a different approach.':''].filter(Boolean).join(' ')
  return '<div><b>'+esc(r.player+' · '+r.skill+' · '+result)+'</b><p>'+esc(r.hits+' '+(r.hits===1?'success':'successes')+' against D'+r.difficulty+'. '+note)+'</p></div>'
 }).join('')
 return rows?'<section class="results131"><small>Last roll</small>'+rows+'</section>':''
}
function graduationHTML(s,who){
 const people=[...s.people].sort((a,b)=>Number(b.who===who)-Number(a.who===who)).map(p=>{
  const training=p.skills.length?'Led '+p.led+' · passed '+p.passed+' · '+p.skills.join(', '):'No recorded checks led'
  const assist=p.assists?p.assists+(p.assists===1?' Assist':' Assists')+' · '+p.counted+(p.counted===1?' success':' successes')+' counted':''
  return '<section class="record132"><small>'+esc(p.origin+' · Level '+p.level)+'</small><h3>'+esc(p.who+(p.who===who?' · You':''))+'</h3><p>'+esc(training)+'</p>'+
   (assist?'<p>'+esc(assist)+'</p>':'')+(p.words?'<blockquote>“'+esc(p.words)+'”</blockquote>':'')+'</section>'
 }).join('')
 const chapters=s.chapters.map(c=>'<details><summary>'+esc(c.name+' · '+c.count)+'</summary><p>'+esc(c.topics.join(' · '))+'</p></details>').join('')
 const totals=[s.checks+' skill '+(s.checks===1?'test':'tests'),s.banked+' AP earned on checks',s.costs?s.costs+' accepted at a cost':'',s.fights?s.fights+(s.fights===1?' fight':' fights')+' · '+s.victories+(s.victories===1?' victory':' victories'):''].filter(Boolean).join(' · ')
 return '<section class="cap132"><small>'+s.lessons+' lessons · '+s.chapters.length+' quests</small><h3>Tutorial complete</h3>'+
  (s.ending?'<blockquote>'+esc(s.ending)+'</blockquote>':'')+'<p>'+esc(totals)+'</p></section>'+people+
  '<section><small>Back in Dead Air</small><p>Check your original sheets and supplies. Hunger, thirst and sleep matter again. Before a hard check, compare targets and decide who can Assist. In a firefight, check cover before spending your minor action.</p><p>Open Data → Table → Campaigns → Saved and choose Dead Air together. Your tutorial stays in its own save.</p></section>'+
  '<small>Review by quest</small>'+chapters
}
function openLesson(){
 const a=g.adventure,l=a?.lesson
 if(!l)return
 const {who}=state,p=g.players[who],q=g.pending,e=g.enemy
 lessonStamp=JSON.stringify([g.table.id,g.turn.id,a.chapter,who,g.turn.lesson?.team,g.turn.options])
 const title=a.done?'Graduation recap':'Lesson '+a.chapter+' / '+a.count
 const next=a.done?'Use Data → Table → Campaigns to resume a save. Your tutorial remains here.':e?e.turn+' to act. Open Combat and check cover, range and HP before committing.':q?q.offer?'Review the cost before accepting.':q.who+' rolls '+q.attr+' + '+q.skill+' at D'+q.diff+'. '+(q.assist?q.assist.who+' adds one die. ':'')+'Use the roll button in Game.':g.turn.mine?'Your action is ready. Wait for your partner or withdraw to edit it.':state.busy?'Qwen is resolving the scene.':g.turn.retry?'Resolve the saved reply to continue.':!state.ready?'Reconnect Qwen to play.':input.kind!=='action'?'Switch to action mode in Game to use a draft.':'Choose a draft or write your own. Only Ready submits it.'
 const canDraft=!a.done&&canPlan()&&!state.busy&&!g.turn.mine&&input.kind==='action'
 const mine=l.proposer===who
 const op=mine?'cancel':l.proposer?'agree':'propose'
 const subject=l.final?'ending':'lesson'
 const caption=mine?'Withdraw request':l.proposer?'Confirm '+subject:l.final?'Propose ending':'Ask to finish lesson'
 const action=l.entry&&!state.busy
 const stalled=action&&a.chapter===1&&g.turn.round>2
 const review=action?'<section class="verify131"><b>'+esc(l.proposer?l.proposer+' proposed finishing this '+subject:l.final?'Happy with the ending?':stalled?'Already working together?':'Did Qwen miss the outcome?')+'</b><p>'+esc(l.final?'Both phones must confirm the last scene.':stalled?'If the standoff is over, agree here to move on. Both players must confirm. You can also keep talking.':'Only use this if the latest story settled the goal. Both players must agree. Playing on clears the request.')+'</p><blockquote>'+esc(g.log.find(x=>x.id===l.entry)?.text||'')+'</blockquote>'+btn('lessonVote131',caption)+(op==='agree'?btn('lessonSkip131','Keep playing'):'')+'</section>':''
 const archive=l.learned.length?'<details><summary>Previous lessons · '+l.learned.length+'</summary>'+l.learned.map((r,i)=>'<section><b>'+esc((i+1)+' · '+r.topic)+'</b><p>'+esc(r.tip)+'</p><small>Starter Rules · '+esc(r.rules)+'</small></section>').join('')+'</details>':''
 if(a.done&&l.graduation)return modal(title,'<div class="lesson131 graduation132">'+graduationHTML(l.graduation,who)+archive+'</div>')
 const progress=Array.from({length:a.count},(_,i)=>'<i class="'+(i<l.learned.length?'past':i===a.chapter-1?'now':'')+'"></i>').join('')
 const team=canDraft&&g.turn.lesson?.team
 const tip='<p>'+esc(l.tip)+'</p><small>Starter Rules · '+esc(l.rules)+'</small>'
 const note='<section><small>'+esc(l.quest)+'</small><div class="track131" aria-hidden="true">'+progress+'</div><h3>'+esc(a.done?'You finished all three quests':l.topic)+'</h3><p>'+esc(a.goal)+'</p>'+(!a.done&&!team?tip:'')+'</section>'
 const coach=coachHTML(g,esc)
 const status=team?teamworkCard()+'<details><summary>How this works · '+esc(team.skill)+'</summary>'+tip+'</details>':canDraft&&g.turn.lesson?.coach?.title==='Play your part'?'':'<p class="lead131">'+esc(next)+'</p>'
 const pair=who+' · '+p.origin+' · Level '+p.level
 const role=canDraft&&a.chapter===1&&p.background?'<p>'+esc(p.background)+'</p>':''
 const alert=l.alert?'<p class="lead131">'+esc(l.alert)+'</p>':''
 const earlyReview=l.proposer||l.final||stalled
 const ideas=canDraft?'<small>'+esc(team?'Other ideas · '+who:pair)+'</small>'+role+ideaCards(true):''
 modal(title,'<div class="lesson131">'+note+alert+(earlyReview?review:'')+coach+status+lessonResults(l)+ideas+(earlyReview?'':review)+archive+'</div>')
}
async function lessonVote(cancel){
 const a=g.adventure,l=a?.lesson
 if(modalBoot!==state.boot||modalRev!==state.rev||!l?.entry)return problem('The table changed. Reopen Lesson.')
 const op=cancel||l.proposer===state.who?'cancel':l.proposer?'agree':'propose'
 if(await guarded('lesson131',{op,tableId:g.table.id,roundId:g.turn.id,chapter:a.chapter,entry:l.entry})){
  if(g.adventure?.lesson?.graduation)return openLesson()
  $('dialog').close()
 }
}
function poolEditor(open){
 $('poolChanges').hidden=!open
 $('editPools').textContent=open?'Done':'Adjust'
 $('editPools').setAttribute('aria-expanded',String(open))
}
function drawPools(){
 const pips=Array.from({length:g.apCap},(_,i)=>'<i class="'+(i<g.ap?'filled':'')+'"></i>').join('')
 $('pools').innerHTML='<span>Party <b>'+g.ap+'/'+g.apCap+'</b></span><span class="pips" aria-hidden="true">'+pips+'</span><span>GM <b>'+g.gm+'</b></span>'
 $('poolChanges').innerHTML=['ap','gm'].map(k=>{
  const label=k==='ap'?'Party':'GM'
  return '<div class="pool">'+label+' AP<div class="push"></div>'+btn(k+'-','−','','Remove one '+label+' AP')+'<b>'+g[k]+'</b>'+btn(k+'+','+','','Add one '+label+' AP')+'</div>'
 }).join('')
}
function rosterRow(id,p){
 const max=vitals(p).maxHP,{who,present}=state
 const online=present[id],submitted=g.turn.submitted.includes(id)
 const activity=g.pending?.who===id?(g.pending.offer?'Deciding':'Rolling'):g.enemy?.turn===id?'Acting':submitted?'Ready':''
 const person=player(state,id)
 const seat=(id===who?'You':p.name===person.name?'':person.name)
 const detail=[seat,'Lvl '+p.level,online?'Online':'Away'].filter(Boolean).join(' · ')
 return '<div class="player"><div class="row"><div class="playerId"><div class="name" data-literal>'+esc((person.avatar==='initial'?'':face(person)+' ')+p.name)+'</div><div class="small" data-literal>'+esc(detail)+'</div></div>'+
  (activity?'<span class="playerState">'+activity+'</span>':'')+btn('sheet-'+id,'Sheet')+'</div>'+
  '<div class="row hp">HP <progress aria-label="'+esc(p.name)+' HP" value="'+p.hp+'" max="'+max+'"></progress>'+p.hp+' / '+max+'</div>'+
  '<div class="loadoutLine"><span>'+esc(p.weapon)+' · '+esc(ammoLabel(p))+'</span><b>DR '+esc(p.dr)+'</b></div>'+
  (p.injuries?'<div class="gold">Injury · '+esc(p.injuries)+'</div>':'')+'</div>'
}
// Keep the selected story anchored by log ID when new narration arrives.
const scenes=()=>g.log.filter(r=>r.kind==='story')
const playback153=()=>'<button type="button" data-pause153 hidden>Pause</button><button type="button" data-stop153 hidden>Stop</button><small data-voice-state role="status" hidden></small>'
function storySettings(){
 if(!g.taste)return
 const threads=g.casebook.quests.filter(q=>q.status==='lead'||q.status==='active')
 const t=g.taste,edit=t.editable&&!state.busy&&!g.paths?.active
 const themes={people:'Dialogue & relationships',clues:'Mysteries & clues',danger:'Tactical action',places:'Exploration',resource:'Survival & crafting',wit:'Dry humor',rest:'Quiet moments',threads:'Returning storylines'}
 const stamp={tableId:g.table.id,roundId:g.turn.id}
 const row=([k,label])=>{
  const n=t.counts[k]
  const learned=t.learn&&n?'<small>'+n+' of '+t.total+' moves'+(n>=2&&!t.levels[k]?' · favored':'')+'</small>':''
  return '<label><span>'+label+learned+'</span><select name="'+k+'">'+
   [[0,'Auto'],[1,'More'],[-1,'Less']].map(([v,text])=>'<option value="'+v+'" '+((t.levels[k]||0)===v?'selected':'')+'>'+text+'</option>').join('')+'</select></label>'
 }
 modal('Story preferences','<div class="taste154"><b>'+esc(playerName(state,state.who))+' · '+esc(g.table.name)+'</b>'+
  '<p>Guide the local GM and sort your suggested moves. Both players have a say. Opposite requests balance out. The dice and story facts stay the same.</p>'+
  (!edit?'<p>Finish this turn, reunite and close trades to edit.</p>':'')+
  '<fieldset '+(!edit?'disabled':'')+'><label class="remember154"><input type="checkbox" name="learn" '+(t.learn?'checked':'')+'>Learn from my moves</label>'+
  '<p>Auto favors a theme after two matches in your last ten completed moves. Learning stores theme tags, public quest IDs and log numbers. Turning learning off clears that history when you save.</p>'+
  (threads.length?'<label class="follow154">Story to revisit<select name="thread"><option value="">Auto'+(t.learned?' · '+esc(t.learned):'')+'</option>'+
   threads.map(q=>'<option value="'+esc(q.id)+'" '+(t.thread===q.id?'selected':'')+'>'+esc(q.name)+'</option>').join('')+'</select></label>':'')+
  Object.entries(themes).map(row).join('')+
  '<details><summary>How it works</summary><p>Word matching can miss context. More and Less override learning. The GM gets group themes and public story titles without player names or counts. Repeating a quest title twice can favor it. This leaves the party objective alone. These settings belong to your seat in this campaign. Last Light has a fixed story.</p>'+
  '<button type="button" id="clear154">Clear my preferences & history</button></details></fieldset></div>',edit?'Save':'',
  d=>guarded('taste154',{...stamp,learn:d.learn==='on',thread:d.thread||'',levels:Object.fromEntries(Object.keys(themes).map(k=>[k,Number(d[k])]))}))
 $('clear154').onclick=async()=>{
  if(!sending&&await guarded('taste154',{...stamp,clear:true}))$('dialog').close()
 }
}
function readScene(item=scenes().at(-1)){
 if(!item)return
 const controls=btn('scenePrev','‹ Older')+'<span id="scenePosition"></span>'+btn('sceneNext','Newer ›')
 modal('Scene reader','<div id="sceneNav">'+controls+'</div><div class="speak153">'+btn('sceneSpeak','Listen')+btn('preferences154','Story preferences')+playback153()+'</div><article id="sceneText" data-entry="'+Number(item.id)+'"></article>',null,null,btn('sceneLog','In log')+'<button type="button" data-cmd="storyArc">My story</button>')
 syncScene();audio.refreshStatus()
}
function syncScene(){
 const text=$('sceneText')
 if(!text||!$('dialog').open)return
 const rows=scenes(),i=rows.findIndex(row=>row.id===Number(text.dataset.entry))
 const prev=$('sceneNav').firstElementChild,next=$('sceneNav').lastElementChild
 prev.disabled=i<=0
 next.disabled=!rows.length||i===rows.length-1
 next.textContent=i<0?'Latest':i===rows.length-2?'Latest ›':'Newer ›'
 $('scenePosition').textContent=i<0?'Expired':(i+1)+' / '+rows.length
 $('bottom').querySelector('[data-do=sceneLog]').disabled=i<0
 $('body').querySelector('[data-do=sceneSpeak]').disabled=i<0
 const content=rows[i]?.text??'This scene is no longer in the session log.'
 if(text.textContent!==content)text.textContent=content
}
function stepScene(delta){
 audio.stopPanel("scene")
 const rows=scenes(),i=rows.findIndex(row=>row.id===Number($('sceneText').dataset.entry))
 const item=i<0?rows.at(-1):rows[i+delta]
 if(!item)return
 $('sceneText').dataset.entry=item.id
 syncScene()
 $('body').scrollTop=0
}
function showEntry(){
 const id=Number($('sceneText').dataset.entry)
 $('dialog').close()
 showParty(false)
 reader.scene(id)
}
const paths=pathConsole({current:()=>({g,state}),modal,esc,send,toast})
function guidedSkills(move,lead){
 if(!move.skill)return 'No roll · both agree'
 const ally=ids.find(k=>k!==lead)
 const target=(k,a,s)=>s+' '+testTarget(g.players[k],a,s)+' or less'
 return target(lead,move.attr,move.skill)+' · D'+move.diff+' + '+target(ally,move.helpAttr,move.help)
}
function guidedButtons(){
 const solo=g.choices.map((label,i)=>btn('choice'+i,esc(label)+icon('next'))).join('')
 if(!g.guideTeam||state.ready||state.busy)return solo
 const {moves,offer}=g.guideTeam
 if(!offer)return solo+btn('teamGuide','Plan together'+icon('next'),'assistLink')
 const m=moves.find(x=>x.label===offer.choice),mine=state.who===offer.from
 const caption=mine?'Your plan':playerName(state,offer.from)+' suggests'
 return '<section class="testCall guided143"><strong>'+esc(caption)+' · '+esc(m.label)+'</strong><span>'+esc(m.risk)+'</span>'+
  '<small>'+esc(guidedSkills(m,offer.from))+'</small>'+
  (m.skill?'<span>'+esc((mine?'Partner move':'Your move')+' · '+m.task)+'</span>':'')+
  '<div class="pair143">'+(mine?'':btn('agreeGuide',m.skill?'Accept &amp; assist':'Agree','primary'))+
  btn('dismissGuide',mine?'Withdraw plan':'Decline','flat')+'</div></section>'
}
function guidedPlan(){
 if(!g.guideTeam||g.guideTeam.offer||state.ready||state.busy)return
 const name=playerName(state,ids.find(s=>s!==state.who))
 const moves=g.guideTeam.moves.map((m,i)=>btn('offerGuide'+i,
   '<span><b>'+esc(m.label)+'</b><small>'+esc(m.risk)+'</small>'+
   (m.skill?'<small>'+esc(name+' · '+m.task)+'</small>':'')+'<small>'+esc(guidedSkills(m,state.who))+'</small></span>'+icon('next'),'pick135')).join('')
 modal('Plan together','<div class="profile135 beta140"><p>You lead. '+esc(name)+' can accept or decline. For a skill test, your partner’s die counts if you score at least once.</p>'+moves+'</div>',null,null)
}
function render(update){
 paths.draw()
 refreshPlaytest()
 if($('dialog').open)refreshDesk(g,state)
 if($('gmReport')&&$('dialog').open){
  const panel=$('gmReport'),html=reportHTML(g,state,esc)
  if(panel.lastHTML!==html){
   const expanded=$('gmInputs')?.open
   panel.innerHTML=panel.lastHTML=html
   if(expanded&&$('gmInputs'))$('gmInputs').open=true
  }
 }
 const {who,ready,present,busy}=state,q=g.pending,e=g.enemy
 $('connect').innerHTML='<span class="dot '+(ready?'on':'')+'"></span>'+(ready?'Qwen online':g.mode==='guide'?'Guided':'Qwen offline')
 $('connect').title=ready?'Connected to your local game master':'Guided play works without AI. Open local AI settings for more options.'
 $('invite').hidden=$('reset').hidden=!admin()
 $('forget').hidden=admin()
 const account=player(state,who)
 document.body.dataset.reading=account.font||'normal'
 document.body.dataset.motion=account.motion||'normal'
 $('seat').hidden=false
 $('seat').textContent=admin()?(state.room?.id?state.room.title:'Tables'):badge(state,who)
 $('seat').title=(state.room?.title||'Home')+' · '+account.name+' · Table & players'
 if(admin()){
  const count=state.access?.requests.length||0
  $('phoneLabel').textContent=count?'Phones · '+count:'Phones'
  if(showPhones){showPhones=false;if(state.access)phonePanel()}
  if($('phoneCards')){if(state.access)phoneStatus();else $('dialog').close()}
 }
 const me=g.players[who]
 $('health').textContent=me.hp+'/'+vitals(me).maxHP+' HP'
 $('mine').classList.toggle('needsCare',!!g.conditions[who].length)
 $('mine').title=g.conditions[who].join(' · ')||'View character'
 $('myName').textContent='Sheet'
 const x=g.exposure,band=$('stormBand'),rad=$('radCount')
 rad.hidden=!x
 rad.textContent=(me.rads||0)+' RAD'
 rad.classList.toggle('hot',!!me.rads)
 const busAlert=g.bus?.vote&&!g.bus.lock
 const alert=busAlert?(g.bus.vote.by===state.who?'Last Bus Out · Waiting for your partner':'Last Bus Out · Review '+g.bus.vote.by+'’s proposal'):g.kit?.alert
 band.hidden=!(x?.storm||x?.rads||x?.change||alert)
 if(!band.hidden){
  band.classList.toggle('hot',!!(x.risk||x.change||x.rads))
  const lines=[x.storm?'Rad storm · '+x.status:'',x.change||(x.rads?'Max HP −'+(x.full-x.max)+' · '+x.rads+' RAD':'')].filter(Boolean)
  if(alert)lines.push(alert)
  band.dataset.do=busAlert?'openBus130':x.storm||x.rads||x.change?'exposure':'kit120'
  band.textContent=lines.join('\n')
  band.title='Radiation and survival'
 }
 battle.refresh(update)
 if($('dialog').open&&$('shotSummary')&&(modalRev!==state.rev||modalBoot!==state.boot)){
  $('err').textContent='The table changed. Reopen Combat to review the current targets.'
  const submit=$('bottom').querySelector('.primary')
  if(submit)submit.disabled=true
 }
 $('apCount').textContent=g.ap+'/'+g.apCap+' AP'
 if(update){
  syncScene()
  $('campaignTitle').textContent=g.table.name
  document.querySelector('.hero .eyebrow').textContent=g.adventure?'COMMONWEALTH  /  ACT '+g.adventure.act:'RELAY NINE  /  107.9 FM'
  $('subtitle').textContent=g.adventure?.goal||'A wasteland adventure for two'
  const qfocus=g.casebook.quests.find(q=>q.id===g.casebook.tracked)
  const pinBus=!qfocus&&g.bus?.started&&!g.bus.ending
  $('pinnedQuest').dataset.do=pinBus?'openBus130':'pinnedQuest'
  $('pinnedQuest').hidden=!qfocus&&!pinBus
  $('pinnedQuest').textContent=qfocus?'★ '+qfocus.name+(qfocus.left!=null?(qfocus.left<=0?' · overdue':' · '+qfocus.left+'h'):''):''
  if(pinBus)$('pinnedQuest').textContent='★ '+g.bus.chapter
  $('campaignTitle').hidden=!!qfocus||!!pinBus
  const tutorial=g.adventure?.lesson
  if(tutorial){
   const pin=$('pinnedQuest')
   pin.dataset.do='lesson131';pin.hidden=false;$('campaignTitle').hidden=true
   pin.textContent=g.adventure.done?'✓ Graduation recap':tutorial.proposer?'Review '+tutorial.proposer+'’s request':'Lesson '+g.adventure.chapter+' / '+g.adventure.count+(tutorial.recent?.length&&!g.pending&&!g.enemy?' · Roll recap':'')+'  ›'
  }
  if(!lastPhase||state.boot!==lastPoolBoot||g.table.id!==lastPoolTable){poolEditor(false);lastPoolBoot=state.boot;lastPoolTable=g.table.id}
  control.refresh(g)
  device.refresh();audio.update(g)
  if(!$('tv').hidden)$('tvContent').innerHTML=television(g,esc)
 }
 $('count').textContent=Object.values(present).filter(Boolean).length+' at table'
 const roster=Object.entries(g.players).map(([id,p])=>g.paths?.active&&id!==who?'<small>'+esc(id)+' · last seen before split</small>':rosterRow(id,p)).join('')
 if(roster!==$('players').lastRoster){$('players').innerHTML=roster;$('players').lastRoster=roster}
 const timing=$('gmTiming'),live=state.diagnostics?.active||(g.paths?.active&&Number.isInteger(state.pathSeconds)?{stage:'Private narration',seconds:state.pathSeconds}:null)
 timing.hidden=!(busy&&live)
 if(!timing.hidden){
  timing.firstElementChild.textContent=live.stage+(live.attempt>1?' · retry':'')
  timing.lastElementChild.textContent=live.seconds+'s'+(live.typical?' · '+(live.remaining?'~'+live.remaining+'s left':'over estimate'):' elapsed')
  timing.title='This step only. Based on the last completed turn when available.'
 }
 const phase=[ready,busy,state.lastError,state.stage,!!live,disconnected,state.present.Seat1,state.present.Seat2].join('|')
 if(!update&&phase===lastPhase)return
 lastPhase=phase
 drawPools()
 const near=follow
 const newOffer=g.guideTeam?.offer&&!state.ready&&!$('actions').querySelector('.guided143')
 const showOffer=newOffer&&(near||$('actions').getBoundingClientRect().top<logView.getBoundingClientRect().bottom)
 const first=!$('entries').childElementCount
 reader.update(g,follow,g.log.map(entry).join(''))
 audio.draw(g)
 input.sync(g,state)
 $('actions').classList.toggle('options',!!g.choices.length)
 $('actions').innerHTML=e?'<div class="order"><strong>'+(e.index===-1&&e.opener?'Opening turn':'Round '+e.round)+' · '+e.turn+' to act</strong><br>'+battle.compact()+'<br>Initiative · '+e.order.map(v=>Number.isInteger(v)?esc(foes(e)[v].name):v).join(' › ')+'</div>'+(admin()||e.turn===who?btn('pass','Pass turn'):''):q?'<section class="testCall"><strong>'+esc(q.who)+' · '+esc(q.attr)+' + '+esc(q.skill)+' · D'+q.diff+'</strong><span>'+esc(q.stakes||'Roll to resolve the action.')+'</span><small>Target '+testTarget(g.players[q.who],q.attr,q.skill)+' · '+(q.who===who?'Your roll':('Waiting for '+esc(q.who)))+'</small>'+(q.assist?'<span class="supportLine">'+esc(q.assist.who)+' assisting · '+esc(q.assist.skill)+' · 1d20</span>':'')+'</section>':guidedButtons()
 if(!q&&!e&&!ready&&g.mode==='guide'&&g.world.place!=='relay')$('actions').innerHTML='<span class="info">Explore from Map. Return to Relay Nine to resume Dead Air.</span>'
 turns()
 if(q&&!busy)$('actions').insertAdjacentHTML('beforeend',btn('whyTest','Why this roll?','talkLink'))
 if(!g.paths?.active&&(e||q||g.turn.retry||g.turn.submitted.length&&!ready)&&admin()&&!busy)$('actions').innerHTML+=btn('cancel','End','flat')
 if(g.turn.retry&&!busy)$('actions').insertAdjacentHTML('afterbegin','<span class="gold">Turn saved. No need to repeat your action.</span>')
 if(g.turn.retry)$('actions').insertAdjacentHTML('beforeend','<button type="button" data-cmd="gmReport">GM status</button>')
 if(g.audit?.proposal)$('actions').insertAdjacentHTML('beforeend','<button class="sessionStrip" data-cmd="auditOpen" data-key="'+Number(g.audit.proposal.entry)+'">Review pending correction ›</button>')
 const waiting=g.residents?.find(x=>x.invitation?.who===state.who)
 if(waiting&&!busy&&!e&&!q&&!g.turn.retry&&!g.turn.submitted.length&&!Object.keys(g.offers).length)$('actions').insertAdjacentHTML('beforeend','<button type="button" class="sessionStrip" data-cmd="folkView" data-key="'+esc(waiting.id)+'">'+esc(waiting.name)+' wants a word ›</button>')
 $('actions').insertAdjacentHTML('beforeend',sessionStrip(g,state))
 if(!logView.clientHeight){missed=true;return}
 if(showOffer)latest()
 else if(first&&g.log.length===1){logView.scrollTop=0;follow=true}
 else if(near){
 latest()
 const last=$('entries').lastElementChild
 if(!g.guideTeam?.offer&&last?.classList.contains('storyText')&&last.getBoundingClientRect().top<logView.getBoundingClientRect().top-20){
 logView.scrollTop+=last.getBoundingClientRect().top-logView.getBoundingClientRect().top
 }
 }
}
function modal(title,html,label,fn,more=''){
 audio.stopPanel()
 const dialog=$('dialog')
 const nested=dialog.open&&($('battlePanel')||dialog.dataset.back==='combat')
 const fromCombat=(nested||html.includes('id="shotSummary"'))&&!html.includes('id="battlePanel"')&&!html.includes('data-do="battle"')
 dialog.dataset.back=fromCombat?'combat':''
 $('body').oninput=null
 handler=fn;modalRev=state.rev;modalBoot=state.boot
 $('title').textContent=title;$('body').innerHTML=html;$('err').textContent=''
 $('body').querySelectorAll('input[type=number]').forEach(el=>el.inputMode='numeric')
 $('bottom').innerHTML=(fromCombat?btn('battle','‹ Combat','backCombat'):'')+more+(label?'<button class="primary">'+esc(label)+'</button>':btn('x','Done'))
 if(!dialog.open)dialog.showModal()
 else dialog.querySelector('[data-do=x]').focus({preventScroll:true})
 $('body').scrollTop=0
}
$('modal').onsubmit=async ev=>{
 ev.preventDefault()
 if(!handler||sending)return
 const data=Object.fromEntries(new FormData(ev.target))
 $('err').textContent='';if(ev.submitter)ev.submitter.disabled=true
 try{if(await handler(data))$('dialog').close()}catch(e){problem(e.message)}
 finally{if(ev.submitter)ev.submitter.disabled=false}
}
function guarded(type,data){if(modalRev!==state.rev||modalBoot!==state.boot){problem('The table changed. Reopen this panel and review the latest values.');return false}return send(type,data)}
function character(id){
 const p=g.players[id],mine=state.who===id
 const tabs=['Vitals','Gear','Skills'].map((t,i)=>'<button type="button" aria-pressed="'+(i===0)+'" data-do="tab-'+i+'">'+t+'</button>').join('')
 const vitalsFields='<div class="pair902">'+field('name','Character name',p.name)+select('gender','Gender',genders,p.gender||'Unspecified')+'</div>'+'<h3>S.P.E.C.I.A.L.</h3><div class="grid special">'+state.stats.map(k=>field(k,k,p[k],'number',15,1)).join('')+'</div><div class="grid">'+field('level','Level',p.level,'number',99,1)+field('hp','HP',p.hp,'number',250)+field('dr','Armor DR',p.dr,'number',50)+'</div><details class="more902"><summary>How HP and armor work</summary>Max HP includes Endurance, Luck, level, perks and radiation. Armor DR here adds physical protection to all locations.</details><label>Injuries<input name="injuries" maxlength="200" value="'+esc(p.injuries)+'"></label>'
 const gear=(p.managed?'<small>Change equipped weapons and damage in Items. Locked fields follow your loadout.</small>':'')+field('weapon','Equipped weapon',p.weapon)+'<div class="grid">'+field('damage','Damage dice',p.damage,'number',20,1)+field('ammo','Ammo',p.ammo,'number')+'</div><label>Inventory & notes<textarea name="gear" required maxlength="1600" rows="4">'+esc(p.gear)+'</textarea></label>'
 const ranks='<div class="rank small">Skill<span>Rank</span><span>Tag</span></div>'+Object.keys(state.skills).map(k=>'<div class="rank">'+k+'<input aria-label="'+k+'" type="number" required min="0" max="6" name="r'+k+'" value="'+p.ranks[k]+'"><label><input type="checkbox" aria-label="Tag '+k+'" name="t'+k+'" '+(p.tags.includes(k)?'checked':'')+'></label></div>').join('')
 const panels=[vitalsFields,gear,ranks].map((fields,i)=>'<fieldset data-section="'+i+'" '+(i?'hidden ':'')+(mine?'':'disabled')+'>'+fields+'</fieldset>').join('')
 modal(id+(mine?' · Edit sheet':' · View only'),'<nav id="sheetTabs" aria-label="Sheet sections">'+tabs+'</nav>'+panels,mine?'Save sheet':'',d=>{
 const player={gender:d.gender,ranks:{},tags:[]}
 for(const k of ['name','injuries','weapon','gear'])player[k]=d[k]
 for(const k of [...state.stats,'level','dr','hp','damage','ammo'])player[k]=Number(d[k])
 for(const k of Object.keys(state.skills)){player.ranks[k]=Number(d['r'+k]);if(d['t'+k])player.tags.push(k)}
 if(player.hp>vitals({...p,...player}).maxHP){sheetTab(0);throw Error('Lower HP to the new maximum or below.')}
 if(modalBoot===state.boot&&JSON.stringify(p)===JSON.stringify(g.players[id]))modalRev=state.rev
 return guarded('edit',{player})
 })
 if(p.managed)for(const k of ['weapon','damage',...(attackProfile(p).melee||attackProfile(p).thrown?['ammo']:[])])$('modal').elements[k].readOnly=true
 if(p.origin!=='Custom')$('modal').elements.level.readOnly=true
}
function sheetTab(index){
 document.querySelectorAll('#sheetTabs button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)))
 document.querySelectorAll('fieldset[data-section]').forEach((el,i)=>el.hidden=i!==index)
 $('body').scrollTop=0
}
$('modal').addEventListener('invalid',ev=>{
 const panel=ev.target.closest('fieldset[data-section]')
 if(panel&&ev.target===$('modal').querySelector('input:invalid,textarea:invalid'))sheetTab(+panel.dataset.section)
},true)
function showPack(op){
 modal('Your pack','<p class="gold">'+esc(packSummary(g.players[state.who],op))+'</p><p>No roll, AP or time spent. You can still choose an action this round.</p>')
}
function askGM(){
 if(!canPlan()||state.busy)return toast('Finish the current roll or turn first.')
 const contacts=(g.residents||g.casebook.contacts).filter(n=>!n.dead)
 const modes=[['scene','Look around'],['rules','Rules question'],...(contacts.length?[['npc','Talk to someone']]:[]),...(g.field.info?[['info','Obtain information · 1 AP']]:[])]
 const hints={scene:'Ask about something visible or audible. Hidden details may need a test.',rules:'Ask why a test was called, or quote a suggested action. Dustwave explains its rulings. Qwen handles other book questions.',npc:'Speak to a known contact. Qwen checks whether they are within reach. Use a normal action for bargains or persuasion.',info:'Ask one question about the last test. A useful answer may be incomplete. One shared AP is spent on a valid reply.'}
 const rows=g.log.filter(r=>r.conversation).slice(-4).map(r=>'<p><b>'+esc(r.who)+'</b> '+esc(r.text)+'</p>').join('')
 modal('Ask the GM','<div class="talkHistory">'+rows+'</div>'+select('channel','Conversation',modes.map(x=>x[1]))+'<div id="contactPick">'+select('contact','Contact',contacts.map(n=>n.name))+'</div><p id="talkHint"></p><label>Your words<textarea rows="3" required maxlength="420" name="message" placeholder="What can I see from the doorway?"></textarea></label><small>Shared with both players. No round or in-game time passes.</small>','Send question',async d=>{
  const mode=modes[f.channel.selectedIndex][0],npc=contacts[f.contact.selectedIndex]?.id
  if(!d.message.trim())return false
  if(modalBoot!==state.boot||turn!==g.turn.id)throw Error('The scene changed. Reopen Ask the GM.')
  const submit=$('bottom').querySelector('.primary')
  submit.textContent='Waiting for Qwen…'
  const ok=await send('aside',{mode,npc,message:d.message.trim()})
  if(!ok){submit.textContent='Send question';return false}
  latest();return true
 })
 const f=$('modal').elements,turn=g.turn.id
 const refresh=()=>{
  const mode=modes[f.channel.selectedIndex][0]
  $('contactPick').hidden=mode!=='npc'
  $('talkHint').textContent=hints[mode]+(mode==='info'?' '+g.ap+' AP available.':'')
  f.message.placeholder=mode==='npc'?'What happened here?':mode==='rules'?'How do complications work?':mode==='info'?'What did my test tell me?':'What can I see from the doorway?'
  const submit=$('bottom').querySelector('.primary')
  submit.disabled=mode==='info'&&g.ap<1
  submit.textContent=mode==='info'?'Spend 1 AP and ask':mode==='npc'?'Speak':'Send question'
 }
 f.channel.onchange=refresh;refresh()
}
function chooseCost(){
 const q=g.pending
 if(!q?.offer||state.who!==q.who)return
 modal('Success at a cost',coachHTML(g,esc)+'<p>Your '+esc(q.skill)+' test failed. You can keep that result or succeed with this complication.</p><div class="priceCard">'+esc(q.offer)+'</div><p>The GM also gains 1 AP. The dice stand either way. Earlier complications still apply.</p>','Take the cost',()=>guarded('resolveCost',{accept:true}),btn('keepFailure','Keep failure'))
}
function roll(focus){
 if(g.pending?.offer)return chooseCost()
 if(g.enemy){const p=g.players[state.who];if(!attackProfile(p).melee&&!p.ammo)return battle.open()}
 const q=g.pending,e=g.enemy,p=g.players[state.who],s=q?.skill||'Survival',w=attackProfile(p)
 const targets=e?foes(e).map((t,i)=>({t,i})).filter(({t})=>t.hp&&(!w.melee||shotDistance(e.field.positions[state.who],t)===0)):[]
 const fast=p.traits.includes('Fast Shot'),repeatCost=fast&&!w.melee?1:2
 if(e&&e.field.positions[state.who].screened)return modal('No line of sight','<p>Change position before attacking.</p>'+btn('battle','Combat'))
 if(e&&w.melee&&!targets.length)return modal('Out of reach','<p>Move closer or switch to a ranged weapon.</p>'+btn('battle','Combat'))
 const minor=e?(e.field.positions[state.who].minors??Number(!!e.field.positions[state.who].minor)):0
 const previewBox='<div class="rollEstimate"><strong id="rollHeadline"></strong><div id="preview"></div></div>'
 const luck=p.luck?'<details class="more902 luckOptions"><summary>Luck options <small id="luckSummary">'+p.luck+' left</small></summary>'+
  '<label><input name="lucky" type="checkbox"> Use Luck instead of the attribute</label>'+
  '<label><input name="fortune" type="checkbox"> Reroll a missed d20 · 1 Luck if used</label>'+
  (e?'<label><input name="damageLuck" type="checkbox"> Reroll up to 3 blank damage dice · 1 Luck if used</label>':'')+'</details>':''
 const attack=e?'<div class="weaponLine"><b>'+esc(p.weapon)+'</b><span>'+esc(ammoLabel(p))+'</span></div>'+
  select('foe','Target',targets.map(({t,i})=>(i+1)+'. '+t.name+' · '+t.hp+' HP'))+
  previewBox+'<div id="shotSummary"></div>'+
  '<div class="pair902">'+select('called','Hit location',['Random',...locations],e.called?.[state.who]||'Random')+
  select('extra','Dice pool',poolCosts(p,w.skill).map((n,i)=>(2+i)+'d20 · '+(n?n+' AP':'Free')))+'</div>'+
  '<details class="more902 diagram902"><summary>Target diagram <small>Called shot +1*</small></summary>'+figure()+'<small>* A perk can remove the difficulty increase.</small></details>'+
  (w.rate&&p.ammo>1?'<div class="burst902">'+field('burst','Extra rounds',0,'number',Math.min(p.ammo-1,w.rate))+'<small>+1 damage die each<br>Max '+Math.min(p.ammo-1,w.rate)+'</small></div>':'')+
  (w.melee&&p.radPoints?field('channel','Rad Sponge · 2 CD per point on hit (max '+p.radPoints+')',0,'number',p.radPoints):'')+
  (!fast&&!e.second&&minor<2&&(!minor||g.ap)?'<label><input name="aim" type="checkbox"> Aim '+(minor?'· 1 AP ':'')+'· reroll '+(1+(w.aim||0))+' misses</label>':'')+
  (!e.second&&g.ap>=repeatCost?'<label><input name="repeat" type="checkbox"> Another attack · '+repeatCost+' AP, +1 difficulty</label>':''):''
 const test=e?'':(q?'<strong>'+esc(q.attr)+' + '+esc(q.skill)+' · Difficulty '+q.diff+'</strong>'+(q.source?'<small>'+esc(q.source)+'</small>':'')+(q.stakes?'<p>'+esc(q.stakes)+'</p>':'')+(q.modifier?'<p class="supportLine">'+esc(q.modifier)+'</p>':'')+(q.cost?'<small>Failure may allow a complication and +1 GM AP in exchange for success.</small>':''):
  select('skill','Skill',Object.keys(state.skills),s)+'<div class="pair902">'+select('attr','Attribute',state.stats,state.skills[s])+field('diff','Difficulty',1,'number',5)+'</div>')+
  previewBox+'<div id="odds"></div>'
 const options=luck+(g.conditions[state.who].length?'<small>'+esc(g.conditions[state.who].join(' · '))+'</small>':'')+
  '<label id="debt902"><input name="borrow" type="checkbox"> Give the GM any AP we lack</label><small id="ap902"></small>'
 modal(e?'Attack':'Skill test',(!e&&q?coachHTML(g,esc):'')+attack+test+options,e?'Roll attack':'Roll dice',d=>guarded('roll',{solution:q&&$('body').dataset.solution?JSON.parse($('body').dataset.solution):undefined,allowCost:true,skill:d.skill,attr:d.attr,diff:+d.diff,target:targets[f.foe?.selectedIndex]?.i,called:d.called==='Random'?'':d.called,burst:+d.burst||0,channel:+d.channel||0,lucky:!!d.lucky,reroll:!!d.fortune,damageLuck:!!d.damageLuck,aim:!!d.aim,repeat:!!d.repeat,extra:e?f.extra.selectedIndex:+f.extra.value,borrow:!!d.borrow}))
 const f=$('modal').elements
 if(e&&Number.isInteger(focus))f.foe.selectedIndex=Math.max(0,targets.findIndex(x=>x.i===focus))
 delete $('body').dataset.solution
 if(q)practice($('body'),q.skill,g.turn.id)
 function preview(){
 const k=e?w.skill:q?.skill||f.skill.value,a=f.lucky?.checked?'L':e?w.attr:q?.attr||f.attr.value
 let base=0,penalty=0,dice=w.damage
 if(e){
  const pos=e.field.positions[state.who],target=targets[f.foe.selectedIndex].t,range=shotDistance(pos,target)
  base=shotBase(g,p,w,target,pos,stormAim(g,range))+Number(!!e.second)
  penalty=locationCost(p,w,f.called.value)
  const spec={...w},extra=firingMods(p,spec,target,pos)
  dice=spec.damage
  $('shotSummary').textContent=[['Close','Medium','Long','Extreme'][range]+' range',pos.cover&&!w.melee?'Complication risks cover':'',pos.suppressed?'Suppression +1':'',pos.hidden?'Concealed −1':'',e.field.dark?'Dark area':'',...extra].filter(Boolean).join(' · ')
  updateFigure($('body'),f,p,a,k,base,penalty)
 }
 $('preview').textContent=a+' + '+k+' · Target '+testTarget(p,a,k)+' · Critical ≤ '+(p.tags.includes(k)?Math.max(1,p.ranks[k]):1)+' · Difficulty '+(e?base+penalty:q?.diff??f.diff.value)
 if(!e){
  const aid=q?.assist,helper=aid&&g.players[aid.who],costs=poolCosts(p,k)
  const odds=chances(p,a,k,q?.diff??+f.diff.value,helper,aid)
  const el=$('odds')
  if(el.dataset.pool!==costs.join()){el.dataset.pool=costs.join();el.replaceChildren()}
  if(!el.childElementCount)el.innerHTML=(aid?'<div class="supportLine">'+esc(aid.who)+' adds 1d20 · '+esc(aid.skill)+' · Target '+testTarget(helper,aid.attr,aid.skill)+'</div>':'')+'<div class="oddsTitle">Chance of success'+(aid?' with assistance':'')+'</div><div class="pools">'+costs.map((cost,i)=>'<label><input type="radio" name="extra" value="'+i+'" '+(!i?'checked':'')+'><span>'+(i+2)+'d20</span><strong></strong><small>'+(cost?cost+' AP':'Free')+'</small></label>').join('')+'</div><div class="poolCost"></div>'
  el.querySelectorAll('strong').forEach((span,i)=>span.textContent=percent(odds[i]))
  const cost=costs[+f.extra.value],debt=cost-g.ap
  el.querySelector('.poolCost').textContent=debt>0?'Needs '+debt+' GM AP. Check the box below to borrow.':(g.ap-cost)+' party AP left before the roll.'
 }

 const usedLuck=[f.lucky,f.fortune,f.damageLuck].filter(x=>x?.checked).length
 if($('luckSummary'))$('luckSummary').textContent=usedLuck?usedLuck+' selected · '+p.luck+' left':p.luck+' left'
 const cost=poolCosts(p,k)[e?f.extra.selectedIndex:+f.extra.value]
 const extras=(f.aim?.checked&&minor?1:0)+(f.repeat?.checked?repeatCost:0)
 const missing=Math.max(0,cost+extras-g.ap)
 if(e){
  const conflict=extras>g.ap
  $('bottom').querySelector('.primary').disabled=conflict||modalRev!==state.rev||modalBoot!==state.boot
  $('ap902').classList.toggle('gold',conflict)
 }
 $('debt902').hidden=!missing||extras>g.ap
 if($('debt902').hidden)f.borrow.checked=false
 $('ap902').textContent=extras>g.ap?'Aim and a second attack need more party AP. Uncheck one to continue.':e?'Party '+g.ap+' AP · Selected '+(cost+extras)+' AP'+(missing?' · Short '+missing+' AP':''):'Surplus successes refill party AP up to '+g.apCap+'.'
 $('rollHeadline').textContent=e?$('calledOdds').textContent+' before rerolls':''
 if(e&&w.melee)$('preview').textContent+=' · '+dice+' damage dice'
 if(e&&!w.melee){const shots=1+Number(f.burst?.value||0);$('preview').textContent+=' · Spend '+shots+' → '+(p.ammo-shots)+' left · '+(dice+shots-1)+' damage dice'}
 }
 if(!q&&!e)f.skill.onchange=()=>{f.attr.value=state.skills[f.skill.value];preview()}
 $('body').oninput=preview;preview()
}
function showPlaytest(){
 const current=g.adventure?.id||'dead-air'
 const options=[{id:'all',title:'All campaigns'},...state.scenarios].map(s=>
  '<option value="'+esc(s.id)+'" '+(s.id===current?'selected':'')+'>'+esc(s.title)+'</option>').join('')
 modal('Two-player playtest','<div id="play133"><p>Fresh characters play on disposable tables. Your saved turn stays put. Live play stops the test.</p>'+
  '<div id="pairs140">'+btn('pairs140','Check four player setups','primary')+'<small>Both leads · name changes, paired rolls, private clues and supplies. No model calls.</small></div><div class="picks133"><label>Campaign<select id="scope133">'+options+'</select></label>'+
  '<label>First player<select id="lead133">'+ids.map(k=>'<option value="'+k+'">'+esc(playerName(state,k))+'</option>').join('')+'</select></label></div>'+
  '<div class="choices133">'+btn('rules133','Run rules only')+btn('qwen133','Run with Qwen','primary')+'</div>'+
  '<p id="time133"></p><div id="progress133" role="status"></div><div id="results133"></div></div>')
 $('scope133').onchange=refreshPlaytest
 refreshPlaytest()
}
function refreshPlaytest(){
 if(!$('play133')||!$('dialog').open||!admin())return
 const p=state.playtest,running=p?.status==='running',panel=$('results133')
 // A run can start in another host tab or on the command line. Restore
 // its settings once and leave the host's next selection intact on polls.
 if(p&&panel.dataset.run!==p.id){
  panel.dataset.run=p.id
  $('scope133').value=p.scope
  $('lead133').value=p.lead
 }
 const all=$('scope133').value==='all'
 const button=k=>$('play133').querySelector('[data-do="'+k+'"]')
 $('time133').textContent=running?'You can close this panel and come back.':
  'Rules only checks both leads in seconds. '+(state.ready?
    'Qwen adds up to '+(all?3*state.scenarios.length:3)+' turns. Allow several minutes per campaign.':'Connect Qwen to add narrated turns.')
 for(const b of [$('scope133'),$('lead133'),button('pairs140'),button('rules133'),button('qwen133')])b.disabled=running||state.busy
 if(!state.ready)button('qwen133').disabled=true
 if(!p)return
 const status=$('progress133'),stamp=JSON.stringify(p)
 if(panel.previous===stamp)return
 panel.previous=stamp
 const open=new Map([...panel.querySelectorAll('details')].map(el=>[el.dataset.id,el.open]))
 const tag={pass:'Pass',review:'Review',fail:'Failed'}
 const label=running?'Running':p.status==='stopped'?'Stopped':p.failed?'Failed':p.review?'Review':'Passed'
 const time=new Date(p.started).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
 status.innerHTML='<div class="run133"><b>'+label+' · '+(p.mode==='pairs'?'Player setups':p.mode==='qwen'?'Qwen':'Rules only')+' · '+esc(time)+'</b><span>'+p.done+' / '+p.total+'</span></div>'+
  '<progress value="'+p.done+'" max="'+p.total+'"></progress>'+
  '<div>'+esc(p.current)+'</div>'+(running?btn('stop133','Stop playtest'):'')
 panel.innerHTML='<p>'+p.passed+' passed · '+p.review+' to review · '+p.failed+' failed</p>'+
  p.runs.map(r=>{
   const bad=r.checks.some(x=>x.state!=='pass')
   return '<details data-id="'+esc(r.id)+'" '+((open.get(r.id)??bad)?'open':'')+'><summary>'+esc(r.title)+' · '+
    (r.checks.some(x=>x.state==='fail')?'Failed':bad?'Review':r.checks.length+' checks')+'</summary>'+
    (p.mode==='qwen'?'<p>'+r.turns+' narrated turns · '+r.calls+' calls · '+esc(playerName(state,p.lead))+' first<br>Private clues · '+ids.map((k,i)=>esc(playerName(state,k))+' '+r.clues[i]).join(' · ')+'</p>':'')+
    r.checks.map(row=>'<div class="result133 '+row.state+'"><b>'+tag[row.state]+'</b><span>'+esc(cast.translate(row.label))+row.notes.map(n=>'<small>'+esc(cast.translate(n))+'</small>').join('')+'</span></div>').join('')+'</details>'
  }).join('')+'<p>Review means a possible issue. Story wording can vary. Only this host sees the latest report until restart.</p>'
}
function connection(){
 if(!admin())return modal('Qwen',state.ready?'<p>Pick a suggestion or type an action and tap Ready. Qwen acts when both players are ready. Chat posts a public message.</p>':'<p>The host can connect Qwen from the host panel. In the meantime, use the guided choices.</p>')
 modal('Qwen game master',btn('play133','Two-player playtest','open133')+(state.ready?'<p>Connected to '+esc(state.model)+'</p>':'')+host.modelFields(state),'Test & connect',async d=>{const ok=await send('connect',d);if(ok)toast('Qwen responded. Send your actions, then ask Qwen.');return ok},state.ready||state.remembered?btn('disconnect','Disconnect'):'')
}
// A read receipt stays on this device, scoped to one campaign and seat.
// Only a random receipt is stored. Older saves have no receipt until a new note arrives.
const seenClues=new Map()
const clueKey=()=>g?.table?.id&&state.who?'dustwave.journal.'+g.table.id+'.'+state.who:''
let lastJournal
function showClueBadge(){
 const key=clueKey(),id=g?.turn?.latestClue
 if(!key)return
 let read=seenClues.get(key)
 try{read??=localStorage.getItem(key)}catch{}
 const fresh=!!id&&read!==id
 document.body.toggleAttribute('data-new-clue',fresh)
 const label=fresh?'Journal · New private clue':'Journal'
 $('journal').setAttribute('aria-label',label)
 $('journal').title=fresh?'New clue · Journal → Private':g.turn.noteCount+' private entries'
 $('journalTabs')?.querySelector('[data-do="read-Private"]')?.setAttribute('aria-label',fresh?'Private · New clue':'Private')
 if(fresh&&lastJournal?.key===key&&lastJournal.id!==id&&!document.hidden)toast('New clue · Journal → Private')
 lastJournal={key,id}
}
function markClueRead(key,id){
 if(!id||key!==clueKey()||id!==g?.turn?.latestClue)return
 seenClues.set(key,id)
 try{localStorage.setItem(key,id)}catch{}
 showClueBadge()
}
window.addEventListener('storage',event=>{
 if(g&&event.key===clueKey()){
  seenClues.delete(event.key)
  showClueBadge()
 }
})
let journalRequest=0
function openJournal(section='Recap'){
 const tabs=['Recap','World','Private','Rules']
 const nav=tabs.map(t=>'<button type="button" data-do="read-'+t+'" aria-pressed="'+(t===section)+'">'+t+'</button>').join('')
 modal('Field journal','<nav id="journalTabs" aria-label="Journal sections">'+nav+'</nav><div id="lookup" class="row"><input type="search" id="query" maxlength="120" aria-label="Search journal or rules" enterkeyhint="search" autocomplete="off"><button type="button" data-do="lookup">Search</button></div><div id="records" aria-live="polite"></div>','')
 $('records').queries={}
 showClueBadge()
 $('query').onkeydown=ev=>{if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();readJournal()}}
 $('query').oninput=ev=>{if(!ev.target.value)readJournal()}
 readJournal(section)
}
function journalRow(item,rules,personal){
 const title=rules?refLabel(item):item.id?'Log '+item.id+' · '+esc(item.who):'Round '+item.round+(item.name?' · '+esc(item.type)+' · '+esc(item.name):'')
 const body='<p>'+esc(item.text)+'</p>'+(item.refs?.length?'<small>'+item.refs.map(refLabel).join(' · ')+'</small>':'')
 if(personal)return '<div class="record"><b>'+title+'</b>'+body+'<div class="speak153">'+btn('sayClue','Read clue aloud')+'</div></div>'
 if(item.text.length<=270)return '<div class="record"><b>'+title+'</b>'+body+'</div>'
 return '<details class="record longRecord"><summary>'+title+'<span>'+esc(item.text.slice(0,115))+'…</span></summary>'+body+'</details>'
}
function moreNotes(el){
 const items=el.entries.splice(0,6)
 el.querySelector('[data-do=moreNotes]')?.remove()
 el.insertAdjacentHTML('beforeend',items.map(item=>journalRow(item,el.dataset.section==='Rules',el.dataset.section==='Private')).join('')+(el.entries.length?btn('moreNotes','Show '+Math.min(6,el.entries.length)+' more · '+el.entries.length+' left'):''))
}
async function readJournal(section){
 audio.stopPanel('clue')
 const el=$('records'),input=$('query'),id=++journalRequest,key=clueKey(),session=accessId
 if(!el||!input)return
 if(section){
  if(el.dataset.section)el.queries[el.dataset.section]=input.value
  el.dataset.section=section;input.value=el.queries[section]||''
  for(const button of $('journalTabs').children)button.setAttribute('aria-pressed',String(button.textContent===section))
 }
 section=el.dataset.section
 const rules=section==='Rules',query=input.value.trim()
 input.placeholder=({Rules:'Search rulebooks',Recap:'Search past rounds',World:'Search world notes',Private:'Search your clues'})[section]
 if(query)input.blur()
 $('body').scrollTop=0
 el.entries=[]
 if(rules&&!query){
  el.innerHTML=g.library.pages?'<div class="journalLead"><b>Search the rulebooks</b><p>Look up a skill, item, perk or rule. Try “first aid” or “10mm pistol”.</p></div><details class="fileFold"><summary>'+g.library.pages+' indexed pages · '+g.library.books.length+' books</summary>'+g.library.books.map(name=>'<p>'+esc(name)+'</p>').join('')+'</details>':'<p>Add a player rulebook in Host tools → Library.</p>'
  return
 }
 el.textContent='Looking up…'
 const active=()=>id===journalRequest&&session===accessId&&key===clueKey()&&el===$('records')&&$('dialog').open
 try{
  const r=await tableFetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:rules?'research':'journal',viewAs:state.who,query})})
  if(!r.ok)throw Error('Unable to load this section. Check the connection.')
  const data=await r.json()
  if(!active())return
  const rows=rules?data.results:section==='Recap'?[...data.history,...data.archive]:section==='Private'?data.private:data.facts
  const intro=section==='Recap'&&data.recap&&!query?'<div class="journalLead"><b>Story so far</b><p>'+esc(data.recap)+'</p></div>':section==='Private'?'<div class="privateNote">Private clues · '+esc(state.who)+' only. Use headphones if anyone is nearby.</div><div class="speak153">'+playback153()+'</div>':''
  const label=query?'Matches':section==='Recap'?'Recent rounds':section==='World'?'World notes':'Clues'
  const empty=query?'No matches. Try a shorter search.':section==='Private'?'No private clues yet.':'Qwen will add entries as you play.'
  el.innerHTML=intro+'<div class="journalCount"><b>'+label+' · '+rows.length+'</b>'+(query?btn('clearNotes','Clear search'):'')+'</div>'+(!rows.length?'<p>'+empty+'</p>':'')
  const latest=section==='Private'&&!query?rows[0]?.clueId:null
  el.entries=rows
  moreNotes(el)
  if(latest&&!document.hidden)markClueRead(key,latest)
 }catch(error){if(active())el.textContent=error.message}
}
function phoneStatus(){
 const {requests,devices}=state.access
 const rows=requests.map(p=>'<section class="pairRow"><div><small>'+esc(playerName(state,p.seat))+' requests access</small><strong>'+esc(p.label)+'</strong></div>'+btn('approve-'+p.id,'Approve '+esc(playerName(state,p.seat)),'primary')+btn('deny-'+p.id,'Decline')+'</section>').join('')
 const cards=['Seat1','Seat2'].map(seat=>{
  const approvals=devices.filter(d=>d.seat===seat)
  return '<section class="phoneCard"><h3>'+esc('P'+(ids.indexOf(seat)+1)+' · '+playerName(state,seat))+'</h3><span id="status-'+seat+'">'+(state.phoneOnline[seat]?'Connected':approvals.length?'Offline':'No devices yet')+'</span>'+approvals.map(d=>'<div class="paired"><span><i class="dot '+(d.online?'on':'')+'"></i>'+esc(d.label)+'</span>'+btn('revoke-'+d.id,'Remove')+'</div>').join('')+'</section>'
 }).join('')
 if($('requests').lastHTML!==rows){$('requests').innerHTML=rows;$('requests').lastHTML=rows}
 if($('phoneCards').lastHTML!==cards){$('phoneCards').innerHTML=cards;$('phoneCards').lastHTML=cards}
}
function phonePanel(){
 modal('Phone access','<p data-literal>'+esc(state.room.title)+' · '+esc(state.room.profiles.map((p,i)=>(i+1)+' · '+p.name).join(' / '))+'</p><p>Invite Player 2 on your network. A new link replaces the previous one. It works once for 15 minutes.</p>'+btn('guestLink','Create Player 2 link','primary')+'<div id="guestInvite" hidden><div class="row"><input id="guestAddress" aria-label="Player 2 invitation" readonly>'+btn('copyGuest','Copy link')+'</div></div><p>Or open the table address on either phone and choose a player.</p>'+(state.remote?'<p>Private HTTPS · '+esc(state.remote)+'</p>':'')+'<div class="row"><input id="phoneAddress" aria-label="Table address" readonly value="'+esc(state.access.address||state.remote)+'">'+btn('copyAddress','Copy')+'</div><p>Approve only the matching device name on each phone. It will reconnect automatically after a restart.</p><div id="requests"></div><div id="phoneCards"></div><p class="info">Remove a device to sign it out. Stop sharing signs out phones on every table.</p>','',null,btn('stopSharing','Stop sharing'))
 phoneStatus()
}
// A queued close event can run after the next sheet has already opened.
$('dialog').onclose=()=>{
 if($('dialog').open)return
 audio.stopPanel()
 $('body').oninput=null;$('body').replaceChildren();handler=null
}
document.addEventListener('click',async ev=>{
 const action=ev.target.closest('[data-do]')?.dataset.do
 if(!action)return
 if(action==='x')return $('dialog').close()
 if(action==='paths'||action.startsWith('path-'))return paths.handle(action,ev.target.closest('[data-do]').dataset.pathKey)
 if(action==='previewAction')return previewAction()
 if(action==='editPreview'){$('dialog').close();$('message').focus();return}
 if(action==='latest')return latest()
 if(action==='rejoin'){input.store();location.reload();return}
 if(action==='scene'&&g)return readScene()
 if(action==='scenePrev'||action==='sceneNext')return stepScene(action==='scenePrev'?-1:1)
 if(action==='sceneLog')return showEntry()
 if(action==='preferences154')return storySettings()
 if(action==='sceneSpeak'&&$('sceneText'))return audio.speak($('sceneText').textContent,false,'','Scene','scene')
 if(action==='sayClue'&&$('records')?.dataset.section==='Private'){
  const line=ev.target.closest('.record')?.querySelector('p')?.textContent
  if(line)audio.speak(line,false,'','Your clue','clue')
  return
 }
 if(action==='editPools')return poolEditor($('poolChanges').hidden)
 if(action==='openBus130'&&g?.bus)return device.bus()
 if(action==='lesson131'&&g)return openLesson()
 if(action==='lessonVote131'||action==='lessonSkip131')return lessonVote(action==='lessonSkip131')
 if(action==='bus130'&&g?.bus)return dispatchButton({g,state,modal,guarded,esc,toast,audio,input,device,previewAction,canPlan,current:()=>g},ev.target.closest('[data-do]'))
 if(action==='pinnedQuest')return device.quests()
 if(!g)return
 if(/^(focusFire|pinFire|talkDown)-/.test(action)&&(modalRev!==state.rev||modalBoot!==state.boot))return problem('The table changed. Reopen Combat to review the current targets.')
 if(battle.handle(action))return
 if(action==='whyTest'&&g.pending)return modal('Why this roll?','<p class="gold">'+esc(g.pending.source||'Earlier ruling')+'</p><p>'+esc(explainRoll(g.pending).split(' · ').slice(g.pending.source?.split(' · ').length||1).join(' · '))+'</p><small>Free explanation · No AP or time spent.</small>')
 if(action==='suggest')return suggestions()
 if(action==='talkGM')return g.paths?.active?paths.handle('path-ask'):askGM()
 if(action==='keepFailure'&&g.pending?.offer){if(await guarded('resolveCost',{accept:false}))$('dialog').close();return}
 if(action==='journal'||action==='rules')return openJournal(action==='rules'?'Rules':'Recap')
 if(action.startsWith('read-'))return readJournal(action.slice(5))
 if(action==='lookup')return readJournal()
 if(action==='clearNotes'){$('query').value='';return readJournal()}
 if(action==='moreNotes')return moreNotes($('records'))
 if(action.startsWith('idea')){
  const idea=ideaList[Number(action.slice(4))]||''
  if(!idea||!canPlan()||state.busy||g.turn.mine||modalBoot!==state.boot||(modalRev!==state.rev&&!(g.adventure?.lesson&&sameLesson()))||g.turn.options[Number(action.slice(4))]!==idea)return problem('The table changed. Reopen Ideas to see your current choices.')
  const op=packIntent(idea)
  if(op?.kind==='lookup')return showPack(op)
  if(g.adventure?.lesson){
   if(input.kind!=='action')return problem('Return to action mode first.')
   return compose(idea,()=>{$('dialog').close();device.close()})
  }
  if($('message').value.trim()&&$('message').value!==idea){
   const round=g.turn.id
   return modal('Replace your draft?','<p>'+esc(idea)+'</p>','Use suggestion',()=>{if(g.turn.id!==round||input.kind!=='action')return false;input.write(idea);return true})
  }
  input.write(idea);$('dialog').close()
  return
 }
 if(action==='refund'&&admin()&&g.table.refund){
  const {event,items,who}=g.table.refund,tableId=g.table.id
  return modal('Return items to '+who+'?',items.map(x=>'<p>'+x.qty+' × '+esc(x.id)+'</p>').join('')+'<p>Use this only for an incorrect deduction. It restores these items and records a correction. Story, health and other effects stay as played.</p>','Confirm return',()=>guarded('refund',{event,tableId}))
 }
 if(action==='teamList'||/^teamPick\d+$/.test(action)){
  if(!canPlan()||g.paths?.active||state.busy||g.turn.mine||modalRev!==state.rev||modalBoot!==state.boot)return problem('The turn changed. Reopen Assist.')
  const k=state.who==='Seat1'?'Seat2':'Seat1'
  const moves=[
   ['Cover','PER + Survival · no shots','I cover '+k+' while they work.','Hack a terminal, pick a lock or repair something.'],
   ['Distraction','CHA + Speech','I distract the guard for '+k+'.','Sneak past the guard.'],
   ['Boost','STR + Athletics','I give '+k+' a boost over the wall.','Climb the wall.'],
   ['Shared ambush','AGI + Sneak · both hide on success','I help '+k+' set up an ambush.','Set up an ambush.'],
   ['Show of force','STR + Athletics','I help '+k+' intimidate the guard.','Intimidate the guard.'],
   ['Negotiate','CHA + Speech','I help '+k+' negotiate.','Negotiate a better price.'],
   ['Hold the wiring','INT + Repair','I hold the wiring steady for '+k+'.','Hack a terminal.'],
   ['Read schematics','INT + Science','I read the schematics for '+k+'.','Repair the radio.'],
   ['Follow on success','Wait for their result · roll separately','If '+k+' succeeds, I sneak past the guard.','Distract the guard.']
  ]
  if(action==='teamList')return modal('Team moves','<div class="gmPane teamMoves"><p>Pick a draft. '+k+' submits a matching lead action. Meet in the same room first.</p>'+moves.map(([label,skill,text,lead],i)=>btn('teamPick'+i,'<b>'+esc(label)+'</b><small>'+esc(skill)+'</small><span>'+esc(text)+'</span><small>'+esc(k+' · '+lead)+'</small>','teamCard')).join('')+'</div>',null,null,btn('assist','‹ Assist'))
  const pick=moves[Number(action.slice(8))]
  if(!pick)return
  const put=()=>{input.write(cast.translate(pick[2]));$('dialog').close();return previewAction()}
  if($('message').value.trim()&&$('message').value.trim()!==pick[2])return modal('Replace your draft?','<p>'+esc(pick[2])+'</p>','Preview move',()=>{
   if(!canPlan()||state.busy||g.turn.mine||modalRev!==state.rev||modalBoot!==state.boot)throw Error('The turn changed. Reopen Assist.')
   put();return false
  })
  return put()
 }
 if((action==='assist'||action==='lessonAssist')&&canPlan()&&!g.turn.mine&&!state.busy){
  const partner=state.who==='Seat1'?'Seat2':'Seat1',roundId=g.turn.id
  const guided=action==='lessonAssist',team=g.turn.lesson?.team
  if(guided&&(team?.helper!==state.who||team.lead!==partner||!sameLesson()))return problem('The turn changed. Reopen Lesson.')
  const draft=$('message').value.trim()
  const prompt=guided?'<p class="gold">'+esc(partner+' leads · '+g.turn.options[team.index])+'</p><p>Agree on the plan before you submit.'+(draft?' Sending this Assist replaces your current draft.':'')+'</p>':btn('teamList','Team moves  ›','teamLaunch')
  const skills=['Match their test',...Object.keys(state.skills)]
  modal('Assist '+partner,prompt+'<p>Use your action to help. If '+partner+' makes a skill test, your free d20 rolls alongside theirs. Your successes count if they score at least one. Complications always count.</p><label>How do you help?<textarea name="how" required rows="2" maxlength="300" placeholder="I hold the light steady over the wires.">'+esc(guided?team.how:draft.slice(0,300))+'</textarea></label>'+select('support','Your skill',skills)+'<div id="supportHint" class="supportLine"></div><p>Routine actions and attacks get no extra die.</p>','Ready to assist',async d=>{
   if(!d.how.trim())throw Error('Describe how you help.')
   if(g.turn.id!==roundId||modalBoot!==state.boot||!canPlan()||g.turn.mine||state.busy||guided&&!sameLesson())throw Error('This round has changed. Reopen Assist.')
   const ok=await send('ready',{roundId,text:d.how.trim(),assist:d.support===skills[0]?'match':d.support})
   if(ok){input.clear('action',draft);if(guided)device.close()}
   return ok
  })
  const f=$('modal').elements
  const hint=()=>{const k=f.support.value,a=state.skills[k];$('supportHint').textContent=a?a+' + '+k+' · Target '+testTarget(g.players[state.who],a,k):'Use their skill and attribute with your own scores.'}
  f.support.onchange=hint;hint()
  return
 }
 if(action==='solo')return modal('Resolve with one player?','<p>The missing player will pass this round. Qwen will resolve the submitted action now.</p>','Resolve turn',()=>guarded('solo',{}))
 if(action==='manual'){
  showParty(false)
  return modal('Ask Qwen now?','<p>Respond to the shared log without waiting for two actions. Unsent text will stay in your draft.</p>','Ask now',()=>guarded('gm',{}))
 }
 if(action==='forget')return modal('Sign out of this device?','<p>This browser will need approval again. Your character and campaign stay saved.</p>','Sign out',signOut)
 if(action==='stop120')return audio.silence()
 if(action==='listen120'){
  const c=g.sessions.find(x=>x.number===Number(ev.target.closest('[data-do]').dataset.session))
  if(c?.bulletin)audio.speak(c.bulletin,true,'Dustwave','Session '+c.number)
  return
 }
 if(g.kit&&['kit120','camp120','case120','send120'].includes(action)){
  const api={g,who:state.who,section:action,modal,guarded,esc}
  if(action!=='send120')return openKit(api)
  if(modalRev!==state.rev||modalBoot!==state.boot)return problem('The table changed. Reopen the field kit.')
  return confirmKit(api,ev.target.closest('[data-do]').dataset)
 }
 if(action==='exposure'&&g.exposure){
  const x=g.exposure
  return modal('Radiation & survival','<p><b>'+g.players[state.who].hp+'/'+x.max+' HP · '+x.rads+' RAD</b></p>'+
   '<p>Base limit '+x.full+' HP. Each RAD lowers your maximum by 1 HP.</p>'+
   (g.kit?btn('kit120','Forecast, supplies & camp'):'')+
   (x.change?'<p>'+esc(x.change)+'</p>':'')+
   (x.storm?'<p><b>Rad storm · '+esc(x.status)+'</b></p><p>Without protection, the storm adds 1 RAD each hour outdoors. Travelling leaves shelter. Local sources can still irradiate you inside.</p>':'')+
   '<p>Torso RAD resistance · '+x.dr+'</p>'+x.advice.map(a=>'<p>'+esc(a)+'</p>').join(''))
 }
 if(action==='mine')return character(state.who)
 if(action.startsWith('tab-'))return sheetTab(Number(action.slice(4)))
 if(action==='party')return showParty(!document.body.classList.contains('inParty'))
 if(action==='play133'&&admin()){
  if(await send('playtest',{op:'status'})&&$('dialog').open&&$('body').contains(ev.target))showPlaytest()
  return
 }
 if(admin()&&$('play133')&&['rules133','qwen133','pairs140','stop133'].includes(action)){
  if(action==='stop133')return send('playtest',{op:'stop',id:state.playtest?.id})
  return send('playtest',{op:'start',mode:action==='pairs140'?'pairs':action==='qwen133'?'qwen':'rules',scope:$('scope133').value,lead:$('lead133').value})
 }
 if(action==='connect')connection()
 if(action==='invite'&&admin()&&!state.phoneOption)return beta.phones()
 if(action==='invite'&&(state.access||await send('invite')))return phonePanel()
 if(action==='guestLink'){
  const field=$('guestAddress')
  try{
   ev.target.disabled=true
   const {link}=await phoneCall('playerInvite')
   if(!field.isConnected)return
   field.value=link
   $('guestInvite').hidden=false
   ev.target.textContent='Replace Player 2 link'
   field.select()
  }catch(e){problem(e.message)}
  finally{ev.target.disabled=false}
  return
 }
 if(action==='copyAddress'||action==='copyGuest'){
  const field=$(action==='copyGuest'?'guestAddress':'phoneAddress')
  try{await navigator.clipboard.writeText(field.value);ev.target.textContent='Copied';setTimeout(()=>ev.target.textContent=action==='copyGuest'?'Copy link':'Copy',1600)}
  catch{field.select();problem('Press Ctrl+C to copy the selected address.')}
 }
 if(action==='stopSharing')return modal('Stop sharing?','<p>All approved phones on every table will be signed out. They will need fresh approval to rejoin.</p>','Sign out all phones',()=>send('close'))
 if(/^(approve|deny|revoke)-/.test(action)){
  const [type,id]=action.split('-')
  const apply=async()=>{
   const result=await phoneCall(type,{id})
   state.access=result.access
   if($('phoneCards'))phoneStatus()
   return true
  }
  if(type==='revoke'){
   const d=state.access.devices.find(r=>r.id===id)
   if(d)return modal('Remove '+d.label+'?', '<p>Only this '+esc(d.seat)+' device will be signed out.</p>','Remove device',apply)
  }else try{await apply()}catch(e){problem(e.message)}
  return
 }
 if(['close','disconnect'].includes(action)&&await send(action))$('dialog').close()
 if(action.startsWith('sheet-'))character(action.slice(6))
 if(action==='teamGuide')return guidedPlan()
 if(/^offerGuide\d+$/.test(action)){
  const choice=g.guideTeam?.moves[Number(action.slice(10))]?.label
  if(!choice||modalRev!==state.rev||modalBoot!==state.boot)return problem('The scene changed. Close this menu and review the new plan.')
  if(await send('pairGuide',{op:'propose',choice,roundId:g.turn.id}))$('dialog').close()
  return
 }
 if(action==='agreeGuide'||action==='dismissGuide'){
  const offer=g.guideTeam?.offer
  if(offer)await send('pairGuide',{op:action==='agreeGuide'?'agree':'dismiss',id:offer.id,roundId:g.turn.id})
  return
 }
 if(action.startsWith('choice'))await send('choose',{choice:g.choices[+action.slice(6)]})
 if(/^(ap|gm)[+-]$/.test(action))await send('pool',{pool:action.slice(0,2),delta:action.endsWith('+')?1:-1})
 if(action==='roll')roll()
 if(action==='pass')await send('pass')
 if(action==='withdraw'&&canPlan()&&g.turn.mine&&!state.busy){
  const roundId=g.turn.id,plan=g.turn.mine
  return modal('Withdraw action?','<p class="planQuote">'+esc(plan)+'</p><p>Your text will return to your private draft. '+(/^Assist (?:Seat1|Seat2) · /.test(plan)?'Choose Assist again to reselect your skill.':'Tap Ready to resubmit.')+'</p>','Withdraw action',async()=>{
   if(!canPlan()||g.turn.id!==roundId||plan!==g.turn.mine||state.busy)throw Error('The turn changed. Review the table first.')
   const ok=await guarded('unready',{roundId})
   if(ok&&g&&input.kind==='action'&&!$('message').value)input.write(plan.replace(/^Assist (?:Seat1|Seat2) · /,''))
   return ok
  },btn('x','Keep ready'))
 }
 if(action==='gm'){
 if(!state.ready)return connection()
 if(g.turn.retry)return send('retry')
 if(g.turn.mine||state.busy||!canPlan())return
 const roundId=g.turn.id
 const text=$('message').value.trim()
 if(!text&&g.paths?.active)return toast('Describe your private action first.')
 if(!text)return modal('Pass this round?','<p>You can wait and let your partner act, or go back to type your own action.</p>','Pass and ready',()=>guarded('ready',{roundId,text:'Pass this turn.'}))
 const op=packIntent(text)
 if(op?.kind==='lookup'){input.clear('action',text);return showPack(op)}
 // Show the same private server forecast when a multi-step pack action
 // goes straight to Ready. Final confirmation is tied to the exact draft.
 if(!g.paths?.active&&(/\b(?:Seat2|Seat1|my partner)\b/i.test(text)||text.toLowerCase().includes(g.players[ids.find(k=>k!==state.who)].name.toLowerCase()))&&/\b(?:if|when|once|help|back|boost|cover|distract|distraction|ambush|wiring|schematics|hardware|watch|intimidate|negotiat\w*)\b/i.test(text))return previewAction()
 if(!g.paths?.active&&/\b(?:give|hand|pass|toss|drink|sip|eat|consume|equip|draw|switch to|reload|load|use|inject|apply|administer)\b/i.test(text)&&/(?:[,;]|\b(?:and|then|after that)\b|[.!]\s+)/i.test(text))return previewAction()
 if(await send('ready',{roundId,text})){
  input.clear('action',text)
  if(op?.kind==='drink'){latest();toast('Drank 1 purified water. Choose your next action.')}
 }
 }
 if(action==='reset')modal('Start over?','<p>The current campaign will be backed up locally. Both players will start Dead Air again with fresh sheets.</p>','New game',()=>guarded('reset',{}))
 if(action==='cancel')modal('End the current action?','<p>This clears the active check or opponent for both players.</p>','End action',()=>guarded('cancel',{}))
 if(action==='help')modal('How to play','<p><b>Guided play</b> · Pick a story option. The player who chooses it makes the check. Typed messages are shared table talk until you ask Qwen.</p><p><b>Qwen</b> · Seat1 connects from the top bar. Choose a suggestion or type an action and tap Ready. Both actions are revealed together. Tap Ready with an empty box to pass. Chat is public. Qwen narrates after the last required roll. Find private clues, the campaign recap and local books in Journal.</p><p><b>Team moves</b> · Tap Assist → Team moves. Pick a support draft or wait on your partner’s success. Only the lead rolls on assisted tests. Follow-ups roll separately when needed.</p><p><b>Plan steps</b> · Put pack actions first and one scene action last. Try “Give Seat2 two purified waters, reload my pistol and check the terminal.” Preview shows the order and any expected roll. Earlier steps still count if that roll fails. Reload checks the ammo pool. Firing spends rounds.</p><p><b>Ask GM</b> · Ask about the scene, look up rules or talk to someone without advancing the round. After a test you may spend 1 AP for information. All answers are shared.</p><p><b>Rolls</b> · Some suggestions show a likely test and your chance on two dice. The actual test can change when both plans are in. Choose Assist to help your partner with one free die. Risky actions can prompt a roll automatically. Check the stakes and tap Roll on your turn. You can also choose Skill test for an unprompted roll. The table counts successes and extra AP. A 20 creates a complication for the GM to interpret.</p><p><b>Combat</b> · Tap Combat for party HP, ammo, aid and weapons. Start a fight there if Qwen only described it. Qwen tracks resolved shots, damage, aid and loot automatically. Check the Auto-tracked entry before entering any correction. Choose your target and range. Use Items to switch weapons or take aid. Initiative includes opponents and resolves their attacks automatically. The host can pass for an absent player.</p><p><b>Wrist terminal</b> · Stats holds creation, advancement and conditions. Items handles equipment, crafting, trades and shared loot. Open Data for radio, sound and records. Map moves both players in Dead Air. In a book adventure it shows the current objective and your trail. Describe travel in Game.</p><p><b>Reference</b> · Your quickstart covers tests and combat on pages 10–26. Saves are automatic.</p>')
})
async function say(){
 if(input.kind==='action'){
  modal('Party chat','<p>Your action stays private. This message goes straight to the table.</p><label>Message<textarea name="chat" rows="3" placeholder="Talk to your partner…" maxlength="2000" required>'+esc(input.chat)+'</textarea></label>','Send chat',async d=>{
   const text=d.chat.trim()
   if(!text)return false
   const ok=await send('say',{text})
   if(ok)input.clear('chat',text)
   return ok
  })
  const chat=$('body').querySelector('[name=chat]')
  chat.oninput=()=>{input.chat=chat.value}
  chat.focus()
  return false
 }
 const text=$('message').value.trim()
 if(!text)return false
 const ok=await send('say',{text})
 if(ok)input.clear('chat',text)
 return ok
}
$('composer').onsubmit=ev=>{ev.preventDefault();say()}
$('message').onkeydown=ev=>{if(ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing&&g&&!canPlan()){ev.preventDefault();say()}}
function exitTV(){
 $('tv').hidden=true;$('tvContent').replaceChildren()
 document.body.classList.remove('casting')
}
const audio=audioPanel({current:()=>({g,state,canSpeak:!!(g&&input.kind==='action'&&canPlan()&&!state.busy&&!g.turn.mine&&!sending&&!disconnected),accessId:[accessId,g?.table.id,state.who,g?.turn.id,input.kind].join('/')}),esc,toast,modal,resizeMessage:()=>{input.store();resizeMessage()}})
$('tvExit').onclick=exitTV
$('tvSound').onclick=audio.settings
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open)exitTV()})
const beta=friends({audio,state:()=>state,modal,esc,problem,phoneCall})
const host=hostTools({current:()=>state,esc,modal,toast,problem,send,request,connection,park:()=>input.store()})
const profiles=profilePanel({current:()=>({g,state}),modal,guarded,esc,toast,phoneCall,park:()=>input.store()})
const control=controls({current:()=>({g,state}),modal,guarded,esc,toast,phoneCall})
if(window.isSecureContext&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>toast('Phone alerts unavailable.'))
function media(cmd){
 if(cmd==='profiles')return profiles()
 if(cmd==='audio')return audio.settings()
 if(cmd!=='tv')return control.show(cmd)
 if(!admin())return
 $('tvContent').innerHTML=television(g,esc);$('tv').hidden=false
 document.body.classList.add('casting')
}
function compose(value,go){
 const id=g.turn.id
 const apply=()=>{
  if(!canPlan()||g.turn.id!==id||g.turn.mine||state.busy){problem('The turn changed. Review it first.');return false}
  go();input.write(value);latest();toast('Draft ready to review.');return true
 }
 if($('message').value.trim())return modal('Replace your draft?','<p>'+esc(value)+'</p>','Use draft',apply)
 apply()
}
const device=terminal({audio,treat:()=>battle.handle('battleTreat'),compose,media,current:()=>({g,state}),send,guarded,modal,toast,esc,character,openJournal,showParty,latest})
poll()
