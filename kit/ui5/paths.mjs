import {places} from './valley.mjs'

export function pathConsole({current,modal,esc,send,toast}){
 const bar=document.getElementById('pathBand'),launch=document.getElementById('pathLaunch')
 const name=id=>places[id]?.name||''
 const button=(op,title,key='',cls='')=>'<button type="button" class="'+cls+'" data-do="path-'+op+'" data-path-key="'+esc(key)+'">'+esc(title)+'</button>'
 const section=(title,html)=>'<section><h3>'+esc(title)+'</h3>'+html+'</section>'
 const wrap=html=>'<div class="pathDesk">'+html+'</div>'
 function draw(){
  const {g,state}=current(),s=g.paths
  const other=state.who==='Seat1'?'Seat2':'Seat1'
  launch.hidden=!s;bar.hidden=!s?.active&&!s?.invite
  if(!s)return
  launch.textContent=s.active?'Paths · '+name(s.place)+' ›':'Separate Paths ›'
  bar.classList.toggle('emergency',!!s.signal)
  bar.textContent=s.active?(s.signal?'SOS · '+other+' at '+name(s.signal.place):s.invited?'Regroup with '+other+'?':s.calling?'SOS sent · '+name(s.place):'Paths · '+(s.site.inside?s.site.name:name(s.place))+' · Private')+' ›':s.invite===state.who?'Split requested · Withdraw ›':s.invite+' wants to split up ›'
 }
 function handle(action,key){
  const {g,state}=current(),s=g.paths,who=state.who,other=who==='Seat1'?'Seat2':'Seat1'
  if(!s)return
  const op=action.slice(5),id=g.turn.id,tableId=g.table.id
  const post=(op,data={})=>send('path',{op,roundId:id,tableId,...data})
  const confirm=(label,text,op,data={})=>modal(label,wrap('<p>'+esc(text)+'</p>'),label,()=>post(op,data),button('back','Back'))
  if(!s.active){
   if(action==='path-decline')return post('decline').then(ok=>{if(ok)document.getElementById('dialog').close()})
   const pending=s.invite===who,can=s.canSplit&&!pending
   return modal('Separate Paths',wrap('<div class="pathIntro">01 / 02 &nbsp; · &nbsp; VALLEY RADIO</div><h3>'+esc(pending?'Waiting for '+other:s.invite?other+' wants to split up':'Take separate routes')+'</h3><p>Each phone gets private scenes, rolls and fights. Use Paths to explore, trade, send an SOS or share a lead. Your partner sees your last shared sheet. Party AP and market stock stay shared.</p><p>Walking to the same place reunites you when both are free. The longer trip sets the time. Shared projects and vehicles wait until you meet.</p>'+(!s.canSplit?'<small>Finish the current turn and trades. Both players must be up.</small>':'')),can?(s.invite?'Accept and split':'Invite '+other):'',()=>post(s.invite?'accept':'invite'),s.invite?button('decline',pending?'Withdraw':'Decline'):'')
  }
  if(op==='radio'||op==='talk'||op==='ask'){
   const radio=op==='radio',npc=op==='talk'?g.yard.shop?.name:null
   return modal(radio?'Radio '+other:npc||'Private GM',wrap('<label>'+(radio?'Broadcast to both players':'Only you receive the reply')+'<textarea rows="4" required maxlength="420" name="line"></textarea></label>'),radio?'Transmit':'Ask',d=>post(radio?'radio':'talk',{text:d.line,npc}),button('back','Back'))
  }
  if(op==='travel'&&!s.routes.some(r=>r.id===key))return toast('Reopen Paths for current routes.')
  if(op==='travel')return confirm('Walk to '+name(key),s.routes.find(r=>r.id===key).hours+'h on foot.'+(g.exposure?.storm?' Rad storm on the road. Unprotected travellers gain 1 RAD per hour.':'')+' A road encounter may start. If both of you are free at the destination you’ll regroup automatically.',op,{to:key})
  if(op==='join')return confirm('Join fight','Return to shared play and enter the ongoing initiative. Damage and ammunition stand.',op)
  if(op==='file')return confirm('Close narration','Keep the recorded action and its costs. Skip the missing reply.',op)
  if(op==='share')return confirm('Share discovery',s.cards.find(c=>c.id===key)?.text,op,{id:key})
  if(op==='mark')return modal('Rendezvous',wrap('<p>Send a meeting point to both radios.</p>'+g.world.discovered.map(id=>button('pin',name(id),id)).join('')))
  if(op==='search')return confirm('Investigate',s.site.attr+' + '+s.site.skill+' · D1. Spend ten minutes for a lead and supplies. One find per site.',op)
  if(['signal','pin','meet','explore','leave'].includes(op))return post(op==='pin'?'mark':op,op==='pin'?{to:key}:{}).then(ok=>{if(ok){document.getElementById('dialog').close();if(op==='signal')toast(s.calling?'Signal cleared':'Distress sent')}})
  const free=!g.enemy&&!g.pending&&!s.job,radio=s.radio.slice(-3).reverse().map(m=>'<p><b>'+esc(m.who)+'</b> · '+esc(m.text)+'</p>').join('')
  let out='<div class="pathIntro">'+esc(who)+' / '+esc(s.localTime)+' · PRIVATE</div><h3>'+esc(s.site.inside?s.site.name:name(s.place))+'</h3>'
  if(s.signal)out+='<p class="sos">SOS · '+other+' at '+esc(name(s.signal.place))+' '+esc(s.signal.site)+(s.signal.fight?' · combat':'')+'</p>'
  if(s.canJoin)out+=button('join','Join '+other+' in combat','','primary')
  if(s.canMeet)out+=button('meet',s.waiting?'Withdraw regroup request':s.invited?'Accept and regroup':'Ask to regroup')
  if(s.job&&!state.busy)out+=button('file','Close saved narration')
  if(s.mark)out+='<p>Rendezvous · '+esc(name(s.mark.place))+' · '+esc(s.mark.by)+'</p>'
  out+='<div class="pathKeys">'+button('radio','Radio '+other)+button('signal',s.calling?'Clear SOS':'Send SOS','','sos')+'</div>'+button('mark','Set rendezvous')
  if(free){
   out+=section('On site',s.site.inside?'<p>'+esc(s.site.scene)+'</p>'+(s.site.done?'<small>Lead recovered</small>':button('search','Investigate · '+s.site.skill+' D1'))+button('leave','Go outside'):button('explore','Enter '+s.site.name+' · 5m'))
   if(state.ready)out+=button('ask','Ask GM privately')
   if(g.yard.shop&&!s.site.inside)out+=(state.ready?button('talk','Talk to '+g.yard.shop.name):'')+'<button type="button" data-cmd="yardOpen" data-key="Market">Trade · '+esc(g.yard.shop.name)+' ›</button>'
   if(s.canTravel)out+=section('On foot',s.routes.map(r=>button('travel',r.name+' · '+r.hours+'h ›',r.id)).join(''))
  }
  if(s.cards.length)out+=section('Discoveries',[...s.cards].reverse().map(c=>'<details><summary>'+esc(c.name)+'</summary><p>'+esc(c.text)+'</p>'+(c.shared?'<small>Sent</small>':button('share','Share with '+other,c.id))+'</details>').join(''))
  if(radio)out+=section('On the air',radio)
  out+='<small>Private until shared. Party AP and market stock are shared. Regroup to use vehicles, workshops or party trades.</small>'
  modal('Separate Paths',wrap(out))
 }
 return {draw,handle}
}
