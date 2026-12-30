export function depot(api,{btn,line,note,group,field,esc}){
 const {current,modal,guarded,toast}=api
 const nav=(box,title)=>btn('yardOpen',title,box,'motorLink')
 const list=cost=>Object.entries(cost).map(([id,n])=>n+' × '+id).join(' · ')
 function links(){
  const y=current().g.yard
  if(!y)return ''
  return '<div class="yardLinks">'+nav('Yard','Switchyard · '+y.plots.filter(x=>x.id).length+'/4 plots ›')+(y.shop?nav('Market',y.shop.name+' · '+(y.shop.order.by?'Shop':'Order open')+' ›'):'')+'</div>'
 }
 const action=(q,title=q.title)=>btn('yardReview',title,q.id,'',q.disabled)
 const offer=q=>action(q,q.title+(q.power?' · 1 power':''))+note(q.detail)+(q.reason?'<small class="yardWarn">'+esc(q.reason)+'</small>':'')
 const tile=(box,code,title,status,on=true)=>'<button type="button" data-cmd="yardOpen" data-key="'+esc(box)+'" class="yardTile '+(on?'':'empty')+'"><small>'+esc(code)+'</small><strong>'+esc(title)+'</strong><span>'+esc(status)+' ›</span></button>'
 function open(box){
  const {g,state}=current(),y=g.yard,k=state.who
  if(!y)return toast('Open Towns again.')
  const shop=y.shop,rows=y.options.filter(q=>q.box===box)
  const own=y.rooms.find(r=>r.seat===k),plot=y.plots.find(t=>'Plot '+(t.slot+1)===box)
  let title=box,body=''
  const lock=y.blocked?note('View only. Finish any pending turn, fight, roll or trade and recover before making changes.'):''
  if(box==='Market'&&shop){
   title=shop.name
   const order=rows.find(q=>!q.price)
   body=line(shop.trade,'Day '+y.day+' · rep '+shop.rep)+line('Your pack',(g.players[k].stock.Caps||0)+' caps')+lock+
    group('Today’s order',action(order)+note(order.reason||'One delivery for both players.'+(shop.order.bonus?' Includes a 5 cap shortage bonus.':'')))+
    group('Stock · caps each',rows.filter(q=>q.price).map(q=>action(q,(q.featured?'★ ':'')+q.title+' × '+q.stock+' · '+q.price+' caps')+(q.reason?note(q.reason):'')).join(''))+
    note('★ Daily special. Stock and orders refresh at midnight. Reputation affects your prices. Choose goods to haggle.')
  }else if(box==='Yard'){
   title='Switchyard'
   body=line('Depot power',y.used+' / '+y.power+' in use')+(y.home?lock:note('Preview · visit Switchyard to build or access your locker.'))+
    '<div class="yardGrid">'+y.rooms.map(r=>tile(r.seat===k?k:'Neighbor',r.seat+' / Home',r.name||'Vacant room',r.seat===k?'My quarters':'Partner',!!r.name)).join('')+
    y.plots.map(t=>tile('Plot '+(t.slot+1),'Plot 0'+(t.slot+1),t.name||'Open lot',!t.id?'Plan':!t.on?'No power':t.power?'Powered':'Working',t.on)).join('')+'</div>'+
    note('Lower plot numbers get power first. Build a generator in Settlement network or assign a mechanic for more supply.')+
    (y.home&&shop?nav('Market','Visit '+shop.name):'')+
    '<details><summary>Existing improvements</summary>'+note([...g.world.upgrades,...y.works].join(' · ')||'No improvements built yet.')+'</details>'+
    '<details><summary>Recent activity</summary>'+(y.journal.map(e=>note('Day '+e.day+' · '+e.who+' · '+e.text)).join('')||note('No new work recorded.'))+'</details>'
  }else if(box===k||box==='Neighbor'){
   const me=box===k,r=me?own:y.rooms.find(x=>x.seat!==k)
   title=r.name||r.seat+' · Quarters'
   body=(me&&y.home?lock:'')+line('Occupant',r.seat)+(r.name?line('Recovery cot',r.bunk?'Fitted · +1 Luck at rest':'None'):'')
   if(!me)body+=note('Only '+r.seat+' can manage this room and its locker.')
   else if(!y.home)body+=note('Return to Switchyard to manage your room.')
   else{
    if(r.name){
     body+=line('Locker',r.used+' / '+r.capacity+' units')
     for(const dir of ['take','store']){
      const goods=rows.filter(q=>q.dir===dir)
      body+='<details><summary>'+(dir==='take'?'Retrieve from locker':'Store from pack')+' · '+goods.length+'</summary>'+
       (goods.map(q=>action(q,q.title+' × '+q.n)).join('')||note(dir==='take'?'Locker empty.':'No eligible items.'))+'</details>'
     }
     body+=note('Equipped, altered and damaged gear stays in your pack. The locker belongs to this seat in this campaign.')
    }
    body+=rows.filter(q=>!q.dir).map(q=>q.id==='rename'?action(q):offer(q)).join('')
   }
   body+=nav('Yard','‹ Switchyard')
  }else if(plot){
   title=box+' · '+(plot.name||'Construction')
   body=(y.home?lock:note('Build and manage projects at Switchyard.'))+
    (plot.id?line('Status',plot.on?'Working':'No power')+note(plot.effect)+rows.map(q=>action(q)).join(''):
     note('Projects use shared loot. Move supplies from Items → Trade first.')+rows.map(q=>offer(q)).join('')+(y.blueprints||[]).map(p=>group(p.name,note(p.effect)+note(list(p.cost)))).join(''))+nav('Yard','‹ Switchyard')
  }else return open('Yard')
  modal(title,'<div class="garage yardPanel">'+body+'</div>')
 }
 async function command(cmd,key){
  if(cmd==='yardOpen')return open(key)
  const {g,state}=current(),y=g.yard,q=y?.options.find(q=>q.id===key)
  if(!q||q.disabled)return toast('Reopen Towns to check availability.')
  const qty=q.limit?field('qty','Quantity · up to '+q.limit,1,'number',q.limit).replace('min="0"','min="1"'):''
  const haggle=q.price?'<div id="shopTotal"></div><label><input type="checkbox" name="haggle"> Haggle · opposed Barter for 10% off</label><label><input type="checkbox" name="improve"> On a win, use 2 AP if available for 20% off</label>'+note('A failed roll keeps the listed price. Complications and a loss can give the GM AP.'):''
  const name=q.id==='rename'?field('name','Room name',y.rooms.find(r=>r.seat===state.who).name,'text',24):''
  modal(q.title,note(q.detail)+(q.cost?line('Shared supplies',list(q.cost)):'')+name+qty+haggle,q.price?'Buy':q.cost?'Build':'Confirm',async d=>{
   const sent=await guarded('yard',{id:q.id,place:y.place,day:y.day,tableId:g.table.id,roundId:g.turn.id,qty:q.limit?Number(d.qty):undefined,name:d.name,haggle:!!d.haggle,improve:!!d.haggle&&!!d.improve})
   if(sent)open(q.box.startsWith('Plot')?'Yard':q.box)
   return false
  },nav(q.box,'Back'))
  if(q.price){
   const el=document.getElementById('modal').elements.qty
   const render=()=>{document.getElementById('shopTotal').innerHTML=line('Before haggling',q.price*Number(el.value)+' caps')}
   el.oninput=render;render()
  }
 }
 return {links,command}
}
