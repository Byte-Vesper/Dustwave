// Used by the service and the isolated live-model diagnostic. Only editor calls use this format.
export const reviewTokens=340
export const reviewTemperature=0
export function invalidReview(){
 return Object.assign(new Error('Qwen did not return a readable continuity check. Retry the saved turn.'),{reason:'format'})
}
export function validVerdict(r){
 return typeof r?.ok==='boolean'&&!(r.ok&&r.fix!=null&&(typeof r.fix!=='string'||r.fix.trim()))
}
export function parseReview(raw){
 const text=raw.trim()
 const fence=/^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(text)
 const body=(fence?.[1]??text).trim()
 if(!body.startsWith('{'))throw invalidReview()
 // Allow a redundant final close only if removing it yields exactly one complete object.
 // Never stitch truncated content together, or pick a verdict from multiple objects.
 let result
 try{result=JSON.parse(body)}catch{
  if(!body.endsWith('}'))throw invalidReview()
  try{result=JSON.parse(body.slice(0,-1))}catch{throw invalidReview()}
 }
 if(!validVerdict(result))throw invalidReview()
 return result
}
