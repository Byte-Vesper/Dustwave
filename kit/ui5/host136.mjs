import {tableFetch} from './table-options.mjs'
const $=id=>document.getElementById(id)
const example={title:'The last shift',description:'A relay operator needs a replacement before dark.',opening:'The tower light blinks twice. A tired voice asks who can climb.',scenes:[
 {title:'The gate',goal:'Find a way into the relay yard.',notes:'The guard is afraid the crew will leave him behind. The drainage ditch also leads inside.',exit:'The pair make it past the perimeter.'},
 {title:'The relay',goal:'Get the beacon working.',notes:'A spare fuse is taped under the operator’s stool. A hand crank will do in a pinch.'}
]}
function download(name,value){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}))
 link.download=name;link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
export function hostTools({current,esc,modal,toast,problem,send,request,connection,park}){
 let shown=false
 const hint=s=>'<p class="hint">'+esc(s)+'</p>'
 const pick=(key,label,note='',id='')=>'<button class="pick135" type="button" data-host="'+key+'" data-id="'+esc(id)+'"><span><b>'+esc(label)+'</b>'+(note?'<small>'+esc(note)+'</small>':'')+'</span><i aria-hidden="true">›</i></button>'
 const field=(name,title,max,val='')=>'<label>'+esc(title)+'<input required name="'+name+'" maxlength="'+max+'" autocomplete="off" value="'+esc(val)+'"></label>'
 const choose=types=>'<label>Choose file<input type="file" name="source" required accept="'+types+'"></label>'
 const group=(name,text)=>'<section class="tableName135"><small>'+esc(name)+'</small><b>'+esc(text)+'</b></section>'
 const back='<button type="button" data-host="tools">‹ Host tools</button>'
 function panel(title,body,button,fn,footer=back){
  modal(title,'<div class="profile135 host136" data-literal>'+body+'</div>',button,fn,footer)
 }
 async function call(op,body={},stamp=current()){
  const r=await tableFetch('/host-data',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'host136',op,boot:stamp.boot,rev:stamp.rev,...body})})
  if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Reconnect from the host address.')
  const data=await r.json()
  if(!r.ok)throw Error(data.error)
  return data
 }
 async function load(file,max){
  if(!file?.size||file.size>max)throw Error('Choose a nonempty file under '+Math.ceil(max/1000000)+' MB.')
  const text=(await file.text()).replace(/^\uFEFF/,'')
  if(!/\.json$/i.test(file.name))return text
  try{return JSON.parse(text)}catch{throw Error('Check the JSON format and try again.')}
 }
 const modelFields=s=>'<label>Local API address<input type="url" name="endpoint" required value="'+esc(s.endpoint)+'" autocomplete="off"></label>'+
  hint('Use an OpenAI-compatible /v1 address. In Docker, host.docker.internal reaches your computer. A different address requires its own key.')+
  '<label>Model ID · optional<input name="model" value="'+esc(s.model)+'" placeholder="Detect from /models"></label><label>API key · optional<input type="password" name="key" autocomplete="off" placeholder="Use saved key for this address"></label><label class="remember136"><input type="checkbox" name="remember" '+(s.remembered||s.setup?'checked':'')+'> Reconnect on startup</label>'+hint('Saved separately from table backups. Disconnect clears the saved connection. '+(s.authError||''))
 async function open(key='tools',id=''){
  const s=current()
  if(!s.admin)return
  if(key==='model')return connection()
  if(key==='example')return download('example-adventure.json',example)
  if(key==='setup'){
   if(!s.setup)return
   const {adventures}=await call('list')
   const choices=adventures.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.title)+'</option>').join('')
   panel('Welcome to Dustwave',group('1 of 2 · Dustwave 15.2','Who’s playing?')+field('title','Table name',40,'Home table')+
    '<div class="fields135">'+field('p1','Player 1 · Host',24)+field('p2','Player 2',24)+'</div>'+
    '<label>Starting campaign<select name="adventure"><option value="dead-air">Dead Air · guided start</option>'+choices+'</select></label>'+
    hint('These names also appear on your starting sheets. Edit them later in Table & players. Phone access starts off.'),
    'Continue',d=>open('setupModel',d),'')
   if(id&&typeof id==='object'){
    const fields=$('modal').elements
    for(const field of ['p1','p2','title','adventure'])if(typeof id[field]==='string')fields.namedItem(field).value=id[field]
   }
   return
  }
  if(key==='setupModel'){
   const save=async(d,connect)=>{
    const b={title:id.title,profiles:[{name:id.p1,avatar:'star'},{name:id.p2,avatar:'bolt'}],adventure:id.adventure}
    await call('validate',b,s)
    if(connect&&!await send('connect',d))return
    await call('setup',b,s)
    await request('state')
    panel('Table ready',group(id.title,id.p1+' + '+id.p2)+hint('Open your table name for player settings and host tools. Use Phones to approve a device when sharing is configured.')+
     '<button type="button" class="pick135" data-beta="welcome"><span><b>First session</b><small>Connect, practice and play together</small></span><i aria-hidden="true">›</i></button>'+pick('tools','Host tools','Add a rulebook, import an adventure or restore a backup')+(!connect?hint('Use Guided in the header to connect a local model later.'):''),
     'Open table',()=>true,'')
   }
   const editNames='<button type="button" id="names141">‹ Edit names</button>'
   const edit=()=>$('names141').onclick=()=>open('setup',id).catch(e=>problem(e.message))
   panel('Local game master',group('2 of 2 · Choose how to play',id.p1+' + '+id.p2)+
    '<h3>Start with the guided adventure</h3>'+hint('Meet your crew and learn combat in Last Light, then play a saved campaign in Dead Air. Both work without a model. You can connect one later.')+
    '<button type="button" id="ai141" class="pick135"><span><b>Connect local AI now</b><small>Optional · for freeform play</small></span><i aria-hidden="true">›</i></button>',
    'Set up AI later',()=>save(null,false),editNames)
   $('bottom').querySelector('.primary').id='later136'
   edit()
   $('ai141').onclick=()=>{
    panel('Connect local AI',group('Optional · Local game master',id.p1+' + '+id.p2)+modelFields(s),
     'Test & finish',d=>save(d,true),'<button type="button" id="back141">‹ Play options</button>')
    $('back141').onclick=()=>open('setupModel',id).catch(e=>problem(e.message))
   }
   return
  }
  if(s.setup)return open('setup')
  if(key==='tools'){
   panel('Host tools',group('This table',s.room.title)+
    pick('library','Library','Searchable rulebooks and private adventures')+
    pick('backup','Back up table','Both players, every campaign and restore point')+
    pick('restore','Restore a copy','Review a backup and create a separate table')+
    '<button type="button" class="pick135" data-beta="tests"><span><b>Automated playtester</b><small>Check four sample pairs</small></span><i aria-hidden="true">›</i></button><h3>All tables</h3>'+pick('model','Local AI',s.ready?s.model:'Connect a model'),null,null,'<button type="button" data-pair="home">‹ Table</button>')
   return
  }
  if(key==='backup'){
   panel('Back up table',group(s.room.title,'All campaigns')+hint('Includes both players’ private notes, pending turns, saved GM progress, restore points and this pair’s imports. Keep this file private. It is compressed and checksummed, without encryption.')+
    hint('Keys, phone approvals and books installed on the server stay on this host.'),
    'Download backup',async()=>{
     const {archive}=await call('export',{},s)
     download('Dustwave-'+new Date().toISOString().slice(0,10)+'-'+archive.sha256.slice(0,8)+'.json',archive)
     toast('Backup prepared. Keep it private.')
     return true
    })
   return
  }
  if(key==='restore'){
   panel('Restore a copy',choose('.json')+hint('Only open backups you trust. A checksum checks for damaged data. The original table stays open.'),
    'Review backup',async d=>{
     const archive=await load(d.source,31000000)
     const {preview:p}=await call('preview',{archive},s)
     panel('Review backup',group(p.title,p.name+' · Round '+p.round)+
      hint(new Date(p.created).toLocaleString()+' · '+p.campaigns+' campaigns · '+p.points+' restore points · '+p.imports+' imports')+
      (p.retry?hint('Includes a pending GM retry. It stays paused.'):'')+
      field('title','Name for the restored table',40,p.title.slice(0,33)+' copy')+
      hint('Both phones will need separate approval for this copy. The original stays selected.'),
      'Restore copy',async values=>{
       const {created}=await call('restore',{archive,title:values.title,confirm:archive.sha256},s)
       panel('Table restored',group('Separate copy',created.title)+hint('Your original table is unchanged.')+pick('visit','Open restored table','Switch this host tab only',created.id),null,null)
      })
    })
   return
  }
  if(key==='visit'){park();location.assign('/?table='+encodeURIComponent(id));return}
  if(key==='library'){
   const {summary}=await call('list')
   if(current().boot!==s.boot||!$('dialog').open)return
   panel('Library',group('Imports for this pair',s.room.title)+pick('rules','Add rulebook','Both players and the GM can search it')+
    pick('adventure','Add adventure','Keep scene notes private to the GM')+
    '<h3>On this table</h3>'+(summary.map(item=>item.kind==='rules'?pick('remove',item.title,item.count+' pages · Remove rulebook',item.id):
     '<div class="pick135"><span><b>'+esc(item.title)+'</b><small>'+item.count+' scenes · Campaigns → New</small></span></div>').join('')||hint('No imports yet. Built-in material stays separate.')))
   return
  }
  if(key==='remove'){
   panel('Remove rulebook?',hint('Removes the selected import from future searches for both players. Existing citations stay in your journal.'),'Remove rulebook',async()=>{
    await call('remove',{id},s);await request('state');await open('library')
   })
   return
  }
  const rules=key==='rules'
  const explain=rules?'Only add player-safe material. Use text, Markdown or a JSON book with a title and pages. Split text pages with form feeds.':'Upload a scene file or use short GM notes as a single scene. The title, opening and current goal are public. The host confirms each objective after play.'
  const fields=field('title','Title',60)+(rules?'':'<label>Opening<textarea required name="opening" maxlength="1300"></textarea></label>'+field('goal','First objective',300))
  panel(rules?'Add rulebook':'Add adventure',hint(explain)+
   (!rules?pick('example','Download example','Two scenes · JSON'):'')+choose(rules&&s.pdf?'.txt,.md,.json,.pdf':'.txt,.md,.json')+
   '<div class="fields136" id="inputs136">'+fields+'</div>'+
   hint(rules?(s.pdf?'Text PDFs up to 16 MB also work. Scanned pages need OCR first.':'For a PDF, use the local book converter before importing.'):'Use your own material. Importing adds a choice in Campaigns → New. It leaves this turn untouched.'),
   rules?'Add rulebook':'Add adventure',async d=>{
    let item
    if(rules&&s.pdf&&/\.pdf$/i.test(d.source.name)){
     if(d.source.size>16000000)throw Error('Split PDFs larger than 16 MB first.')
     const bytes=new Uint8Array(await d.source.arrayBuffer())
     let text=''
     for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384))
     item={kind:key,title:d.title,pdf:btoa(text)}
    }else{
     const value=await load(d.source,7500000)
     item=/\.json$/i.test(d.source.name)?{...value,kind:key}:{kind:key,title:d.title,text:value,opening:d.opening,goal:d.goal}
    }
    await call('import',{item},s)
    await request('state')
    await open('library')
    toast(rules?'Rulebook indexed for this pair.':'Adventure installed in Campaigns → New.')
   },'<button type="button" data-host="library">‹ Library</button>')
  const form=$('modal').elements
  form.source.onchange=()=>{
   const filename=form.source.files[0]?.name||'',json=/\.json$/i.test(filename)
   $('inputs136').hidden=json
   for(const el of $('inputs136').querySelectorAll('input,textarea'))el.disabled=json
   if(!json&&!form.title.value)form.title.value=filename.replace(/\.[^.]+$/,'').slice(0,60)
  }
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-host]')
  if(b)open(b.dataset.host,b.dataset.id).catch(err=>problem(err.message))
 })
 function welcome(){
  if(shown||!current().setup)return
  shown=true
  open('setup').catch(e=>{shown=false;problem(e.message)})
 }
 $('dialog').addEventListener('close',()=>{if(current().setup){shown=false;welcome()}})
 return {welcome,modelFields}
}
