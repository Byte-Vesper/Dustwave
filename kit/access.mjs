import {createHash,randomBytes,randomInt} from 'node:crypto'
import {readFileSync,existsSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {seats,check} from './game.mjs'

const lifetime=365*24*60*60
const digest=value=>createHash('sha256').update(value).digest('hex')
const colors=['Amber','Cobalt','Copper','Silver','Golden','Scarlet','Indigo','Jade','Iron','Crimson','Ivory','Violet']
const badges=['Fox','Beacon','Comet','Raven','Hawk','Lantern','Coyote','Gecko','Rocket','Orchid','Falcon','Ridge','Sparrow','Lynx','Owl','Bison']
const pick=items=>items[randomInt(items.length)]
const badge=()=>pick(colors)+' '+pick(badges)+' '+randomInt(10,100)
export function accessStore(dir,port,now=Date.now){
 const file=join(dir,'phone-access.json'),cookie='dustwave_'+port
 let data=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{address:'',devices:[]}
 const pending=new Map(),lastSeen=new Map(),invitations=new Map()
 function save(address,devices){
  const next={address,devices:devices.filter(d=>d.expires>now())}
  writeFileSync(file+'.tmp',JSON.stringify(next,null,2),{mode:0o600})
  renameSync(file+'.tmp',file)
  data=next
 }
 function prune(){
  for(const [id,p] of invitations)if(p.expires<=now())invitations.delete(id)
  for(const [hash,p] of pending)if(p.expires<=now())pending.delete(hash)
 }
 function identity(req){
  const key=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)
  if(!key||!/^[-_A-Za-z0-9]{43}$/.test(key))return ''
  return digest(key)
 }
 function setCookie(req,res,value){
  res.setHeader('Set-Cookie',cookie+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(value?lifetime:0)+((req.socket.encrypted||req.trustedHTTPS)?'; Secure':''))
 }
 const summary=({id,seat,label,room})=>({id,seat,label,...(room?{room}:{})})
 function find(req){
  const hash=identity(req)
  return hash&&data.devices.find(d=>d.hash===hash&&d.expires>now())
 }
 return {
  get address(){return data.address},
  enable(address){save(address,data.devices)},
  close(){save('',[]);pending.clear();lastSeen.clear();invitations.clear()},
  find,
  pending(req){prune();const p=pending.get(identity(req));return p?summary(p):null},
  invite(room=''){
   check(data.address,'Enable phone sharing first.')
   prune()
   const key=randomBytes(32).toString('base64url')
   invitations.set(room,{hash:digest(key),expires:now()+900000})
   return key
  },
  request(req,res,seat,room='',invitation){
   check(seats.includes(seat),'Choose your player.')
   check(!find(req),'This browser is already connected. Refresh to continue.')
   prune()
   if(invitation!==undefined){
    check(seat===seats[1]&&typeof invitation==='string'&&invitations.get(room)?.hash===digest(invitation),'Invitation used, replaced or expired. Ask the host for a new link.')
    check(!pending.has(identity(req)),'Cancel the other request first.')
   }
   const prior=pending.get(identity(req))
   if(prior){check((prior.room||'')===room,'Cancel the other request first.');return summary(prior)}
   check(pending.size<8,'Too many pending requests. Try again in five minutes.')
   const key=randomBytes(32).toString('base64url')
   let label=badge()
   while([...pending.values(),...data.devices].some(p=>p.label===label))label=badge()
   const item={id:randomBytes(12).toString('hex'),seat,label,...(room?{room}:{}),expires:now()+300000}
   pending.set(digest(key),item);setCookie(req,res,key)
   if(invitation!==undefined)invitations.delete(room)
   return summary(item)
  },
  decide(id,approve){
   prune()
   const found=[...pending].find(([,p])=>p.id===id)
   check(found,'The request has expired or was cancelled.')
   const [hash,p]=found
   if(approve){
    check(data.devices.filter(d=>(d.room||'')===(p.room||'')&&d.seat===p.seat&&d.expires>now()).length<8,'Remove an older device for this player first.')
    save(data.address,[...data.devices,{...p,hash,expires:now()+lifetime*1000}])
   }
   pending.delete(hash)
  },
  revoke(id){
   check(data.devices.some(d=>d.id===id),'This device has already been removed.')
   save(data.address,data.devices.filter(d=>d.id!==id))
   lastSeen.delete(id)
  },
  leave(req,res){
   const d=find(req)
   if(d)this.revoke(d.id)
   pending.delete(identity(req));setCookie(req,res,'')
  },
  touch(d){lastSeen.set(d.id,now())},
  panel(){
   prune()
   return {address:data.address,requests:[...pending.values()].map(summary),devices:data.devices.filter(d=>d.expires>now()).map(d=>({...summary(d),online:now()-(lastSeen.get(d.id)??-Infinity)<6500}))}
  }
 }
}
