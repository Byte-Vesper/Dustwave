// This endpoint knows only the short. No table host, player directory or text input.
export function roomService({page,makeSession,scenes,combine,score,now=Date.now}){
 const seats=['Seat1','Seat2'],minute=60_000
 const valid=(s,n=64)=>typeof s==='string'&&s.length===n&&/^[0-9a-f]+$/.test(s)
 const commands=new Set(['background','reselect','signal','plan','withdraw','roll','again','vote','undoVote','backing','strike'])
 const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
 const answer=(value,status=200)=>Response.json(value,{status,headers})
 const issue=(message,status=400)=>answer({message},status)
 const gone=()=>issue('This room is closed or unavailable. Ask for a fresh link.',404)
 const stale=()=>issue('The scene just changed. Check the latest move.',409)
 async function digest(s){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
 }
 function die(n){
  const x=new Uint32Array(1),limit=2**32-2**32%n
  do{crypto.getRandomValues(x)}while(x[0]>=limit)
  return x[0]%n+1
 }
 function session(saved){
  return makeSession({seats,scenes,check(ok,msg){if(!ok)throw new RangeError(msg)},
   score,combine,die,randomId:()=>crypto.randomUUID(),saved})
 }
 async function api(db,b){
  const {room,key,op,invite}=b
  if(!valid(room,32)||!valid(key))return issue('Invalid room details.')
  const access=await digest(key),time=now()
  const statement=(sql,...values)=>db.prepare(sql).bind(...values)
  const update=async(sql,...args)=>(await statement(sql,...args).run()).meta.changes===1
  let token
  if(['create','join','replace'].includes(op)){
   if(!valid(invite)||invite===key)return issue('This link is incomplete.')
   token=await digest(invite)
  }
  if(op==='create'){
   // Hard room limit. Expired rows stop working immediately and are swept on creation.
   await statement('DELETE FROM rooms WHERE expires<=?',time).run()
   await update('INSERT OR IGNORE INTO rooms(id,host,invitation,valid_until,expires,scene) SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM rooms)<500',
    room,access,token,time+15*minute,time+120*minute,JSON.stringify(session().snapshot()))
  }
  // Both players may tap at once. Retry only against a fresh snapshot with the
  // same scene id and the same sequence for this seat. Never retry a dice roll
  // against a different turn or let an old client apply the same command twice.
  for(let attempt=0;attempt<4;attempt++){
   const row=await statement('SELECT * FROM rooms WHERE id=? AND expires>?',room,now()).first()
   if(!row)return op==='create'?issue('Rooms are full. Try again later or play offline.',503):gone()
   const host=row.host===access,guest=row.guest===access
   if(op==='join'&&!guest){
    if(host||row.guest||row.invitation!==token||row.valid_until<=now())return issue('Invitation used, replaced or expired. Ask your friend for a new link.',403)
    await update('UPDATE rooms SET guest=?,invitation=NULL,valid_until=0,version=version+1 WHERE id=? AND version=? AND guest IS NULL AND invitation=? AND valid_until>? AND expires>?',
     access,room,row.version,token,now(),now())
    continue
   }
   if(!host&&!guest||op==='create'&&!host)return gone()
   if(op==='close'){
    if(!host)return issue('Only the host can close this room.',403)
    await update('DELETE FROM rooms WHERE id=? AND host=?',room,access)
    return answer({closed:true})
   }
   if(op==='state'&&b.version===row.version)return new Response(null,{status:204,headers})
   const seat=host?seats[0]:seats[1],seq=host?row.host_seq:row.guest_seq
   const game=session(JSON.parse(row.scene))
   const view=()=>answer({seat,seq:host?row.host_seq:row.guest_seq,version:row.version,
    expires:row.expires,until:host?row.valid_until:0,paired:!!row.guest,play:row.guest?game.view(seat):null})
   if(['state','join','create'].includes(op))return view()
   if(op==='replace'){
    if(!host||row.guest)return issue('The guest seat is taken.',403)
    if(row.invitation===token)return view()
    if(row.version!==b.version)return stale()
    if(!await update('UPDATE rooms SET invitation=?,valid_until=?,version=version+1 WHERE id=? AND version=? AND guest IS NULL AND expires>?',
     token,Math.min(row.expires,now()+15*minute),room,row.version,now()))return stale()
    row.valid_until=Math.min(row.expires,time+15*minute)
    row.version++
    return view()
   }
   if(!commands.has(op))return issue('Unknown action.')
   if(!row.guest||seq!==b.seq||!validChoice(b.choice))return stale()
   try{
    game.run(seat,{op,id:b.id,choice:b.choice,extra:b.extra,revision:b.revision})
   }catch(e){
    if(e instanceof RangeError)return issue(e.message,409)
    throw e
   }
   const counter=host?'host_seq':'guest_seq'
   if(await update('UPDATE rooms SET scene=?,version=version+1,'+counter+'='+counter+'+1 WHERE id=? AND version=? AND expires>?',
    JSON.stringify(game.snapshot()),room,row.version,now())){
    row.version++
    row[counter]++
    return view()
   }
  }
  return stale()
 }
 function validChoice(x){return x===undefined||Number.isInteger(x)&&x>=0&&x<=3}
 async function requestBody(req){
  if(!req.body||Number(req.headers.get('content-length'))>1024)return null
  const reader=req.body.getReader(),decoder=new TextDecoder()
  let size=0,body=''
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if((size+=value.length)>1024){await reader.cancel();return null}
   body+=decoder.decode(value,{stream:true})
  }
  return JSON.parse(body+decoder.decode())
 }
 return {async fetch(req,env){
  const url=new URL(req.url)
  if(url.pathname==='/'&&['GET','HEAD'].includes(req.method))
   return new Response(req.method==='HEAD'?null:page,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
  if(url.pathname!=='/api/room')return gone()
  if(req.method!=='POST'||req.headers.get('origin')!==url.origin||
     req.headers.get('content-type')?.split(';')[0]!=='application/json')return issue('Open the game in your browser.',403)
  let b
  try{b=await requestBody(req)}catch{}
  if(!b||typeof b!=='object')return issue('Invalid request.')
  try{return await api(env.DB,b)}catch{return issue('Radio service unavailable. Try again shortly.',503)}
 }}
}
