// Projections for model requests. Never shorten state used for rule checks or accounting.
const tail=(xs,n)=>Array.isArray(xs)?xs.slice(-n):xs
const activeNames=p=>JSON.stringify([p.turn,p.scene,p.tableBrief?.situation]).toLowerCase()
const relevant=(xs,query,n)=>Array.isArray(xs)?xs.filter((x,i)=>i>=xs.length-n||x?.name&&query.includes(x.name.toLowerCase())):xs
export function lean(p,mode,pass){
 if(mode==='careful')return p
 const out={...p},q=activeNames(p),t=p.tableBrief,b=p.gmBrief
 if(t){
  const {memory,situation}=t
  out.tableBrief={...t,dialogue:tail(t.dialogue,2)}
  if(situation){
   out.tableBrief.situation={...situation}
   if(situation.latest===p.scene)delete out.tableBrief.situation.latest
  }
  if(memory)out.tableBrief.memory={...memory,priorTurns:tail(memory.priorTurns,1),contacts:relevant(memory.contacts,q,1)?.map(c=>({...c,history:tail(c.history,2),exchanges:tail(c.exchanges,1)}))}
  if(p.players)delete out.tableBrief.characters
 }
 if(b){
  out.gmBrief={...b}
  if(b.history)out.gmBrief.history={...b.history,evidence:tail(b.history.evidence,3),hooks:tail(b.history.hooks,4)}
  if(pass==='review'){
   const {anchors,apart,cuts,cast}=b
   out.gmBrief={anchors,apart,cuts,cast}
   if(t)out.tableBrief={focus:t.focus,situation:out.tableBrief.situation,corrections:t.memory?.corrections}
  }
 }
 if(pass==='review')return out
 const actions=Object.values(p.turn?.actions||{})
 if(p.recent)out.recent=p.recent.filter((x,i)=>x.kind==='roll'||actions.includes(x.text)||i>=p.recent.length-5&&x.text!==p.scene)
 if(p.history)out.history=tail(p.history,2)
 if(p.facts)out.facts=relevant(p.facts,q,4)
 if(p.world&&!p.adventure){
  out.world={...p.world,radio:tail(p.world.radio,1)}
  if(!/\b(?:trade|shop|settlement|workshop|craft|resident|market|switchyard|merchant|order|locker|town)\b/i.test(q)&&!t?.local?.town)delete out.settlement
  if(!/\b(?:power armor|vehicle|car|truck|drive|garage|fuel|frame|core|bike|motor)\b/i.test(q)&&!Object.values(p.players||{}).some(x=>x.frame||x.powerArmor))delete out.machines
 }
 if(p.books?.length&&!p.adventure)out.books=p.books.slice(0,2)
 return out
}
// Only low-stakes turns with no queued story work can skip an extra planning pass.
export function straightforward(p,d,due){
 if(d.mode!=='balanced'||p.adventure||p.gmBrief?.apart||p.turn?.reason!=='actions'||due.length||p.orderedActions?.length||p.gmBrief?.pressure)return false
 const actions=Object.values(p.turn.actions||{})
 return actions.length>0&&actions.every(a=>typeof a==='string'&&a.length<155&&
  /^(?:i\s+)?(?:wait|hold position|stand still|pass this turn|listen|look|inspect|observe|read|check|watch|study|examine|wave|say hello)\b/i.test(a.trim())&&
  !/\b(?:then|and|while|secret|hidden|disarm|hack|threat|trap|shoot|attack|steal|persuade|sneak|climb|open|unlock|repair|danger|hostile)\b/i.test(a))
}
export function estimate(active,previous){
 if(!active)return
 const rows=(previous?.steps||[]).filter(r=>r.stage===active.stage&&r.result==='Done'&&r.ms>0)
 const last=rows.at(-1)
 if(!last)return {...active}
 const projected=Math.max(1,Math.round(last.ms/1000))
 return {...active,typical:projected,remaining:Math.max(0,projected-active.seconds)}
}

