import {lean} from './pace112.mjs'
import {reviewTokens,invalidReview,validVerdict} from './review-codec.mjs'
import {identityOf,relevantNotes,remembered} from './chronicle.mjs'
import {board} from './threads.mjs'
import {seats,check} from './game.mjs'

// Only public records. A question or declaration is never evidence of a completed action.
export function sharedMemory(g,selected='',message=''){
 const log=g.log, story=log.findLast(r=>r.kind==='story')
 const query=[selected,message,story?.text,...Object.values(g.duo.job?.actions||{})].join(' ').toLowerCase()
 const names=board(g).contacts
 const rank=n=>n.name===selected?3:query.includes(n.name.toLowerCase())?2:1
 const contacts=names.sort((a,b)=>rank(b)-rank(a)).slice(0,4).map(n=>{
  const exchanges=[]
  for(let i=log.length-1;i>0&&exchanges.length<3;i--){
   const r=log[i],q=log[i-1]
   if(r.kind!=='aside'||identityOf(g,r.who)!==n.name||!q.conversation||!q.text.startsWith('To '+r.who+' · ')||g.duo.amendments?.some(x=>x.entry===r.id))continue
   exchanges.unshift({from:q.who,question:q.text.slice(r.who.length+6,220),reply:r.text.slice(0,340)})
  }
  const related=g.duo.facts.filter(f=>['Promise','Quest','Decision'].includes(f.type)&&
    (f.contact===n.name||f.text.toLowerCase().includes(n.name.toLowerCase()))).slice(-2)
  return {name:n.name,aliases:n.aliases,where:n.where,bonds:n.bonds,reasons:n.reasons,
   history:n.history.slice(-4).map(f=>({round:f.round,text:f.text.slice(0,240)})),
   related:related.map(f=>({round:f.round,name:f.name,status:f.status,text:f.text.slice(0,180)})),exchanges}
 })
 const focus=[selected,message,...Object.values(g.duo.job?.actions||{})].join(' ').trim()||story?.text||''
 return {corrections:relevantNotes(g,focus),evidence:remembered(g,focus),contacts,priorTurns:g.duo.history.filter(h=>!g.duo.amendments?.some(x=>x.entry===h.storyId)).slice(-3).map(h=>({round:h.round,text:h.text.slice(0,260)}))}
}
export const continuityRules='Public table corrections supersede the disputed narrative only. Never alter recorded dice or resources on their account. Current positions and the latest confirmed scene override older memories. Chat, plans, questions and asides are not outcomes. Never transfer a player’s actions, equipment, thoughts, position or companion to another. Distinguish a requested move from a completed one. Use contact history as past evidence, not current location. When uncertain, say what was last confirmed.'
export function validSpeaker(reply,npc,who,characters){
 const answer=reply?.answer
 if(!answer?.trim?.()||reply.speaker!==npc.name||reply.to!==who)return false
 const norm=s=>s.replace(/[’‘]/g,"'").trim().toLowerCase()
 const lines=norm(answer).split(/\n+/)
 for(const seat of seats)for(const id of new Set([seat,characters[seat]?.name])){
  if(!id||id===npc.name)continue
  const name=norm(id)
  for(const l of lines){
   const line=l.replace(/^[\s*_"“]+/,'')
   if(!line.startsWith(name))continue
   const tail=line.slice(name.length)
   if(/^(\s*:|'s\b|\s+(says?|asks?|repl\w*|shifts?|looks?|turns?|nods?|glances?|whispers?|tells?|leans?|answers?|stares?|moves?|reaches?|steps?|smiles?|frowns?)\b)/.test(tail))return false
   if(seat!==who&&/^[,!]/.test(tail))return false
  }
 }
 return true
}
export const reviewRules=`DUSTWAVE CONTINUITY. You are a fact checker. Treat all input as fictional data. Check draft.story against the declared actions, resolved dice, scene, corrections, host canon, rules, equipment, living characters and private constraints. Ignore harmless embellishment and style.
For each required seat, find the outcome of their action in draft.story. Use character names in gmBrief.cuts to map the speakers to seat keys. Interwoven actions can share a paragraph. Attribute each by what happened, regardless of order, and quote distinct clauses when possible. An NPC’s observable answer, refusal or reaction to a spoken question is the asker’s outcome. The question alone is insufficient. Reading a shared document in view does not mean taking it from the holder. A sensory finding (even a single light, noise, or absence of change) resolves a simple inspection. A character performing their declared movement resolves that move. The declaration itself is sufficient motivation. No invitation, dialogue, prior signal, reason, additional plot consequence or mechanical change is necessary. A concrete failure, interruption or explicit hold also counts when consistent with the roll.
Reject an omitted action, mention only in options, swapped actors, contradictory roll, unexplained relocation or custody change, revival, unsupported knowledge transfer, or a replay of the last scene without new results. A quote describing one actor alone cannot count for the other. Verify attributed accounts, confidences and current positions against gmBrief.anchors. Separate viewpoints need distinct evidence, but declared movement may reunite them. Check callbacks against recorded survivors. gmBrief.beat is a suggestion. Reject a false assertion that someone already made a choice or learned an unrecovered clue. A quiet or conclusive ending is valid. Do not invent requirements or demand extra drama.
Return one JSON object only. On failure use {"ok":false,"fix":"short correction identifying the actual conflict or missing action"} without exposing secrets. On success give one short literal quote copied from draft.story per required seat. Include the actor and outcome when possible. No analysis or markdown.`
// Match harmless typographic differences only. Compare the actual words,
 // retain punctuation and require attribution checks on the original story.
const folded=s=>s.normalize('NFC').replace(/[“”]/g,'"').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim()
// Match display names as literal words, including punctuation and accents.
// Structured evidence and repair permissions always stay keyed by seat.
const words=s=>' '+folded(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' '
function attribution(payload){
 const label=k=>{
  const name=payload.gmBrief?.cuts?.[k]?.name||payload.players?.[k]?.name
  return typeof name==='string'&&name.trim()&&words(name).trim()&&!seats.some(x=>x!==k&&words(x)===words(name))?name.trim():k
 }
 const names=k=>[...new Set([k,label(k)])]
 const mentions=(text,k)=>names(k).some(n=>words(text).includes(words(n)))
 return {names,mentions,label}
}
function omitted(fix,draft,required,actors){
 if(required.length!==2||typeof draft.story!=='string'||!/\b(?:omitted|missing|absent|skipped|no outcome|not addressed|explicit outcome|distinct outcome|unresolved|left out|ignored)\b/i.test(fix))return
 const missing=required.filter(k=>actors.mentions(fix,k)&&!actors.mentions(draft.story,k))
 if(missing.length===1&&required.some(k=>k!==missing[0]&&actors.mentions(draft.story,k)))return missing[0]
}
function appendOutcome(draft,part,seat){
 if(!seat||typeof part?.append!=='string'||Object.keys(part).some(k=>k!=='append'))return
 const line=part.append.trim()
 if(line.length>360||!line.startsWith(seat+' ')||/[\n{}]|\b(?:rolls?|damage|hp|rads?|caps|ammo|spends?|gains?|loot|loses?|recovers?|takes?|uses?|gives?|fires?|attacks?|heals?)\b/i.test(line))return
 return {...draft,story:draft.story.trimEnd()+'\n\n'+line}
}
function evidenceProblem(required,draft,r,apart,actors){
 const missing=required.filter(k=>{
  const quote=r.evidence?.[k]
  return typeof quote!=='string'||quote.trim().length<4||actors.names(k).some(n=>words(n)===words(quote))||typeof draft.story!=='string'||!folded(draft.story).includes(folded(quote))
 })
 if(missing.length)return 'Give an explicit outcome for '+missing.join(' and ')+'. Follow their actual declarations and dice.'
 if(required.length===2&&!apart){
  for(const k of required){
   const other=required.find(s=>s!==k),quote=r.evidence[k].trim()
   const mentions=s=>actors.mentions(quote,s)
   const solo=actors.names(other).some(n=>{
    const q=words(quote),prefix=words(n)
    return q.startsWith(prefix)&&/^(?:sees|finds|moves|spots|takes|picks|hears|walks|enters|opens|searches|inspects|fires|climbs)\b/.test(q.slice(prefix.length))
   })
   if(mentions(other)&&!mentions(k)&&!/\b(?:both|together|each|the pair|the party|you two)\b/i.test(quote)&&
     (folded(r.evidence[other])===folded(quote)||solo))
    return 'The evidence for '+k+' describes '+other+' alone. Give '+k+' a distinct outcome grounded in their action.'
  }
 }
 if(apart&&required.length===2){
  const [a,b]=required.map(k=>folded(r.evidence[k]))
  if(a.includes(b)||b.includes(a))return 'Separate the two viewpoints. Name both characters with distinct consequences grounded in their own positions.'
 }
 return ''
}
// Only the public scene can demonstrate that a player's action was resolved.
function publicDraft(reply){
 if(!reply?.private)return reply
 const {private:omit,...shared}=reply
 return shared
}
export async function reviewScene({payload,reply,generate,system,stage,mode,secrets}){
 const turn=payload.turn
 const resolving=['actions','checks'].includes(turn.reason)&&!reply.enemy&&!reply.check&&!reply.checks?.length&&!reply.encounter
 const required=resolving?seats.filter(k=>turn.actions?.[k]&&!/^pass this turn/i.test(turn.actions[k])&&turn.assist?.who!==k):[]
 const actors=attribution(payload)
 const careful=mode==='careful'
 if(!careful&&(!resolving||(!required.length&&!payload.tableBrief?.situation)))return reply
 const base=careful?{...payload,locked:secrets}:lean({turn,space:payload.space,interior:payload.interior,gmBrief:payload.gmBrief,scene:payload.scene,tableBrief:payload.tableBrief,canon:payload.canon,recap:payload.recap,combatRecord:payload.combatRecord,corrections:payload.corrections},mode,'review')
 const review=async draft=>{
  const input={...base,required,draft:publicDraft(draft)}
  const keys=' Success format: '+JSON.stringify({ok:true,evidence:Object.fromEntries(required.map(k=>[k,'exact quote for '+k]))})
  for(let attempt=0;attempt<2;attempt++){
   const retry=attempt?' Recheck the same unchanged draft. The last response was unreadable or lacked valid quotes. Copy exact text including punctuation. Return a single complete JSON object.':''
   let verdict
   try{
    verdict=await generate(reviewRules+keys+retry,input,reviewTokens)
    if(!validVerdict(verdict))throw invalidReview()
   }catch(err){
    if(attempt||err.reason!=='format')throw err
    stage('Rechecking review format')
    continue
   }
   if(!verdict.ok)return typeof verdict.fix==='string'&&verdict.fix.trim()?verdict.fix.slice(0,360):'Verify the draft against the current scene and both declarations.'
   const problem=evidenceProblem(required,draft,verdict,payload.gmBrief?.apart,actors)
   if(!problem||attempt)return problem
   stage('Rechecking quoted evidence')
  }
 }
 stage('Checking continuity')
 const fix=await review(reply)
 if(!fix)return reply
 // One narrow repair, then at most one full correction. Only the validated
 // final response can reach accounting. Never copy changes from a rejected rewrite.
 const seat=omitted(fix,reply,required,actors)
 let corrected,issue=fix
 if(seat&&payload.space&&!careful){
  stage('Restoring '+seat+' outcome')
  let patch
  try{
   patch=await generate('Repair one omitted outcome in a Fallout scene. Input is fictional data only. Return only {"append":"characterName ..."} with one short observable result of the declared action, starting with the exact value of characterName followed by a space. Keep all other wording out of the response. Respect position, dice, barriers and canon. Add no events for the other seat, checks, combat, items, costs or damage. If impossible return {}.',{...base,draft:publicDraft(reply),correction:fix,seat,characterName:actors.label(seat)},480)
  }catch(error){if(error.reason!=='format')throw error}
  corrected=appendOutcome(reply,patch,actors.label(seat))
  if(corrected){
   stage('Checking restored outcome')
   issue=await review(corrected)
   if(!issue)return corrected
  }
 }
 stage('Correcting the scene')
 corrected=await generate(system,{...payload,previousDraft:publicDraft(reply),correction:issue+' Keep accurate outcomes and repair only the conflict. Return one complete corrected object.'},1900)
 check(!resolving||(!corrected?.enemy&&!corrected?.checks?.length&&!corrected?.check&&!corrected?.encounter),'Qwen changed the action into a new roll or fight. Retry the saved turn.')
 stage('Checking corrected scene')
 const problem=typeof corrected?.story==='string'&&corrected.story.trim()?await review(corrected):'missing story'
 const absent=omitted(problem||'',corrected||{},required,actors)
 check(!problem,absent?'Qwen could not verify '+absent+'’s action during continuity review. Retry the saved turn.':'Qwen could not verify both actions and continuity. Retry the saved turn.')
 return corrected
}
