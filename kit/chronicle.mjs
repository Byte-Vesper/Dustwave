import {check,log,seats,str} from './game.mjs'

export const zoneKey=g=>g.table?.adventure?g.table.adventure.id+'-'+g.table.adventure.index:g.world.place
export const sector=g=>{const a=g.table?.adventure;return zoneKey(g)+(a?.side?'/'+a.side:a?.hub?'/hub':'')}
const norm=s=>String(s||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const namesEqual=(a,b)=>norm(a)===norm(b)
const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):''
const escape=s=>s.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&')
const maybe=/\b(?:maybe|perhaps|possibly|rumor|supposedly|whether|if|would|could|might|plans? to|about to|wants? to|tries to|didn't|doesn't|hasn't|not yet|will|should|almost|before|unless)\b|\?/i
export function sentences(text){
 return String(text||'').replace(/"[^"]*"|“[^”]*”/g,' ').split(/(?<=[.!?])\s+|\n+/).map(s=>s.trim()).filter(s=>s&&!maybe.test(s))
}
const move=/^(?:['’]s (?:boots|feet) (?:hit|touch|reach|land on)|(?:steps?|walks?|moves?|climbs?|slips?|crawls?|runs?|heads?|drops?|descends?) (?:down|through|inside|out|up|into|to|onto|behind|along|under|past|beside|back|across|off|toward)|enters?|lands?|reaches? (?:the |a )?(?:bottom|floor|door|top|room|landing)|takes? (?:the |a )?(?:left wall|right wall|cover|position)|(?:is|stands?|waits?|remains?|kneels?|crouches?) (?:in|on|at|above|below|behind|beside|near|by|next to|outside|inside))\b/i
export function movement(text,who){
 const lines=sentences(text)
 const pattern=new RegExp('^'+escape(who)+'(?=\\s|[’\\x27]s\\b)','i')
 for(let i=lines.length-1;i>=0;i--){
  const s=lines[i],m=s.match(pattern)
  if(m&&move.test(s.slice(m[0].length).trim())){
   const follow=lines[i+1]?.match(/^(?:He|She|They) (?:takes?|holds?|hugs?) (?:the )?(left|right) wall\b/i)?.[0]
   return (s+(follow?' '+follow+'.':'')).slice(0,220)
  }
 }
 return ''
}
// A confirmed move beats inherited prose. Never treat a player request as a move.
export function reconcilePositions(g,scene){
 if(!scene?.latest)return scene
 const out={...scene,updated:{...scene.updated}}
 for(const seat of seats){
  if((scene.updated?.[seat]??-1)>=scene.round)continue
  const evidence=movement(scene.latest,seat)||movement(scene.latest,g.players[seat].name)
  if(!evidence)continue
  out[seat]=evidence;out.updated[seat]=scene.round
  if(out.contacts)out.contacts=out.contacts.map(c=>({...c,state:c.state.split(/(?<=[.!?])\s+/).filter(line=>!line.includes(seat)||!/\b(?:climbing|descending|following|above|below|still|has not|behind)\b/i.test(line)).join(' ')}))
 }
 return out
}
export function correctedText(g,row){
 const changes=g.duo.amendments?.filter(x=>x.entry===row.id)
 if(!changes?.length)return row.text
 return row.text+'\nTable correction overrides the preceding account: '+changes.map(x=>x.note).join(' / ')
}
export function amend(g,who,b){
 const d=g.duo
 check(!g.enemy&&!g.pending&&!d.job&&!Object.keys(d.plans).length&&!Object.keys(g.offers).length,'Finish the current turn and any trade first.')
 const entry=g.log.find(r=>r.id===b.entry)
 check(b.roundId===d.id&&entry&&['story','aside'].includes(entry.kind)&&g.log.slice(-150).includes(entry),'This scene has changed. Reopen the correction.')
 const note=str(b.note,320)
 check(note.length>=6,'Describe the correction in a little more detail.')
 const target=b.target||'Story'
 check(['Story',...seats].includes(target),'Choose a valid position.')
 check(!d.amendments?.some(x=>x.entry===entry.id&&x.note===note),'That correction is already on file.')
 if(target!=='Story'){
  check(entry===g.log.findLast(r=>r.kind==='story')&&d.situation?.place===sector(g),'Only the current scene can change a position.')
  check(note.length<=180,'Use up to 180 characters for a position.')
  const s=d.situation
  s[target]=note.slice(0,180);(s.updated??={})[target]=s.round
 }
 d.amendments=[...(d.amendments||[]),{entry:entry.id,who,note,target,round:d.round,place:sector(g)}]
 if(entry.kind==='aside')d.talk=d.talk?.filter(t=>t.answer!==entry.text)
 log(g,who,'Correction to #'+entry.id+' · '+(target==='Story'?'':target+' · ')+note,'event')
}
export function relevantNotes(g,query){
 const tokens=new Set(norm(query).split(' ').filter(x=>x.length>=4))
 const score=x=>norm(x.note).split(' ').filter(k=>tokens.has(k)).length+(x.place===sector(g)?2:0)
 return (g.duo.amendments||[]).slice().reverse().sort((a,b)=>score(b)-score(a)).slice(0,5)
}
export function identityOf(g,name){
 for(const link of g.duo.identities||[])if(namesEqual(name,link.former))name=link.name
 return name
}
export function identify(g,response){
 const known=new Set(g.duo.facts.filter(r=>r.type==='NPC').map(r=>r.name))
 for(const item of (Array.isArray(response.facts)?response.facts:[]).slice(0,8)){
  const name=clean(item?.name,60)
  if(item?.type==='NPC'&&name)known.add(name)
 }
 const body=String(response.story||'')
 for(const former of known){
  if(!/\b(?:figure|stranger|initiate|unknown|guard|survivor|scout|soldier|officer|doctor|trader|girl|man|woman|voice|ranger|hunter|merchant|mechanic|ghoul|robot)\b/i.test(former)||identityOf(g,former)!==former)continue
  for(const name of known){
   if(namesEqual(former,name)||identityOf(g,name)!==name||seats.includes(name)||!body.includes(name))continue
   const f=escape(former),n=escape(name)
   const reveal=new RegExp('\\b(?:'+f+'(?:[’\\x27]s name is| is named| is called| identifies (?:himself|herself|themselves|itself) as| introduces (?:himself|herself|themselves|itself) as| turns out to be| is actually| is) '+n+'|'+n+' is (?:actually )?the '+f+')(?=[.!?,]|$)','i')
   const proof=sentences(body).find(s=>reveal.test(s)&&!/(?:rumou?r|thought|assumes?|says?|believes?|claim|guesses?|think|suspect|pretend|mistake|unlikely|isn.t|wasn.t|\bnot\b)/i.test(s))
   if(!proof)continue
   ;(g.duo.identities??=[]).push({former,name,proof:proof.slice(0,240),round:g.duo.round})
   break
  }
 }
}
export function remembered(g,query){
 const words=new Set(norm(query).split(' ').filter(x=>x.length>3&&!['what','this','that','their','with','they','from','seat1','seat2'].includes(x)))
 const mentions=text=>new Set(norm(text).split(' ').filter(k=>words.has(k))).size
 return g.log.filter(x=>(x.kind==='story'||x.kind==='aside'&&x.who!=='Qwen')&&!g.duo.amendments?.some(c=>c.entry===x.id))
  .slice(0,-1).map(r=>{
   const best=r.text.split(/(?<=[.?!])\s+|\n/).map(text=>({text,score:mentions(text)})).sort((a,b)=>b.score-a.score)[0]
   return {entry:r.id,who:r.who,quote:best.text.slice(0,240),score:best.score}
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||b.entry-a.entry).slice(0,3)
}
// Catch paraphrases which recycle most of a previous scene, even after a new opening.
export function recycled(story,prior){
 if(typeof story!=='string'||!prior||story.length<110)return false
 const chunks=s=>{const a=norm(s).split(' ');return new Set(a.slice(4).map((_,i)=>a.slice(i,i+5).join(' ')))}
 const draft=chunks(story),before=chunks(prior)
 return draft.size>12&&[...draft].filter(x=>before.has(x)).length/draft.size>.6
}
