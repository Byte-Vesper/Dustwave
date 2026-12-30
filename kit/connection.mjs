import {spawnSync} from 'node:child_process'
import {readFileSync,existsSync,mkdirSync,chmodSync} from 'node:fs'
import {join} from 'node:path'
import {atomic} from './vault.mjs'
function protect(input,op){
 if(process.platform!=='win32')return input
 const script="$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;$v=[Convert]::FromBase64String([Console]::In.ReadToEnd());$o=[Security.Cryptography.ProtectedData]::"+op+"($v,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser);[Console]::Write([Convert]::ToBase64String($o))"
 const r=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{input:input.toString('base64'),windowsHide:true,timeout:12000})
 if(r.status!==0||!r.stdout.length)throw Error('Unable to access the Windows user credential store.')
 return Buffer.from(r.stdout.toString(),'base64')
}
export function localEndpoint(input){
 let u
 try{u=new URL(input)}catch{}
 if(!u||!['https:','http:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||
   !/^\/(v1\/?)?$/.test(u.pathname)||!/^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|host\.docker\.internal|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(u.hostname))
  throw Error('Enter a local OpenAI-compatible URL ending in /v1. Put the key in the separate field.')
 return u.origin+'/v1'
}
export function storedEndpoint(root,fallback){
 const path=join(root,'private','connection.json')
 try{
  const data=JSON.parse(readFileSync(path,'utf8'))
  if(data?.custom===true)return localEndpoint(data.endpoint)
 }catch{}
 return fallback
}
export function credentials(root,endpoint){
 const dir=join(root,'private')
 mkdirSync(dir,{recursive:true,mode:0o700})
 if(process.platform!=='win32')chmodSync(dir,0o700)
 const file=join(dir,'connection.json')
 return {
  read(){
   if(!existsSync(file))return null
   const data=JSON.parse(readFileSync(file,'utf8'))
   if(!data||data.endpoint!==endpoint)return null
   return JSON.parse(protect(Buffer.from(data.value,'base64'),'Unprotect').toString('utf8'))
  },
  save(key,model,custom=false){
   const value=protect(Buffer.from(JSON.stringify({key,model})),'Protect').toString('base64')
   atomic(file,{endpoint,value,custom})
  },
  forget(){if(existsSync(file))atomic(file,null)}
 }
}
