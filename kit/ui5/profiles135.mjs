import {ids,face,symbols,options,preferences,baseRules} from './table-options.mjs'
const $=id=>document.getElementById(id)
const labels={mode:'Qwen review',pace:'Encounter pressure',survival:'Hunger, thirst and sleep',personality:'GM personality',narration:'Scene style',ideas:'Action suggestions'}
const url=id=>id?'/?table='+encodeURIComponent(id):'/'
export const player=(state,seat)=>state.room?.profiles?.[ids.indexOf(seat)]||{name:seat,avatar:'initial'}
export const playerName=(state,seat)=>player(state,seat).name
export function badge(state,seat){
 const p=player(state,seat)
 return p.avatar==='initial'?p.name:face(p)+' '+p.name
}
// Internal seat identifiers remain stable for approval, actions, Qwen and journals.
// Translate visible game labels only, never form values, HTML or action attributes.
export function castView(){
 let names=null,stamp='',observer
 const translate=t=>names&&typeof t==='string'?t.replace(/\b(Seat1|Seat2)\b/g,k=>names[k]):t
 function localize(node){
  if(node.nodeType===3){
   if(!node.parentElement||node.parentElement.closest('textarea,script,style,option:not([value]),[data-literal],.profile135,#seat,#phoneCards,#requests,#play133,.entry.chat,.entry .role'))return
   const text=translate(node.data)
   if(node.data!==text)node.data=text
  }else if(node.nodeType===1){
   if(node.matches('textarea,input,script,style,[data-literal],.profile135'))return
   for(const child of node.childNodes)localize(child)
  }
 }
 function set(g,state){
  // Turn ownership and rules use player names. Never relabel a roll after
  // a character swap. Stories are authored with the character names.
  const next=ids.map(k=>state?playerName(state,k):k)
  if(stamp===JSON.stringify(next))return
  stamp=JSON.stringify(next)
  observer?.disconnect()
  names=null
  if(next.every((n,i)=>ids[i]===n))return
  // A character containing one of the literal engine names must not expand recursively.
  names=Object.fromEntries(ids.map((k,i)=>[k,/\b(Seat1|Seat2)\b/.test(next[i])?k:next[i]]))
  observer=new MutationObserver(records=>{
   for(const m of records){
    if(m.type==='characterData')localize(m.target)
    else for(const el of m.addedNodes)localize(el)
   }
  })
  observer.observe(document.body,{subtree:true,childList:true,characterData:true})
 }
 return {set,translate}
}
export function profilePanel({current,modal,guarded,phoneCall,esc,toast,park}){
 const btn=(cmd,label,detail='',id='')=>'<button type="button" class="pick135" data-pair="'+cmd+'" data-value="'+esc(id)+'"><span><b>'+esc(label)+'</b>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</span><i aria-hidden="true">›</i></button>'
 const note=t=>'<p class="hint">'+esc(t)+'</p>'
 const name=(id,label,value='',max=24)=>'<label>'+esc(label)+'<input required type="text" name="'+id+'" autocomplete="off" maxlength="'+max+'" value="'+esc(value)+'"></label>'
 const menu=(id,label,values,selected)=>'<label>'+esc(label)+'<select name="'+id+'">'+Object.entries(values).map(([k,v])=>'<option value="'+esc(k)+'"'+(selected===k?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'
 const header=t=>'<h3>'+esc(t)+'</h3>'
 const range=(values,keys)=>'<div class="fields135">'+keys.map(k=>menu(k,labels[k],options[k],values[k])).join('')+'</div>'
 const ruleFields=values=>range(values,['pace','survival','ideas','mode'])+
  note('Pressure scales encounters. Slower doubles the time between needs. A pause stops new needs without clearing existing damage or fatigue. The tutorial always pauses needs.')+
  header('Narrator')+range(values,['personality','narration'])+note('Style guides Qwen’s prose. Dice, resources and private notes still follow the game rules.')
 const back='<button type="button" data-pair="home">‹ Table</button>'
 const open=(title,content,submit,fn,parent=true)=>modal(title,'<div class="profile135">'+content+'</div>',submit,fn,parent?back:'')
 const go=id=>{park();location.assign(url(id))}
 async function show(action='home',id=''){
  const {g,state:s}=current()
  if(!g||!s.room)return
  const {room:r,who,admin}=s
  const group=()=>r.profiles.map((p,i)=>{
   const k=ids[i],canEdit=admin||k===who
   return '<'+(canEdit?'button type="button" data-pair="edit" data-value="'+k+'"':'div')+' class="pick135 person135"><strong aria-hidden="true">'+esc(face(p))+'</strong><span><b>'+esc(p.name)+(k===who?' · You':'')+'</b><small>'+esc('Plays '+g.players[k].name+' · '+(g.players[k].origin||'Custom'))+'</small></span>'+(canEdit?'<i aria-hidden="true">›</i></button>':'</div>')
  }).join('')
  if(action==='home'){
   open('Table & players','<section class="tableName135"><small>'+esc(g.table.name)+' · Round '+g.turn.round+'</small><b>'+esc(r.title)+'</b></section>'+
    '<button type="button" class="pick135" data-beta="welcome"><span><b>First session</b><small>Connect, practice and play together</small></span><i aria-hidden="true">›</i></button>'+header('Players')+group()+note('Profiles stay with players. Character sheets and private journals belong to this campaign.')+
    header('Playing now')+btn('rules','Campaign rules',options.pace[g.table.rules.pace]+' · '+options.personality[g.table.rules.personality])+
    '<button type="button" class="pick135" data-beta="feedback"><span><b>Give feedback</b><small>Make a private feedback file</small></span><i aria-hidden="true">›</i></button>'+(admin?header('Host')+'<button class="pick135" type="button" data-host="tools"><span><b>Host tools</b><small>Library, local AI and backups</small></span><i aria-hidden="true">›</i></button>'+btn('defaults','Table defaults','Name and rules for future campaigns')+btn('tables','Manage tables','Open a different pair or create a table')+btn('phones','Phone access','Link and approvals for this pair'):''),
    null,null,false)
   return
  }
  if(action==='edit'&&ids.includes(id)&&(admin||id===who)){
   const p=player(s,id)
   open('Player profile',name('name','Player name',p.name)+
    '<div class="fields135">'+menu('avatar','Avatar',symbols,p.avatar)+menu('font','Reading size',preferences.font,p.font)+'</div>'+
    menu('motion','Effects',preferences.motion,p.motion)+note('These settings follow '+p.name+' across campaigns on this table. Editing a profile keeps its devices and progress. Create a new table for different people.'),
    'Save profile',async d=>{
     if(await guarded('profile135',{seat:id,profile:d,profileRev:s.profileEdits[id]})){toast('Profile saved. Character unchanged.');return true}
    })
   return
  }
  if(action==='rules'){
   const blocked=s.busy||g.paths?.active||g.turn.retry||g.pending||g.enemy||g.turn.submitted.length||Object.keys(g.offers).length
   const locked=!admin||blocked
   open('Campaign rules',header(g.table.name)+(locked?note(admin?'Finish the saved turn, rolls, fights and trades before editing these rules.':'The host can change the rules between turns.'):'')+
    '<fieldset '+(locked?'disabled':'')+'>'+ruleFields(g.table.rules)+'</fieldset>',locked?null:'Save rules',d=>guarded('rules135',{tableId:g.table.id,rules:d}))
   return
  }
  if(!admin)return
  if(action==='defaults'){
   open('Table defaults',name('title','Table name',r.title,40)+note('New campaigns start with these rules. Existing saves keep their own settings.')+ruleFields(r.defaults),
    'Save defaults',d=>guarded('configure135',{title:d.title,defaults:d}))
  }
  if(action==='phones')return $('invite').click()
  if(action==='visit')return go(id)
  if(action==='tables'||action==='new'){
   open('Tables',note('Reading tables…')+'<div id="reading135"></div>')
   const marker=$('reading135'),list=await phoneCall('tables135',{op:'list'})
   if(!$('dialog').open||!marker.isConnected||current().state.boot!==list.boot)return
   if(action==='tables'){
    open('Manage tables',btn('new','Create a table','Fresh pair, separate saves')+
     header('This host')+list.tables.map(t=>t.id===r.id?'<div class="pick135"><span><b>'+esc(t.title)+' · Open</b><small>'+esc(t.names.join(' + '))+'</small></span></div>':btn('visit',t.title,t.names.join(' + '),t.id)).join('')+
     note('Opening a table changes this host tab only. Each pair stays in its own game. The Qwen connection and phone sharing service are common to all tables.'))
    return
   }
   const stories={'dead-air':'Dead Air',...Object.fromEntries(list.adventures.map(a=>[a.id,a.title]))}
   open('Create a table',name('title','Table name','',40)+
    [1,2].map(i=>header('Player '+i)+'<div class="fields135">'+name('p'+i,'Player name')+menu('a'+i,'Avatar',symbols,i===1?'star':'bolt')+'</div><label>Character name · optional<input name="c'+i+'" maxlength="30" placeholder="Use player name"></label>').join('')+
    header('Opening campaign')+menu('adventure','Adventure',stories,'dead-air')+
    '<div id="pairRole135" hidden>'+menu('builds','Tutorial roles',{'medic-first':'1 · Brotherhood / 2 · Vault Dweller','vault-first':'1 · Vault Dweller / 2 · Brotherhood'},'medic-first')+'</div>'+
    '<details><summary>Rules & narration</summary>'+ruleFields(baseRules)+'</details>'+
    note('Starts a new save in this host tab. Existing games stay open for their players. Approve phones separately from the new table.'),
    'Create & open',async d=>{
     const result=await phoneCall('tables135',{op:'create',rev:list.rev,title:d.title,profiles:[1,2].map(i=>({name:d['p'+i],avatar:d['a'+i]})),characters:[d.c1,d.c2],adventure:d.adventure,builds:d.builds,rules:d})
     go(result.created.id)
    })
   const choice=$('modal').elements.adventure
   choice.onchange=()=>{$('pairRole135').hidden=choice.value!=='starter'}
   $('pairRole135').closest('.profile135').onkeydown=e=>{if(e.target.tagName==='INPUT'&&e.key==='Enter')e.preventDefault()}
  }
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-pair]')
  if(b)show(b.dataset.pair,b.dataset.value).catch(err=>{if($('dialog').open)$('err').textContent=err.message;else toast(err.message)})
 })
 return show
}
