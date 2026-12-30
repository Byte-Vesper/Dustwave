import {writeFileSync,renameSync} from 'node:fs'
export function atomic(f,value){
 writeFileSync(f+'.tmp',JSON.stringify(value,null,2),{mode:0o600})
 renameSync(f+'.tmp',f)
}
