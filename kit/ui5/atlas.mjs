import {places,calendar} from './valley.mjs'
import {foes,vitals} from './items.mjs'
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function random(seed){
 let s=31
 for(const c of seed)s=Math.imul(s,31)+c.charCodeAt(0)|0
 return n=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)%n
}
export function mapArt(w,interactive=false){
 const points=w.discovered.map(k=>places[k])
 const lines=w.discovered.map(id=>Object.keys(places[id].links).filter(k=>k>id&&w.discovered.includes(k)).map(k=>{
  const a=places[id],b=places[k]
  return '<path d="M'+a.x+' '+a.y+'L'+b.x+' '+b.y+'"/>'
 }).join('')).join('')
 return '<svg class="atlas" viewBox="0 0 360 224" aria-label="Known roads and locations" role="'+(interactive?'group':'img')+'"><rect width="360" height="224" rx="9" fill="#08150a"/><g fill="none" stroke="#17361b">'+many(16,i=>'<path d="M'+(i*24)+' 0v224M0 '+i*24+'h360"/>')+'</g><g stroke="#315936" fill="none" opacity=".65">'+many(8,i=>'<path d="M0 '+(130+i*8)+'q47 -52 85 6t84 -38T276 22L305 0" transform="translate('+i*4+' '+i*4+')"/>')+'</g><g stroke="#85bf7b" stroke-width="1.7" stroke-dasharray="4 4">'+lines+'</g><g fill="#98be8f" font-size="10" font-family="monospace"><text x="14" y="19">GRID C4</text><text x="328" y="18">N</text><path d="M331 21l-5 14 5-3 5 3Z"/></g>'+points.map((p,index)=>{
  const on=p===places[w.place],c=on?'#ffc06b':'#a2fb91'
  const marker=interactive?' tabindex="0" role="button" aria-label="Plan route · '+p.name+'" data-cmd="wGo" data-key="'+w.discovered[index]+'"':''
  return '<g'+marker+' transform="translate('+p.x+' '+p.y+')" fill="'+c+'">'+(interactive?'<circle r="28" fill="transparent"/>':'')+(on?'<circle r="15" opacity=".2"/><circle r="11" stroke="#ffc06b" fill="none"/>':'')+'<circle r="6" stroke="#102a14" stroke-width="2"/><text text-anchor="middle" font-size="12" font-family="monospace" font-weight="bold" stroke="#08150a" stroke-width="4" paint-order="stroke" y="'+(p.y>100?23:-17)+'">'+p.name+'</text></g>'
 }).join('')+'</svg>'
}
export function landscape(w){
 const {night}=calendar(w),rng=random(w.place),wet=w.weather==='Rain'
 const palette=night?['#132032','#576486','#d7edf4','#343653','#1c273c']:w.weather==='Rad storm'?['#133531','#9aab52','#ebed92','#4f6643','#234138']:wet||w.weather==='Overcast'?['#334e63','#b2bebb','#ded3b9','#53676a','#2d474a']:['#8d4051','#ffba68','#ffe3a0','#925557','#503640']
 const [sky,haze,sun,far,mid]=palette,ink='#101f21'
 const mountain=(y,n,c)=>'<path fill="'+c+'" d="M0 180 '+many(27,i=>'L'+i*25+' '+(y-rng(n))+' ')+'V180Z"/>'
 const camp=many(5,i=>'<path d="M'+(45+i*93)+' 152l43 -'+(18+rng(24))+' 49 36z"/><rect x="'+(77+i*93)+'" y="144" width="12" height="6" fill="'+sun+'"/>')
 const tower='<g stroke="'+ink+'" stroke-width="4" fill="none"><path d="M160 156L203 30l43 126M172 118h62l-40-60h17l-39 60m13-31h36l-58 63m80 0-58-63M203 50V13M174 54h58M164 77h78"/><circle cx="203" cy="13" r="4" fill="'+sun+'" stroke="none"/></g>'
 const depot='<path d="M80 160V96l54-24v24l55-24v24l51-24v29h100v58Z"/><path d="M90 104h143" stroke="'+haze+'" stroke-width="10" stroke-dasharray="8 6"/><path d="M146 150 74 180m102-30 95 30" stroke="'+ink+'" stroke-width="5"/>'
 const well='<path d="M132 58q45-40 90 0v41l-45 19-45-19Z"/><g stroke="'+ink+'" stroke-width="5"><path d="M145 90v70m64-70v70m0-54-64 45m0-45 64 45"/></g>'
 const salt='<path d="M0 145h640v30H0Z" fill="'+far+'"/>'+many(24,()=>'<rect x="'+rng(590)+'" y="'+(147+rng(20))+'" width="'+(7+rng(68))+'" height="1" fill="'+sun+'"/>')
 return '<svg class="vista" preserveAspectRatio="xMidYMid slice" viewBox="0 0 640 180" role="img" aria-label="'+places[w.place].name+'"><defs><linearGradient id="dusk" x2="0%" y2="100%"><stop stop-color="'+sky+'"/><stop offset="1" stop-color="'+haze+'"/></linearGradient></defs><rect width="640" height="180" fill="url(#dusk)"/><circle cx="456" cy="75" r="47" fill="'+sun+'"/>'+many(night?60:8,()=>'<rect x="'+rng(610)+'" y="'+rng(90)+'" width="'+(night?2:40+rng(150))+'" height="2" opacity=".4" fill="'+(night?sun:haze)+'"/>')+mountain(122,56,far)+mountain(147,30,mid)+'<g fill="'+ink+'">'+({home:depot,camp,relay:tower,well,salt})[w.place]+'<path d="M0 138l141 16 192-6 100 16 207-31v47H0Z"/>'+many(10,()=>'<path transform="translate('+rng(615)+' '+(156+rng(24))+')" d="M0 0l-8-18 10 9 3-24 2 22 12-10-9 21Z"/>')+'</g>'+(wet?'<g stroke="#d8fcff" opacity=".35">'+many(135,()=>'<path d="M'+rng(640)+' '+rng(180)+'l-5 14"/>')+'</g>':'')+'</svg>'
}
export function mug(name,robot=false){
 const r=random(name),skin=['#f2c793','#c78059','#965943','#dd946d','#bd8664'][r(5)],cloth=['#53404d','#286056','#9c563b','#3c5561'][r(4)],hair=['#30282a','#664636','#ca9760','#dfdbba'][r(4)]
 const head=robot?'<circle cx="48" cy="50" r="30" fill="#899b90"/><path d="M16 40h64v18H16zM42 20V5" stroke="#162725" stroke-width="4"/><circle cx="48" cy="49" r="12" fill="#ffbf70"/>':
 '<path d="M36 57h24v27H36z" fill="'+skin+'"/><path d="M26 32Q26 12 48 12t22 20l-4 25-13 12H43L30 57Z" fill="'+skin+'"/><path fill="'+hair+'" d="M26 45 19 23Q39 -7 70 15l-3 20-8-14Q49 '+(r(9)+32)+' 32 24Z"/><path d="M33 39h10m10 0h10M48 43l-3 9h5m-8 6h12" stroke="#422d2c" stroke-width="2.6" fill="none"/>'+(r(3)===1?'<path d="M21 34h54l-7 14H53l-5-8-6 8H28Z" fill="#172627"/>':'')
 return '<svg class="mug" viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" rx="9" fill="#2f4c43"/><circle cx="48" cy="46" r="36" fill="#a19a67"/>'+head+'<path fill="'+cloth+'" d="M1 96q1-19 30-25l17 10 16-10q29 4 31 25Z"/><path d="M24 66l24 15 25-15-9 22-16-5-17 6Z" fill="#192b2b"/></svg>'
}
export function television(g,esc){
 const w=g.world,c=calendar(w),e=g.enemy,latest=g.log.findLast(r=>r.kind==='story')
 return '<div class="tvScene">'+landscape(w)+'<div><span>107.9 FM &nbsp; / &nbsp; '+c.date+' · '+c.time+' · '+w.weather+'</span><h1>'+esc(g.adventure?.title||places[w.place].name)+'</h1></div></div><div class="tvGrid"><section><h2>'+(e?'Round '+e.round+' · '+e.turn+' to act':g.pending?g.pending.who+' · '+g.pending.skill:esc(g.table?.name||'Dead Air'))+'</h2>'+
 (e?foes(e).map(t=>'<p>'+esc(t.name)+' · '+t.hp+' HP</p><progress value="'+t.hp+'" max="'+t.maxHP+'"></progress>').join(''):'<p class="narration">'+esc(latest?.text)+'</p>')+
 '<div class="tvCast">'+Object.entries(g.players).map(([s,p])=>'<div>'+mug(p.name,p.origin==='Mister Handy')+'<div>'+esc(p.name)+'<br>'+p.hp+' / '+vitals(p).maxHP+' HP · '+(g.turn.submitted.includes(s)?'Ready':s)+'</div></div>').join('')+'</div></section><aside>'+(g.adventure?'<h2>'+esc(g.adventure.goal)+'</h2>':mapArt(w))+'<p>'+g.ap+' party AP · '+g.gm+' GM AP</p><p>'+esc(w.radio[0].text)+'</p></aside></div>'
}
