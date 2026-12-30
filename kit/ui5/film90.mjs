import {mug} from './atlas.mjs'
import {places} from './valley.mjs'
import {legends} from './items.mjs'
import {itemIcon} from './instruments.mjs'
export const hashName=name=>Array.from(name).reduce((h,c)=>(Math.imul(31,h)+c.charCodeAt(0))>>>0,7)
export function frame(g){
 const story=g.log.findLast(r=>r.kind==='story')
 if(!story)return
 const text=story.text,w=g.world,a=g.adventure
 const location=a?a.visited.at(-1):places[w.place]?.name||g.table.name
 const found=g.residents?.find(n=>n.origin==='Story'&&text.includes(n.name)&&!g.log.some(r=>r.id<story.id&&r.kind==='story'&&r.text.includes(n.name)))
 const relic=g.prizes?.used?.findLast(x=>g.log.some(r=>r.id>=story.id&&r.kind==='event'&&r.text.includes('legendary reward')&&r.text.includes(x.name)))
 const settlement=!a&&g.log.findLast(r=>r.id>=story.id&&r.kind==='event'&&/built|outpost|settlement|resident arrives|repaired the|constructed/i.test(r.text))
 const inside=/\b(?:basement|inside|corridor|vault|tunnel|console|bunker|hatch|hallway|laboratory|interior)\b/i.test(text)
 const type=g.enemy?'Contact':relic?'Legendary':settlement?'Settlement':found?'Dossier':/\b(?:arrive|reach|discover|enter|arrives|enters|reaches)\b/i.test(text)?'Arrival':inside?'Interior':'Field report'
 const title=g.enemy?.name||relic?.name||found?.name&&!settlement&&found.name||location
 return {type,title,location,story:story.id,round:g.turn.round,seed:hashName([g.table.id,story.id,text,type,title].join('/')),snow:a?.id==='winter'||/snow|blizzard/i.test(text),inside:inside&&!settlement,night:w.hour%24<6||w.hour%24>=19}
}
// Hand-drawn shapes with seeded geometry. No fetches, model calls or saved image data.
export function printFrame(f,esc){
 let seed=f.seed
 const rand=n=>Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*n)
 const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const [sky,haze,light,back,mid,ink]=f.type==='Contact'?['#602f38','#ec714a','#ffdb75','#9b4233','#542a29','#1d191b']:f.snow?['#233454','#99b9bd','#ffe6aa','#607b88','#2e4e61','#102534']:f.night?['#152537','#588079','#f0d291','#345657','#1e3c42','#0b2026']:['#583a50','#ed9962','#ffdc8d','#ac6653','#68474a','#172c30']
 const id='plate'+f.seed
 const towers=many(17,i=>{const x=i*42,y=84+rand(47)
 return '<path d="M'+x+' 146V'+y+'h13v-6h8v6h13v63z"/><path stroke="'+light+'" opacity=".58" d="M'+(x+6)+' '+(y+9)+'h6m5 0h3m-9 8h7"/>'})
 const ridge=(y,r,c)=>'<path fill="'+c+'" d="M0 185V'+y+many(24,i=>'L'+(i*30)+' '+(y-rand(r)))+'V195H0Z"/>'
 const tower='<g fill="none" stroke="'+ink+'" stroke-width="4"><path d="M0 0L30 -117L60 0M13 -49H47L21 -88H40L13 -49L60 0M0 0L47 -49M5 -77H55M0 -62H60M29 -117V-135"/><path stroke-width="2" d="M5 -77Q-50 -24 -240 -88M55 -77Q160 -9 480 -85M0 -62Q-60 -11 -240 -70M60 -62Q180 0 480 -71"/></g>'
 const skyline='<circle cx="'+(360+rand(170))+'" cy="78" r="48" fill="'+light+'"/>'+ridge(121,60,back)+'<g fill="'+mid+'">'+towers+'</g>'+ridge(150,20,mid)+'<path fill="'+haze+'" d="M299 132Q452 143 328 157L467 188H201Q428 144 299 132"/><g transform="translate('+(56+rand(118))+' 163)">'+tower+'</g>'+ridge(192,32,ink)
 const interior='<path fill="'+ink+'" d="M0 0H660V185H0Z"/><path fill="'+mid+'" d="M84 0H556L419 55H221ZM0 185L224 117H416L640 185Z"/><path fill="'+back+'" d="M0 5L214 52V119L0 180ZM640 5L426 52V119L640 180Z"/>'+many(5,i=>'<path fill="none" stroke="'+ink+'" stroke-width="'+(12-i*2)+'" d="M'+(12+i*46)+' 180v-155h'+(616-i*92)+'v155"/>')+'<path fill="'+haze+'" d="M248 120V63L273 42H367L392 63V120Z"/><path fill="'+ink+'" d="M270 120V70L285 55H355L370 70V120Z"/><path stroke="'+light+'" stroke-width="5" d="M275 20h90M285 40h70M75 79h21M75 90h7M494 61h30"/><path stroke="'+light+'" stroke-width="2" opacity=".65" d="M320 56v64l-56 65M0 100h130v26H0M640 97H510v24h130"/>'
 const badge=f.type==='Dossier'?mug(f.title):f.type==='Legendary'?itemIcon(legends[f.title]?.group||'Weapons'):''
 const tents=f.type==='Settlement'?many(4,i=>'<g transform="translate('+(i*123+50)+' 166)"><path fill="'+ink+'" d="M0 0L44 -48L114 0Z"/><path fill="'+light+'" d="M31 -4L47 -31L64 -4Z"/></g>'):''
 const blast=f.type==='Contact'?many(24,()=>'<path stroke="'+light+'" stroke-width="2" d="M'+rand(635)+' '+rand(179)+'l'+(3+rand(30))+' -9"/>'):''
 return '<div class="dwFrame"><svg viewBox="0 0 640 184" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+sky+'"/><stop offset=".78" stop-color="'+haze+'"/></linearGradient></defs><rect width="640" height="184" fill="url(#'+id+')"/>'+(f.inside?interior:skyline)+tents+blast+(f.snow&&!f.inside?many(90,()=>'<circle fill="#fff" opacity=".7" cx="'+rand(640)+'" cy="'+rand(184)+'" r="'+(1+rand(2))+'"/>'):'')+many(46,i=>'<path stroke="#092427" opacity=".16" d="M0 '+(i*4)+'h640"/>')+'</svg>'+badge+'<span>'+esc(f.type)+' / R'+f.round+'</span><b>'+esc(f.title)+'</b></div>'
}
export function projector(esc){
 let ticket=0,cache='',last
 return (g,on)=>{
  const n=++ticket
  const previous=document.querySelector('#entries .dwFrame')
  if(!on){previous?.remove();last=null;return}
  const f=frame(g)
  if(!f)return
  const slot=document.querySelector('#entries [data-log="'+f.story+'"] h3')
  if(!slot)return
  const key=[f.seed,f.round,f.night,f.snow].join('/')
  if(previous&&last===key&&slot.nextElementSibling===previous)return
  previous?.remove()
  const draw=()=>{
   if(n!==ticket||!slot.isConnected)return
   if(last!==key)cache=printFrame(f,esc)
   last=key
   const feed=document.getElementById('log'),atEnd=feed.scrollHeight-feed.scrollTop-feed.clientHeight<36
   slot.insertAdjacentHTML('afterend',cache)
   if(atEnd)feed.scrollTop=feed.scrollHeight
  }
  if(window.requestIdleCallback)window.requestIdleCallback(draw,{timeout:450})
  else requestAnimationFrame(draw)
 }
}
