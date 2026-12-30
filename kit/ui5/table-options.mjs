// The identifiers are stable permissions and save keys. Display names can change.
export const ids=['Seat1','Seat2']
export const symbols={initial:'Initial',star:'★',bolt:'ϟ',heart:'♥',gear:'⚙',atom:'⚛',sun:'☀',diamond:'◆'}
export const preferences={
 font:{normal:'Standard',large:'Large story text'},
 motion:{normal:'Standard',reduced:'Reduced motion'}
}
export const options={
 pace:{gentle:'Gentle',normal:'Normal',dangerous:'Dangerous'},
 survival:{standard:'Standard',relaxed:'Slower · twice as long',paused:'Pause needs'},
 ideas:{show:'Offer ideas',hide:'Freeform · hide Ideas'},
 mode:{quick:'Quick',balanced:'Balanced',careful:'Careful'},
 personality:{classic:'Wasteland classic',wry:'Dry humor',noir:'Hard-boiled',hopeful:'Hopeful'},
 narration:{standard:'Standard',brief:'Brief',vivid:'Cinematic'}
}
export const baseRules={pace:'normal',survival:'standard',ideas:'show',mode:'balanced',personality:'classic',narration:'standard'}
export const face=p=>p.avatar==='initial'?Array.from(p.name)[0].toUpperCase():symbols[p.avatar]
export const roomId=new URLSearchParams(globalThis.location?.search||'').get('table')||''
export function tableFetch(path,options){
 return fetch(path,roomId?{...options,headers:{...options.headers,'X-Dustwave-Table':roomId}}:options)
}
