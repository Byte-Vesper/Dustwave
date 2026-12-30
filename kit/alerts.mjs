import webpush from 'web-push'
import {existsSync,readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {atomic} from './vault.mjs'
import {check} from './game.mjs'
export function alerts(root,access,deliver=webpush.sendNotification.bind(webpush)){
 mkdirSync(join(root,'private'),{recursive:true,mode:0o700})
 const file=join(root,'private','push.json')
 const data=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{keys:webpush.generateVAPIDKeys(),subscriptions:[]}
 const save=()=>atomic(file,data)
 if(!existsSync(file))save()
 function forget(id){
  const kept=data.subscriptions.filter(s=>id&&s.id!==id)
  if(kept.length!==data.subscriptions.length){data.subscriptions=kept;save()}
 }
 function subscribe(device,b){
  check(device,'Approve this phone first.')
  if(!b.enabled){forget(device.id);return}
  const {endpoint,keys}=b.subscription||{}
  check(typeof endpoint==='string'&&endpoint.length<2400,'Invalid push address.')
  const u=new URL(endpoint)
  check(u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&['web.push.apple.com','fcm.googleapis.com','updates.push.services.mozilla.com'].includes(u.hostname),'Unsupported push provider.')
  check([keys?.auth,keys?.p256dh].every(k=>typeof k==='string'&&/^[A-Za-z0-9_-]{16,160}={0,2}$/.test(k)),'Invalid push configuration.')
  data.subscriptions=data.subscriptions.filter(s=>s.id!==device.id&&s.subscription.endpoint!==endpoint)
  data.subscriptions.push({id:device.id,subscription:{endpoint,keys:{auth:keys.auth,p256dh:keys.p256dh}}});save()
 }
 async function notify(who,body='Your partner submitted an action. Open the table to continue.',room=''){ 
  const devices=access.panel().devices
  await Promise.allSettled(data.subscriptions.map(async row=>{
   const device=devices.find(d=>d.id===row.id)
   if(!device||(device.room||'')!==room||device.seat===who)return
   try{
    await deliver(row.subscription,JSON.stringify({title:'Dustwave',body}),{TTL:300,timeout:8000,vapidDetails:{subject:process.env.DUSTWAVE_CONTACT||'mailto:dustwave@localhost.localdomain',...data.keys}})
   }catch(err){
    if([404,410].includes(err.statusCode)&&data.subscriptions.includes(row))forget(row.id)
    else console.warn('Turn alert was not delivered.')
   }
  }))
 }
 return {subscribe,forget,notify,publicKey:data.keys.publicKey,enabled:d=>data.subscriptions.some(s=>s.id===d?.id)}
}
