const time=m=>m>=60?Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':''):m+'m'
export function onAir(c,esc){
 return c?.bulletin?'<details class="wire120"><summary>Dustwave Radio · Session '+c.number+'</summary><p>'+esc(c.bulletin)+'</p><button type="button" data-do="listen120" data-session="'+c.number+'">Play recap</button> <button type="button" data-do="stop120">Stop</button></details>':''
}
export function openKit({g,who,modal,guarded,esc,section}){
 const v=g.kit,x=g.minute,a=v.pending
 const copy=s=>s?'<p>'+esc(s)+'</p>':''
 const button=(label,op,choice='',to='',disabled=false)=>'<button type="button" data-do="send120" data-op="'+op+'" data-choice="'+esc(choice)+'" data-to="'+esc(to)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>'
 const row=(a,b)=>'<div class="dialRow"><strong>'+esc(a)+'</strong><span>'+esc(b)+'</span></div>'
 const jump=(label,tab)=>'<button type="button" data-do="'+tab+'">'+esc(label)+'</button>'
 const watch=k=>k==='both'?'Both sleep · 8h':k+' watches first · 4h each'
 const ending=k=>x?.options.find(o=>o.k===k)
 const pending=!a?'':'<section>'+row(a.by+' proposes',a.kind==='camp'?watch(a.choice):ending(a.choice)?.title||'Resolve case')+
   copy(a.kind==='camp'?'Eight hours will pass for both players. Needs and valley events continue.':ending(a.choice)?.detail)+
   (a.by!==who?button('Agree together','agree',a.id):copy('Waiting for your partner.'))+button(a.by===who?'Withdraw':'Decline','dismiss',a.id)+'</section>'
 const tabs='<nav>'+jump('Needs','kit120')+jump('Camp','camp120')+(x?jump('Case','case120'):'')+'</nav>'
 let html=''
 if(section==='case120'&&x){
  html=row('The Missing Minute',x.chapter)
  if(!x.pages.length)html+=copy('Optional Dead Air case. A payroll machine is stealing one minute per shift. Reading the terminal starts two faction jobs, due in 6 and 12 game hours or after one and two session closes.')
  if(x.go.length)html+=copy('Follow up at '+x.go.join(' and ')+'.')
  if(x.site)html+=button('Read · '+x.read,'read',x.site,'',!!(v.lock||a||!v.together))
  if(x.pages.length)html+=x.pages.map((p,i)=>'<details '+(i===x.pages.length-1?'open':'')+'><summary>'+esc(p.title)+'</summary>'+copy(p.body)+'</details>').join('')
  if(x.lead)html+='<section>'+row('Your lead',x.lead.at)+copy(x.lead.hint)+(x.lead.here?button('Connect · '+x.lead.title,'lead','','',!!(v.lock||a||!v.together)):'')+'</section>'
  for(const l of Object.values(x.links||{}))html+=row(l.name,l.title)+copy(l.hint)
  if(x.ops)html+='<details><summary>Faction jobs</summary>'+x.ops.map(o=>row(o.faction,o.result||o.hours+'h or '+o.sessions+' session(s)')+(!o.result?copy(o.action+' Help by reading the record at '+o.at+'.'):'')).join('')+'</details>'
  html+=x.reports.map(copy).join('')
  if(x.options.length){
   html+=copy('Both players must agree. Open jobs resolve immediately.'+(x.options.length<3?' Connect both personal leads for another option.':''))
   for(const o of x.options)html+='<section>'+row(o.title,o.rep)+copy(o.detail)+button('Propose · '+o.title,'ending',o.k,'',!!(v.lock||a||!v.together))+'</section>'
  }
 }else if(section==='camp120'){
  html=row('Shelter',v.shelter)+copy(v.campLock||'Choose a plan for both players. Eight game hours pass only after your partner agrees. Hunger, thirst and faction jobs keep running.')
  for(const p of v.party){
   const risks=p.needs.filter(t=>t.k!=='sleep'&&t.fatigueIn<=480)
   if(risks.length)html+=row(p.k,'Fatigue risk · '+risks.map(t=>t.k+' in '+time(t.fatigueIn)).join(', '))
  }
  if(!v.campLock){
   html+=copy('Alternate watch at a field camp. Each sleeper recovers one sleep step and up to one fatigue if fed, hydrated and healthy.')
   for(const k of ['Seat1','Seat2'])html+=button(watch(k),'camp',k,'',!!a)
   if(g.world.towns?.[g.world.place])html+=copy('Town shelter also allows full sleep and normal wound recovery.')+button(watch('both'),'camp','both','',!!a)
  }
 }else{
  html=row('Shelter',v.shelter)+copy('Estimates use current weather. Strenuous scenes can bring penalties forward.')
  for(const p of v.party){
   html+='<section>'+row(p.k+' · '+p.hp+'/'+p.max+' HP','Fatigue '+p.fatigue)+
    (p.loss?'<p class="gold">−'+p.loss+' HP at the next scene if unchanged.</p>':'')
   for(const t of p.needs)html+=row(t.now,(t.now===t.next?'':t.next+' in '+time(t.minutes)+' · ')+'+1 fatigue in '+time(t.fatigueIn))
   if(!p.needs.length)html+=copy('No food, water or sleep timers.')
   if(p.items.length)html+='<details '+(p.alert?'open':'')+'><summary>'+(p.k===who?'Use from my pack':'Offer from my pack')+'</summary>'+p.items.map(i=>button(i.item+' ×'+i.count+' · '+i.benefit+(i.risk?' · RAD risk':''),'aid',i.item,p.k,!!v.lock)).join('')+'</details>'
   else html+=copy(p.k!==who&&!v.together?'Meet to share supplies.':'No matching supplies in your pack.')
   html+='</section>'
  }
  html+=copy('Offers are free gifts. Accept through Trade, then choose when to use the item.')
 }
 modal(section==='case120'?'Case file':section==='camp120'?'Field camp':'Survival forecast','<div class="dial120">'+tabs+pending+copy(v.lock||(!v.together?'Reunite to make shared decisions.':''))+html+'</div>')
}
export function confirmKit({g,who,modal,guarded,esc},data){
 const {op,choice,to}=data,v=g.kit,x=g.minute
 const stamp={tableId:g.table.id,roundId:g.turn.id}
 const descriptions={
  aid:to===who?'Use one '+choice+' from your pack now?':'Offer one '+choice+' to '+to+' for free? They choose when to use it.',
  read:x?.pages.length?'Add this exhibit to your shared file?':'Open The Missing Minute? The two faction jobs begin now.',
  lead:'Share your personal lead with your partner?',
  camp:'Ask your partner to approve this eight-hour camp?',
  ending:'Ask your partner to approve this ending?',
  agree:v.pending?.kind==='camp'?'Start the eight-hour camp now? Needs, jobs and the clock will advance.':'Commit this ending and settle all open case jobs? This choice is permanent.',
  dismiss:'Close this proposal without changing the clock or story?'
 }
 const b={...stamp,op,choice,id:choice,to,item:choice}
 modal('Confirm choice','<p>'+esc(descriptions[op])+'</p>','Confirm',()=>guarded('field120',b))
}
