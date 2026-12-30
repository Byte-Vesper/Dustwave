// Import records belong to a player pair. Bind them to the whole asynchronous
// request, including generation and review, without putting secrets on a save.
import {AsyncLocalStorage} from 'node:async_hooks'
import {randomUUID} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {atomic} from './atomic136.mjs'
function check(value,message){if(!value)throw Error(message)}

const context=new AsyncLocalStorage()
export const withShelf=(s,fn)=>context.run(s,fn)
export const shelf=()=>context.getStore()||empty
export const localBook=id=>shelf().stories.get(id)
const clean=(s,label,max)=>{
 check(typeof s==='string'&&s.trim()&&s.trim().length<=max,'Enter '+label+' (up to '+max+' characters).')
 return s.trim()
}
const key=s=>s.normalize('NFKC').toLowerCase()
function record(input,id){
 check(/^local-[a-f0-9-]{36}$/.test(id),'Invalid library ID.')
 const {kind}=input,title=clean(input.title,'a title',60)
 if(kind==='rules'){
  const pages=Array.isArray(input.pages)?input.pages:typeof input.text==='string'?input.text.split('\f'):[]
  check(pages.length&&pages.length<=2000&&pages.every(p=>typeof p==='string')&&pages.some(p=>p.trim()),'Choose a text rulebook with readable pages.')
  const text=pages.map(p=>p.replace(/\s+/g,' ').trim())
  check(text.join('').length<=3500000,'Split large rulebooks into sections under 3.5 million characters.')
  return {id,kind,title,pages:text}
 }
 check(kind==='adventure','Choose a rulebook or adventure.')
 const opening=clean(input.opening,'a player introduction',1300)
 const description=clean(input.description||opening.slice(0,180),'a public description',260)
 const rows=input.scenes??[{title,goal:input.goal,notes:input.text}]
 check(Array.isArray(rows)&&rows.length&&rows.length<=80,'Include between 1 and 80 scenes.')
 const scenes=rows.map((s,i)=>{
  const goal=clean(s.goal,'a public objective for scene '+(i+1),300)
  return {act:1,title:clean(s.title,'a scene title',75),goal,notes:clean(s.notes,'private GM notes for scene '+(i+1),8000),exit:clean(s.exit||'Have the host verify that the stated objective has been reached.','a resolution condition',350)}
 })
 return {id,kind,title,opening,description,scenes}
}
export function catalogue(records){
 check(Array.isArray(records)&&records.length<=50&&Buffer.byteLength(JSON.stringify(records))<=16000000,'This table can hold 50 imports or 16 MB of text.')
 const items=[],pages=[],stories=new Map(),names=new Set(),ids=new Set(),menu=[]
 for(const entry of records){
  const v=record(entry,entry.id)
  check(!names.has(key(v.title))&&!ids.has(v.id),'This table already has that title. Choose another title.')
  items.push(v);names.add(key(v.title));ids.add(v.id)
  if(v.kind==='rules'){
   v.pages.forEach((text,i)=>{if(text)pages.push({book:v.title,page:i+1,pdf:i+1,text})})
  }else{
   stories.set(v.id,v)
   menu.push({id:v.id,title:v.title,description:v.description,book:'Table adventure',pages:'',chapters:v.scenes.length})
  }
 }
 return {items,pages,stories,menu,summary:items.map(v=>({id:v.id,kind:v.kind,title:v.title,count:(v.pages||v.scenes).length}))}
}
const empty=catalogue([])
export function loadShelf(root){
 const file=join(root,'library136.json')
 return catalogue(existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[])
}
export function changeShelf(room,b){
 const old=room.shelf.items
 // Never strand an archived campaign or a restore point without its scenes.
 if(b.op==='remove')check(old.some(v=>v.id===b.id&&v.kind==='rules'),'Only imported rulebooks can be removed.')
 const next=catalogue(b.op==='remove'?old.filter(v=>v.id!==b.id):[...old,record(b.item,'local-'+randomUUID())])
 atomic(join(room.dir,'library136.json'),next.items)
 room.shelf=next
 return next.summary
}
// Suppress accidental verbatim copies of private directions in public output.
export function copiedBrief(a,reply){
 const scene=localBook(a?.id)?.scenes[a.index]
 if(!scene||a.done)return false
 const content=JSON.stringify(reply).toLowerCase().replace(/\s+/g,' ')
 return [scene.notes,scene.exit].some(t=>t!==scene.goal&&t.trim().length>=16&&content.includes(t.toLowerCase().replace(/\s+/g,' ')))
}
