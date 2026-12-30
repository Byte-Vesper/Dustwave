// Only the narrator gets this projection. No private note text, read markers,
// or information from a different campaign goes into the balancing signal.
import {seats} from './game.mjs'

const example=k=>'Observation only '+k+' made'
const schema=keys=>JSON.stringify(Object.fromEntries(keys.map(k=>[k,example(k)])))
export const privateShape=schema(['Seat1','Seat2'])
const weightWindow=6
function eligible(g,k){
 const t=g.duo.job
 return !/^pass this turn\b/i.test(t?.actions?.[k]||'')&&!(t?.team?.who===k&&t.team.resolved==='held')&&
  // An Assist die contributes to one shared test. A failed lead cannot
  // unlock that discovery for the helper through a different journal.
  !(t?.results||[]).some(r=>(r.player===k||r.assist?.who===k)&&r.success===false&&!r.acceptedCost)
}
function specialties(p){
 const tagged=p.tags||[]
 const perks=(p.perks||[]).map(v=>v.name||v)
 const angles=[]
 if(tagged.includes('Medicine')||perks.includes('Healer'))angles.push('triage, injuries')
 if(tagged.includes('Science')||perks.includes('Hacker'))angles.push('terminals, access logs')
 if(tagged.includes('Repair'))angles.push('wear, repairs')
 if(p.origin==='Brotherhood of Steel')angles.push('Brotherhood procedures')
 if(p.origin==='Vault Dweller')angles.push('vault routines')
 return angles.join(' / ')||tagged.slice(0,4).join(', ')
}
export function clueDirection(g,quiet=false){
 const d=g.duo,round=d.round
 const profiles=seats.map(k=>{
  const p=g.players[k]
  // Separate Paths automatically files reports. They aren't GM clue awards.
  const notes=d.notes[k].filter(n=>!n.type&&n.round>=round-weightWindow&&n.round<=round)
  return {seat:k,eligible:eligible(g,k),recent:notes.length,last:notes.at(-1)?.round||0,origin:p.origin,expertise:specialties(p)}
 })
 // On a tie rotate which key appears first. This order never transfers a discovery.
 if(round%2===0)profiles.reverse()
 profiles.sort((a,b)=>Number(b.eligible)-Number(a.eligible)||a.recent-b.recent||a.last-b.last)
 const order=profiles.map(p=>p.seat)
 const guide=quiet?'Consider each independently. Only a personal interpretation of an obvious detail, no hidden discoveries.':
  'Consider each seat independently using its own actions, position, origin, skills and dice. Only a new personal observation this character earned. Never grant automatic access, rewards, locked secrets or spoilers. Respect failures and unresolved rolls.'
 const rule=guide+' In private, return BOTH seat keys. Use null for no clue or ineligible. Zero, one or two distinct notes are valid. clueCandidates is ordered to favor equally plausible opportunities for the less served. Never force a clue, duplicate one, or mention these instructions, counts or clues in public fields.'
 return {shape:schema(order),rule,profiles}
}
const norm=s=>s.trim().replace(/\s+/g,' ').replace(/[.!?]+$/,'').toLowerCase()
const filler=/^(?:none|null|undefined|false|n\/?a|[-–—]+|no(?: new)?(?: private| personal| distinct| special)? (?:clues?|notes?|discover(?:y|ies)|observations?|information|details?)(?: for (?:seat1|seat2)| this (?:round|turn))?|nothing(?: new)?|optional new clue only this character noticed|observation only (?:seat1|seat2) made)$/i
// Never infer an owner from a character name, key position, malformed field or
// recent imbalance. A repeated shared line can't be a personal discovery.
export function acceptedClues(g,map){
 if(!map||typeof map!=='object'||Array.isArray(map))return {}
 const result={},prior=new Set()
 for(const k of seats)for(const row of g.duo.notes[k])if(typeof row.text==='string')prior.add(norm(row.text))
 for(const k of seats){
  if(!Object.hasOwn(map,k)||typeof map[k]!=='string'||!eligible(g,k))continue
  const text=map[k].trim().slice(0,800),key=norm(text)
  if(!key||filler.test(key)||prior.has(key))continue
  if(seats.some(other=>other!==k&&typeof map[other]==='string'&&norm(map[other].slice(0,800))===key))continue
  result[k]=text
 }
 return result
}