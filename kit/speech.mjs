import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {check} from './game.mjs'
const active=new Set()
export async function dictate(req,seat){
 check(seat,'Join the table first.')
 check(!active.has(seat)&&req.headers['content-type']==='application/octet-stream','Dictation unavailable.')
 active.add(seat)
 try{
  const chunks=[]
  let size=0
  for await(const chunk of req){
   size+=chunk.length;check(size<=960000,'Limit recordings to 30 seconds.');chunks.push(chunk)
  }
  check(size>=3000&&size%2===0,'Hold the mic while speaking.')
  const text=await new Promise((resolve,reject)=>{
   const windows=process.platform==='win32'
   const child=spawn(windows?fileURLToPath(new URL('Dictate.exe',import.meta.url)):'python3',windows?[]:[fileURLToPath(new URL('dictate.py',import.meta.url))],{windowsHide:true,timeout:20000,stdio:['pipe','pipe','ignore']})
   let out=''
   const fail=()=>reject(Error('Local dictation unavailable. Use keyboard dictation instead.'))
   child.on('error',fail);child.stdout.setEncoding('utf8');child.stdout.on('data',s=>out+=s)
   child.on('close',code=>code===0?resolve(out.trim().slice(0,1200)):fail())
   child.stdin.on('error',fail);child.stdin.end(Buffer.concat(chunks))
  })
  check(text,'No speech recognized. Please try again.')
  return {text}
 }finally{active.delete(seat)}
}
