// Portable, short-only Wi-Fi host. SQLite lives in memory, with no saves or host API.
import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {createInterface} from 'node:readline/promises'
import {pathToFileURL} from 'node:url'
const privateIp=ip=>/^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(ip)
export function fixture(){
 const db=new DatabaseSync(':memory:')
 db.exec(schema)
 const DB={prepare(sql){
  const q=db.prepare(sql)
  return {bind:(...args)=>({
   async first(){return q.get(...args)},
   async run(){return {meta:q.run(...args)}}
  })}
 }}
 return {db,fetch:req=>app.fetch(req,{DB})}
}
export async function preview(ip='127.0.0.1'){
 if(!privateIp(ip)&&ip!=='127.0.0.1')throw Error('Select a private network interface.')
 const {db,fetch}=fixture()
 let url
 const http=createServer({requestTimeout:10000,headersTimeout:8000},async(req,res)=>{
  if('http://'+req.headers.host!==url||!['/','/api/room'].includes(req.url)){
   res.writeHead(404);res.end();return
  }
  try{
   const body=req.method==='POST'?req:undefined
   const result=await fetch(new Request(url+req.url,{headers:req.headers,method:req.method,body,duplex:'half'}))
   res.writeHead(result.status,Object.fromEntries(result.headers))
   res.end(Buffer.from(await result.arrayBuffer()))
  }catch{res.writeHead(400);res.end()}
 })
 http.maxConnections=48
 await new Promise((resolve,reject)=>http.once('error',reject).listen(0,ip,resolve))
 url='http://'+ip+':'+http.address().port
 return {url,stop(){http.close();http.closeAllConnections();db.close()}}
}
async function start(){
 const choices=Object.entries(networkInterfaces()).flatMap(([name,items])=>items
  .filter(n=>n.family==='IPv4'&&!n.internal&&privateIp(n.address)).map(n=>({name,ip:n.address})))
 console.log('DUSTWAVE 15.2   /   LAST LIGHT\n\nUse trusted Wi-Fi only. The room runs over plain HTTP on this computer.')
 if(!choices.length)throw Error('Connect to your home Wi-Fi and start again.')
 choices.forEach((n,i)=>console.log((i+1)+'. '+n.name+'   '+n.ip))
 const terminal=createInterface({input:process.stdin,output:process.stdout})
 let address
 try{
  const pick=await terminal.question('\nEnter the number for your home network, or press Enter to cancel. ')
  if(!pick.trim())return
  address=choices[Number(pick)-1]?.ip
  if(!address)throw Error('Choose a number from the list.')
 }finally{terminal.close()}
 const {url}=await preview(address)
 console.log('\nOn your first phone open\n\n    '+url+'/\n\nTap Create private room, then share the invitation with the second phone.\nKeep this window open. Ctrl+C stops the host and clears the rooms.')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 start().catch(e=>{console.error(e.message);process.exitCode=1})
