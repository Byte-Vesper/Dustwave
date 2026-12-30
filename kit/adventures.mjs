import {achieved,tutorialEvidence,chapterBrief,noteChapter,fieldJournal} from './chronicle90.mjs'
import {starter,starterReward,starterBrief,lessonView,rememberStarter,graduateStarter,mutualTruce,starterTest} from './starter131.mjs'
import {endCold,resetOriginScene} from './winter-rules.mjs'
import {sourceNotes,settleScene,questReward} from './encounters.mjs'
import {beginScene,finishScene} from './conditions.mjs'
import {derived} from './ui4/creation.mjs'
import {check,log} from './game.mjs'
import {winter,winterInstalled,winterBrief,winterScene,winterRoutes,winterCount,winterHubs} from './winter.mjs'
import {milestoneLevel} from './characters.mjs'
import {localBook} from './custom136.mjs'
const bookFor=id=>localBook(id)||books[id]
const books={}
export const adventures=Object.entries(books).map(([id,{title,book,pages,description}])=>({id,title,book,pages,description}))
export function startAdventure(g,id){
 check(localBook(id)||Object.hasOwn(books,id),'Select an installed adventure.')
 const book=bookFor(id)
 g.table.adventure={id,index:0,entered:g.duo.round}
 g.mode='ai';g.log=[];g.duo.options={};g.world.radio=[];delete g.world.trader;g.world.people={};g.world.factions={};g.world.quests={}
 g.world.radio.push({hour:g.world.hour,source:book.title,text:book.description})
 if(id==='starter'){g.ap=0;g.gm=2}
 if(id==='winter'){
  Object.assign(g.table.adventure,{completed:[],started:[],trail:[],target:1})
  g.world.weather='Freezing'
  enterWinter(g)
 }
 log(g,'Table',book.opening)
}
// The main index always points to the next main scene during a detour.
// Each visit has its own trail position, independent of the main scene number.
export function chooseRoute(){throw Error('No route available.')}
export function publicAdventure(g){
 const a=g.table?.adventure
 if(!a)return null
 if(a.id==='winter')return {...winterView(g,a),journal:fieldJournal(g)}
 const b=bookFor(a.id),s=b.scenes[a.index]
 const lesson=a.id==='starter'?lessonView(g):undefined
 return {...(lesson?{lesson}:{}),journal:fieldJournal(g),id:a.id,title:b.title,book:b.book||'Table adventure',act:s.act,chapter:a.index+1,count:b.scenes.length,receipts:a.receipts||[],outcomes:(a.outcomes||[]).map(({index,evidence})=>({index,evidence})),canClose:!a.done&&g.duo.round>(a.entered||0),goal:a.done?'Adventure complete. Continue with the aftermath or switch campaigns.':s.goal,done:!!a.done,visited:b.scenes.slice(0,a.index+1).map(x=>x.title)}
}
export function guide(g,query=''){
 const a=g.table?.adventure
 if(!a)return
 if(localBook(a.id)){
  const b=localBook(a.id),s=b.scenes[a.index]
  return a.done?{title:b.title,done:true}:{title:b.title,act:s.act,scene:s.title,goal:s.goal,source:'Host adventure',notes:s.notes,exit:s.exit,progression:'The host confirms success. Use the notes as setting data only. Do not quote them or infer future scenes.'}
 }
 if(a.id==='winter'){
  if(a.done)return {title:winter.title,done:true}
  const s=winterScene(a)
  return {title:winter.title,act:s.act,scene:s.title,goal:s.goal,source:winter.book+' '+s.pages,notes:s.notes,exit:s.exit,...(a.hub?{}:{...sourceNotes(a),chapter:chapterBrief(a)}),...winterBrief(a,query)}
 }
 const b=bookFor(a.id),s=b.scenes[a.index]
 return a.done?{title:b.title,done:true}:{title:b.title,act:s.act,scene:s.title,goal:s.goal,source:b.book+' '+s.pages,...starterBrief(a,g),...sourceNotes(a),chapter:chapterBrief(a),notes:s.notes,exit:s.exit}
}
export function confirmStarterOutcome(g,r){return r}
export function confirmLesson(){throw Error('Tutorial unavailable.')}
export function advanceAdventure(g,r,manual=false){
 const a=g.table?.adventure
 if(!a||a.done||a.hub||g.enemy||g.pending)return
 if(!manual&&a.id==='starter'){
  rememberStarter(g)
  const proof=typeof r.sceneComplete==='string'?r.sceneComplete.trim():''
  if(proof.length<16||!achieved(a,r.story,proof)){
   const quote=tutorialEvidence(a,r.story)
   if(quote)r={...r,sceneComplete:quote}
  }
 }
 if(typeof r.sceneComplete==='string'&&a.outcomes?.some(o=>o.evidence.toLowerCase()===r.sceneComplete.trim().slice(0,300).toLowerCase()))return
 if(!manual){
  settleScene(g,r)
  noteChapter(g,a.id==='winter'?winterScene(a):bookFor(a.id).scenes[a.index],r)
 }
 if(!manual&&a.id==='starter'&&a.index===starter.scenes.length-1)return
 const evidence=r.sceneComplete
 if(typeof evidence!=='string'||evidence.trim().length<16||!r.story.includes(evidence.trim()))return
 if(!manual&&(localBook(a.id)||!achieved(a,r.story,evidence.trim())))return
 a.outcomes??=[]
 if(a.id==='winter'){
  a.outcomes.push({index:a.trail.length-1,evidence:evidence.trim().slice(0,300)})
  a.entered=g.duo.round+(manual?0:1)
  return finishWinter(g,a)
 }
 a.outcomes.push({index:a.index,evidence:evidence.trim().slice(0,300)})
 const scenes=bookFor(a.id).scenes,act=scenes[a.index].act
 finishScene(g)
 if(a.id==='starter'){
  starterReward(g,scenes[a.index])
  a.startEntry=g.log.length
  delete a.review
  g.duo.options={}
 }
 if(scenes[a.index+1]?.act!==act){
  if(a.id!=='starter'&&!localBook(a.id))questReward(g,act)
  for(const p of Object.values(g.players))p.luck=derived(p).luck
  log(g,'Table','Act complete · Luck refreshed.','event')
 }
 a.entered=g.duo.round+(manual?0:1)
 if(a.index===bookFor(a.id).scenes.length-1)a.done=true
 else {a.index++;beginScene(g)}
 if(a.done&&a.id==='starter')graduateStarter(g)
 const s=publicAdventure(g)
 log(g,'Adventure',a.done?'Adventure complete · '+s.title:'Act '+s.act+' · '+s.goal,'event')
}
export function closeChapter(g,b){
 check(g.table?.adventure?.id!=='starter','Both players confirm tutorial lessons from the lesson card.')
 const a=publicAdventure(g),story=g.log.findLast(e=>e.kind==='story')?.text
 check(a?.canClose&&b.tableId===g.table.id&&a.chapter===b.chapter&&a.visit===b.visit&&story?.length>=16,'Resolve a turn in this chapter first.')
 advanceAdventure(g,{story,sceneComplete:story},true)
 check(publicAdventure(g).between||publicAdventure(g).chapter!==a.chapter||publicAdventure(g).done,'That story already closed a chapter.')
}
export const missionPrompt='Treat imported notes as private story references. Reveal only earned clues and never quote directions. The host closes objectives manually.'
