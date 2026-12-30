import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {existsSync,readdirSync,readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {atomic} from './atomic136.mjs'
import {catalogue,withShelf} from './custom136.mjs'
import {loadCampaign,view} from './campaign.mjs'
import {adventures,publicAdventure} from './adventures.mjs'
import {seats,check} from './game.mjs'

const hash=data=>createHash('sha256').update(data).digest('hex')
const names=dir=>existsSync(dir)?readdirSync(dir):[]
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const valid=id=>typeof id==='string'&&/^(original|[a-f0-9-]{36})$/.test(id)
const pointKey=k=>typeof k==='string'&&/^(auto-[0-9]{2}|pin-[a-f0-9-]{36})\.json$/.test(k)
const limit=96*1024*1024
const format='dustwave-pair-v1'
const digestJob=g=>hash(JSON.stringify([g.table.id,g.duo.id,g.duo.job]))
// Use a typed list of gameplay records. No paths, device approvals, API keys,
// web push subscriptions or arbitrary contents of private/ enter a backup.
export function exportPair(room,game){
 const {dir,data:{title,profiles,defaults}}=room
 const live=join(dir,'campaign.json'),current=existsSync(live)?read(live):game
 const archives=[],points=[]
 const folder=join(dir,'tables')
 for(const name of names(folder)){
  if(!name.endsWith('.json')||!valid(name.slice(0,-5)))continue
  const g=read(join(folder,name))
  check(name===g.table.id+'.json','Archive ID mismatch.')
  if(g.table.id!==current.table.id)archives.push(g)
 }
 for(const id of names(join(dir,'restore')).filter(valid)){
  const path=join(dir,'restore',id)
  for(const key of names(path).filter(pointKey)){
   const point=read(join(path,key))
   check(point.game.table.id===id,'Restore point ID mismatch.')
   points.push({key,point})
  }
 }
 const file=join(dir,'private','gm-progress.json')
 const progress=current.duo.job&&existsSync(file)?read(file):null
 const content=Buffer.from(JSON.stringify({title,profiles,defaults,current,archives,points,library:room.shelf.items,
  progress:progress?.key===digestJob(current)?progress:null,created:Date.now()}))
 check(content.length<=limit,'Table exceeds 96 MB. Use a private volume backup.')
 const bytes=gzipSync(content,{level:3})
 check(bytes.length<=22000000,'Use a private volume backup for this large table.')
 return {format,sha256:hash(bytes),payload:bytes.toString('base64')}
}
export function inspectPair(input){
 check(input?.format===format&&typeof input.payload==='string'&&input.payload.length<=30000000,'Choose a Dustwave table backup.')
 const bytes=Buffer.from(input.payload,'base64')
 check(hash(bytes)===input.sha256,'Backup checksum mismatch. Download a fresh copy.')
 let data
 try{data=JSON.parse(gunzipSync(bytes,{maxOutputLength:limit}))}catch{throw Error('Unreadable or oversized table backup.')}
 const {title,current,archives,points,library,progress,created}=data
 check(typeof title==='string'&&Number.isSafeInteger(created)&&Array.isArray(archives)&&Array.isArray(points),'Invalid backup header.')
 const books=catalogue(library),ids=new Set(),keys=new Set()
 withShelf(books,()=>{
  function validate(g,active){
   check(valid(g?.table?.id)&&typeof g.table.name==='string'&&g.duo?.id&&Number.isInteger(g.duo.round)&&Array.isArray(g.log)&&seats.every(k=>g.players?.[k]),'Invalid campaign record.')
   const a=g.table.adventure
   if(a){
    check(books.stories.has(a.id)||adventures.some(x=>x.id===a.id),'This backup requires an adventure missing on this host.')
    publicAdventure(g)
   }
   if(active){
    check(!ids.has(g.table.id),'Duplicate campaign ID.')
    ids.add(g.table.id)
    const copy=loadCampaign(structuredClone(g))
    for(const k of seats)view(copy,k)
   }
  }
  for(const g of [current,...archives])validate(g,true)
  for(const {key,point} of points){
   check(pointKey(key)&&point?.game&&valid(point.id),'Invalid restore point.')
   validate(point.game,false)
   const k=point.game.table.id+'/'+key
   check(!keys.has(k),'Duplicate restore point.')
   keys.add(k)
  }
 })
 if(progress)check(current.duo.job&&progress.key===digestJob(current)&&Array.isArray(progress.steps)&&Array.isArray(progress.completed),'GM checkpoint does not match the saved turn.')
 return {data,preview:{title,created,name:current.table.name,round:current.duo.round,retry:!!current.duo.job,campaigns:ids.size,points:points.length,imports:library.length}}
}
// The caller owns a new staging directory. The directory becomes visible
// only after every validated record has been written successfully.
export function writePair(dir,{current,archives,points,library,progress}){
 const write=(folders,file,value)=>{
  const path=join(dir,...folders)
  mkdirSync(path,{recursive:true,mode:0o700})
  atomic(join(path,file),value)
 }
 write([],'campaign.json',current)
 if(library.length)write([],'library136.json',library)
 for(const g of archives)write(['tables'],g.table.id+'.json',g)
 for(const {key,point} of points)write(['restore',point.game.table.id],key,point)
 if(progress)write(['private'],'gm-progress.json',progress)
}
