import {loadShelf} from './custom136.mjs'
import {writePair} from './backup136.mjs'
import {randomUUID} from 'node:crypto'
import {readFileSync,existsSync,mkdirSync,renameSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {atomic,initTable} from './vault.mjs'
import {seats,fresh,check} from './game.mjs'
import {loadCampaign} from './campaign.mjs'
import {director} from './director.mjs'
import {adventures,startAdventure} from './adventures.mjs'
import {starterPair} from './starter131.mjs'
import {symbols,options,baseRules,preferences} from './ui5/table-options.mjs'

const legacy={id:'',title:'Home table',profiles:seats.map(name=>({name,avatar:'initial',font:'normal',motion:'normal'})),defaults:baseRules}
const slug=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const config='players135.json'
const clean=(name,limit=24)=>{
 check(typeof name==='string','Enter a name.')
 name=name.normalize('NFC').trim().replace(/ +/g,' ')
 check(name.length<=limit&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._’'-]*$/u.test(name),'Use a name with letters, numbers and spaces, up to '+limit+' characters.')
 return name
}
const lower=s=>s.normalize('NFKC').toLowerCase()
function pair(names){
 check(lower(names[0])!==lower(names[1]),'Use different names for the two players.')
 for(const [i,n] of names.entries())check(!new RegExp('\\b'+seats[1-i]+'\\b','i').test(n)&&!['qwen','table','guide','gm','system'].includes(lower(n)),'Choose a different name to avoid confusing two roles.')
 return names
}
function pick(allowed,value){
 check(typeof value==='string'&&Object.hasOwn(allowed,value),'Choose one of the listed settings.')
 return value
}
function profile(p={}){
 return {name:clean(p.name),avatar:pick(symbols,p.avatar??'initial'),font:pick(preferences.font,p.font??'normal'),motion:pick(preferences.motion,p.motion??'normal')}
}
export function validateRules(values){
 check(values&&typeof values==='object','Choose table settings.')
 return Object.fromEntries(Object.keys(options).map(k=>[k,pick(options[k],values[k]??baseRules[k])]))
}
export function rulesFor(g){
 return {...baseRules,...g.table.rules135,mode:director(g).mode,pace:director(g).pace}
}
export function applyRules(g,input){
 const {pace,mode,...rules}=validateRules(input)
 Object.assign(director(g),{pace,mode})
 g.table.rules135=rules
}
export function characters(input,profiles){
 check(input==null||Array.isArray(input)&&input.length===2,'Enter both character names.')
 return pair(profiles.map((p,i)=>input?.[i]?clean(input[i],30):p.name))
}
export function assign(g,names){
 for(const [i,key] of seats.entries())g.players[key].name=names[i]
 if(g.table.adventure?.id==='starter'&&g.log.length===1)g.log[0].text=g.log[0].text.replace('Seat1 and Seat2,',()=>names.join(' and ')+',')
}
// No directory is ever selected by a name or by a campaign identifier.
export function directory(root){
 const folder=join(root,'pairs')
 const index=new Map()
 function add(id,dir){
  const file=join(dir,config)
  const data=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):!id?structuredClone(legacy):null
  check(data&&data.id===id,'Table identity does not match its folder.')
  const save=patch=>{
   const next={...data,...patch}
   atomic(file,next)
   Object.assign(data,patch)
  }
  const table={dir,data,shelf:loadShelf(dir),
   update(seat,values){
    const list=data.profiles.map((old,i)=>seats[i]===seat?profile({...old,...values}):old)
    pair(list.map(p=>p.name))
    save({profiles:list})
   },
   configure(title,defaults){
    const name=unique(title,id)
    save({title:name,defaults:validateRules(defaults)})
   },
   view(who,admin){
    return {id,title:data.title,profiles:data.profiles.map(({name,avatar,font,motion},i)=>({
     name,avatar,...(admin||who===seats[i]?{font,motion}:{})
    })),...(admin?{defaults:data.defaults}:{})}
   }
  }
  index.set(id,table)
  return table
 }
 function unique(title,id){
  const name=clean(title,40)
  check(![...index.values()].some(({data})=>data.id!==id&&lower(data.title)===lower(name)),'That table name is taken.')
  return name
 }
 add('',root)
 if(existsSync(folder))for(const entry of readdirSync(folder,{withFileTypes:true})){
  if(entry.isDirectory()&&slug.test(entry.name))add(entry.name,join(folder,entry.name))
 }
 return {
  get(id){check(index.has(id),'Unknown table. Check your table link.');return index.get(id)},
  list(){return [...index.values()].map(({data})=>({id:data.id,title:data.title,names:data.profiles.map(p=>p.name)}))},
  prepareRestore(data){
   check(Array.isArray(data.profiles)&&data.profiles.length===2,'Invalid player profiles.')
   const profiles=data.profiles.map(profile)
   pair(profiles.map(p=>p.name))
   return {profiles,defaults:validateRules(data.defaults)}
  },
  restore(data,title){
   title=unique(title)
   const id=randomUUID(),settings=this.prepareRestore(data)
   const dir=join(folder,id),pending=join(folder,'.building-'+id)
   writePair(pending,data)
   atomic(join(pending,config),{id,title,...settings})
   renameSync(pending,dir)
   add(id,dir)
   return {id,title}
  },
  create(b,first=false,preview=false){
   check(Array.isArray(b.profiles)&&b.profiles.length===2,'Choose two players.')
   const profiles=b.profiles.map(profile)
   pair(profiles.map(p=>p.name))
   const id=first?'':randomUUID(),title=unique(b.title,id),defaults=validateRules(b.rules??{})
   const chosen=adventures.find(a=>a.id===b.adventure)
   check(chosen||b.adventure==='dead-air','Select a starting campaign.')
   const g=initTable(loadCampaign(fresh()))
   g.table={id:randomUUID(),name:chosen?.title||'Dead Air',updated:Date.now()}
   if(chosen?.id==='starter')starterPair(g,[],b.builds)
   if(chosen)startAdventure(g,chosen.id)
   assign(g,characters(b.characters,profiles))
   applyRules(g,defaults)
   if(preview)return
   if(first){
    const home=index.get(''),live=join(root,'campaign.json')
    check(!existsSync(live),'This host already has a campaign.')
    const next={id,title,profiles,defaults}
    atomic(join(root,config),next)
    atomic(live,g)
    Object.assign(home.data,next)
    return g
   }
   const dir=join(folder,id),pending=join(folder,'.building-'+id)
   mkdirSync(pending,{recursive:true,mode:0o700})
   atomic(join(pending,'campaign.json'),g)
   atomic(join(pending,config),{id,title,profiles,defaults})
   renameSync(pending,dir)
   add(id,dir)
   return {id,title}
  }
 }
}


// Resolve aliases only where a partner is grammatically expected by a rule.
// Chat, GM questions, ordinary observations and journal text remain literal.
export function planNames(g,who,line,profiles){
 const j=seats.indexOf(who),i=1-j,other=seats[i]
 const mine=[g.players[who].name,profiles[j].name].map(lower)
 const aliases=[g.players[other].name,profiles[i].name].filter(s=>s!==other&&!mine.includes(lower(s)))
 if(!aliases.length)return line
 const names=aliases.sort((a,b)=>b.length-a.length).map(n=>n.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&')).join('|')
 const look=new RegExp('(^|[^\\p{L}\\p{N}_])('+names+')(?=$|[^\\p{L}\\p{N}_])','giu')
 return line.replace(look,(all,before,n,offset)=>{
  const left=line.slice(0,offset+before.length)
  const right=line.slice(offset+all.length)
  const target=/\b(?:help|watch|assist|cover|boost|back|guide|behind|beside|if|once|when|while|so|with|for)\s+$/i.test(left)
  const transfer=/\b(?:hand|give|pass|offer|toss)\s+$/i.test(left)&&/^\s+(?:a|an|one|two|three|\d+|my|the)\s/i.test(right)
  const recipient=/\b(?:on|to|into)\s+$/i.test(left)&&/\b(?:give|hand|toss|pass|use|apply|administer|inject)\b/i.test(left)
  return target||transfer||recipient?before+other:all
 })
}
