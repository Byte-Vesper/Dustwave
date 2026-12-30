export function garage(api,{btn,group,line,note,field,go}){
 const {current,modal,guarded,toast}=api
 const show=(q)=>btn('motorReview',q.title,q.id,'',q.blocked)
 function open(box){
  const {g,state}=current(),m=g.motor
  if(!m)return
  const options=m.options.filter(x=>x.box===box)
  const actions=options.filter(x=>!x.dir).map(show).join('')
  let body=(m.lock?note(m.lock):'')+line('Your pack',m.caps+' caps · '+m.cores+' cores')
  if(box==='suit'){
   const own=m.frames.find(f=>f.seat===state.who)
   if(m.excluded)body+=note(m.excluded)
   else if(!own)body+=note(m.station&&!g.enemy?'Choose one salvaged frame. Each comes with six plates and a charged core. Inspect a model before paying.':'Restore a frame at Switchyard in the valley.')
   for(const f of m.frames){
    body+=group(f.seat+' · '+f.model,line(f.wearing?f.sealed?'Sealed':'Unsealed':'Parked',f.wearing?f.charge?'STR 11':'Offline':f.parked)+
     line('Core',f.charge+' / '+f.max+' charges')+
     '<details><summary>Plates · '+f.parts.filter(p=>!p.broken).length+' / 6 intact</summary>'+
     note('HP · Physical / Energy / Radiation resistance')+f.parts.map(p=>line(p.part,(p.broken?'Broken · ':'')+p.hp+'/'+p.max+' · '+p.physical+' / '+p.energy+' / '+p.rad)).join('')+'</details>')
   }
   body+=actions+note('One charge per scene while worn. An empty frame adds its full weight. Repair restores '+m.repair+' HP per hour. A nearby partner can help.')
  }else if(box==='pool'){
   body+=note('Valley house rules · Both players ride together. Walking leaves vehicles and cargo behind.')
   for(const v of m.vehicles)body+=group(v.name,line(v.fuel,v.minutes+' min · '+v.burn+' fuel per road hour')+
    (v.owned?line(v.parked,v.hp+' HP · '+v.left+'/'+v.tank+' fuel')+line('Cargo',v.load+' / '+v.capacity+' lb')+btn('motorOpen',v.at?'Open vehicle':'View vehicle',v.box):
     line('Storage',v.capacity+' lb')+(m.station?m.options.filter(q=>q.box===v.box).map(show).join(''):note('Restore at Switchyard for '+v.cost+' caps.'))))
  }else{
   const v=m.vehicles.find(c=>c.box===box)
   if(!v?.owned)return open('pool')
   body+=group(v.name+' · '+v.parked,line('Condition',v.hp+' / '+v.max+' HP')+line(v.fuel,v.left+' / '+v.tank)+line('Cargo',v.load+' / '+v.capacity+' lb')+(v.driver?line('Last driver',v.driver):''))
   if(!v.at)body+=note('Return to the vehicle to use it.')
   else{
    body+=actions+note(!v.hp?'Repair before driving.':g.world.road?'Resolve the roadside encounter first.':'Review the Pilot test and risk before departure. Each trip costs at least 1 HP.')
    for(const dir of ['take','load']){
     const items=options.filter(x=>x.dir===dir)
     if(items.length)body+='<details><summary>'+(dir==='load'?'Load from pack':'Unload cargo')+' · '+items.length+'</summary>'+items.map(q=>show({...q,title:q.title+' × '+q.n})).join('')+'</details>'
    }
   }
   body+=btn('motorOpen','‹ Motor pool','pool')
  }
  modal(box==='suit'?'Power armor':box==='pool'?'Motor pool':'Vehicle', '<div class="garage">'+body+'</div>')
 }
 async function command(cmd,k){
  if(cmd==='motorOpen')return open(k)
  const {g}=current(),q=g.motor.options.find(q=>q.id===k)
  if(!q||q.blocked)return toast('Reopen the panel to refresh availability.')
  const back=q.id.startsWith('restore/')?'pool':q.box
  modal(q.title,note(q.detail)+(q.id.startsWith('drive/')&&g.exposure?.storm?note('Rad storm on the road. Unprotected travellers gain 1 RAD per hour.'):'')+(q.dir?field('qty','Quantity · up to '+q.limit,1,'number',q.limit).replace('min="0"','min="1"'):''),
   q.id.startsWith('drive/')?'Drive together':'Confirm',async data=>{
    if(!await guarded('motor',{tableId:g.table.id,roundId:g.turn.id,place:g.motor.place,id:q.id,qty:q.dir?Number(data.qty):undefined}))return false
    if(g.enemy||current().g.enemy||current().g.world.road){go();return true}
    open(q.box)
    return false
   },btn('motorOpen','Back',back))
 }
 return {command}
}
