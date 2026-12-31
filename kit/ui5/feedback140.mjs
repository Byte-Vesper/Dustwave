// Deliberately independent of the game, network, browser history and storage.
// Preview and download use the same whitelist, even in the offline form.
export const format='Dustwave feedback 16.0'
export const questions=[
 ['experience','Have you played a tabletop RPG before?',['First time','A few games','Regular player']],
 ['stage','How far did you get?',['Opened the kit','Started the host','Created the table','Connected phones','Tried practice','Played a campaign turn','Finished a session']],
 ['mode','What did you try?',['Setup only','Practice solo','Practice together','Guided adventure','Local AI']],
 ['ease','How easy was it to get started?',['1 · Stuck','2 · Hard','3 · Needed some help','4 · Mostly clear','5 · Easy']],
 ['friction','Where did you need the most help?',['Nowhere','Installation','Table setup','Pairing phones','Connecting AI','Choosing an action','Taking turns','Rolling or assisting','Private notes','Inventory or combat','Story or rules','Other']],
 ['again','Would you play again?',['Yes','Maybe','No']]
]
const free=[['stuck','What happened when you got stuck?'],['wish','What would make your next game better?']]
const fields=[...questions,...free]
const escapeText=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function form140(d={}){
 return '<p class="fine140">Only the answers you enter here go into the file. Leave out names, contact details, keys and private story notes. You choose whether to share it.</p>'+
 '<div class="grid140">'+questions.map(([id,title,opts])=>'<label>'+title+'<select name="'+id+'" required><option value="">Choose…</option>'+opts.map(o=>'<option value="'+o+'"'+(o===d[id]?' selected':'')+'>'+o+'</option>').join('')+'</select></label>').join('')+'</div>'+
 free.map(([id,title])=>'<label>'+title+'<textarea name="'+id+'" rows="2" maxlength="600" placeholder="Optional">'+escapeText(d[id]||'')+'</textarea></label>').join('')
}
export function report140(d,strict=false){
 if(!d||typeof d!=='object'||Array.isArray(d))throw Error('Choose a Dustwave feedback file.')
 if(strict&&(![format,'Dustwave feedback 15.4','Dustwave feedback 15.2','Dustwave feedback 15.0','Dustwave feedback 14.5','Dustwave feedback 14.3','Dustwave feedback 14.1','Dustwave feedback 14.0'].includes(d.format)||Object.keys(d).length!==fields.length+1))throw Error('Unexpected report format.')
 const report={format:strict?d.format:format}
 for(const [k,,opts] of fields){
  const answer=d[k]
  if(typeof answer!=='string'||(opts?!opts.includes(answer):answer.length>600))throw Error('Check each answer before continuing.')
  if(!opts&&/(?:https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]+|(?:\d{1,3}\.){3}\d{1,3}\b|\b(?:sk-|ghp_|bearer\s+|api[ _-]?key\s*[:=]|password\s*[:=])\S+|[a-z0-9_+-]{36,})/i.test(answer))throw Error('Remove web addresses, contact details or possible secrets first.')
  report[k]=answer.trim()
 }
 return report
}
export function review140(d){
 return '<p class="fine140">Review everything that will be saved. Nothing is sent automatically.</p><dl class="review140">'+
  [['format','Version'],...fields].map(([k,label])=>'<dt>'+label+'</dt><dd>'+escapeText(d[k]||'—')+'</dd>').join('')+'</dl>'
}
export const file140=d=>JSON.stringify(report140(d,true),null,2)
export function save140(d){
 const a=document.createElement('a')
 a.download='Dustwave-feedback-'+crypto.getRandomValues(new Uint32Array(1))[0].toString(16)+'.json'
 a.href=URL.createObjectURL(new Blob([file140(d)],{type:'application/json'}))
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
