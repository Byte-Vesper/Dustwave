import {locations} from './items.mjs'
import {chances,percent} from './team.mjs'
const parts=[
 '<path d="M51 7Q66 0 79 7L80 25 74 36 56 36 50 26Z"/>',
 '<path d="M43 40H87L94 55 83 97 88 115 68 122H62L42 115 47 97 36 55Z"/>',
 '<path d="M92 42L107 46 112 77 123 109 119 123 108 121 98 84 90 72 97 55Z"/>',
 '<path d="M38 42L23 46 18 77 7 109 11 123 22 121 32 84 40 72 33 55Z"/>',
 '<path d="M68 127L87 119 93 157 91 192 101 205 100 211H76L70 165Z"/>',
 '<path d="M62 127L43 119 37 157 39 192 29 205 30 211H54L60 165Z"/>']
const hitBoxes=[[38,0,54,38],[37,38,56,84],[93,38,37,84],[0,38,37,84],[65,122,65,94],[0,122,65,94]]
export function figure(){
 return '<div class="targeting"><svg aria-label="Target diagram, facing you" viewBox="0 0 130 216">'+parts.map((shape,i)=>'<g data-part="'+i+'"><title>'+locations[i]+'</title><rect x="'+hitBoxes[i][0]+'" y="'+hitBoxes[i][1]+'" width="'+hitBoxes[i][2]+'" height="'+hitBoxes[i][3]+'" fill="transparent" stroke="none"/>'+shape+'</g>').join('')+'</svg><div><b id="calledOdds"></b><small id="freeOdds"></small><small>Before rerolls. Tap a body part or use the list.</small><button type="button" id="resetAim">Random hit</button></div></div>'
}
export function updateFigure(root,form,p,a,k,base,penalty=Number(form.called.selectedIndex>0)){
 const choice=form.called.selectedIndex,dice=form.extra.selectedIndex
 const odds=n=>percent(chances(p,a,k,n)[dice])
 root.querySelector('#calledOdds').textContent=(choice?locations[choice-1]:'Random')+' · '+odds(base+penalty)
 root.querySelector('#freeOdds').textContent='Random '+odds(base)+' / Called '+odds(base+1)+(choice&&!penalty?' · Center Mass':'')
 function pick(i){form.called.selectedIndex=i;form.called.dispatchEvent(new Event('input',{bubbles:true}))}
 root.querySelectorAll('[data-part]').forEach((el,i)=>{el.classList.toggle('picked',choice===i+1);el.onclick=()=>pick(i+1)})
 root.querySelector('#resetAim').onclick=()=>pick(0)
}
import {challenge,trial as seededTrial} from './puzzle.mjs'
export {challenge,likeness} from './puzzle.mjs'
export function practice(root,skill,id){
 if(!['Science','Lockpick'].includes(skill))return
 const boost=!!id&&localStorage.getItem('dw.puzzle')==='yes'
 const lock=skill==='Lockpick',box=document.createElement('details')
 box.className='practice'
 box.innerHTML='<summary>Optional · '+(lock?'Set the pins':'Crack the code')+'</summary><p>'+(lock?'Set three pins in order. Test the height and follow the tension.':'Find the five-letter word. Each guess shows exact-position matches.')+(boost?' House rule · solve to reroll one miss.':' Practice only. Enable a bonus in Data → Radio & settings.')+' Roll normally at any time.</p><div class="trial"></div><output aria-live="polite"></output><button type="button" class="again">New puzzle</button>'
 root.prepend(box)
 const trial=box.querySelector('.trial'),out=box.querySelector('output')
 function start(){
  delete root.dataset.solution
  const puzzle=boost?seededTrial(skill,id):challenge(skill),answers=[]
  out.textContent=lock?'Pin 1 of 3':'Link ready'
  trial.innerHTML=lock?'<label>Pick height <input type="range" min="1" max="7" step="1" value="4"></label><button type="button">Test pin</button>':puzzle.options.map(w=>'<button type="button">'+w+'</button>').join('')
  for(const b of trial.querySelectorAll('button'))b.onclick=()=>{
   const result=puzzle.guess(lock?Number(trial.querySelector('input').value):b.textContent)
   if(boost&&lock&&result.index>answers.length)answers.push(Number(trial.querySelector('input').value))
   if(result.done&&boost)root.dataset.solution=JSON.stringify(lock?answers:[b.textContent])
   if(!lock){b.textContent=result.message;b.disabled=true}
   out.textContent=result.done?(lock?'All pins set.':'Code found.')+(boost?' Bonus ready · reroll one miss.':' Roll dice to resolve the test.'):result.message+(lock?' Pin '+(result.index+1)+' of 3.':'')
   if(result.done)for(const x of trial.querySelectorAll('button,input'))x.disabled=true
  }
 }
 box.querySelector('.again').onclick=start;start()
}
export function readLines(text,contacts=[]){
 const cast=new Map()
 for(const c of contacts)for(const n of [c.name,...(c.aliases||[])]){
  if(typeof n==='string'&&n.trim().length)cast.set(n.trim().toLowerCase(),c.name)
 }
 const names=[...cast.keys()].filter(n=>n.length>1).sort((a,b)=>b.length-a.length)
 const result=[]
 const verbs=/^(?:says?|said|whispers?|whispered|murmurs?|shouts?|asks?|asked|calls?|answers?|replies|replied|mutters?|growls?|snaps?|adds?|warns?)\b/i
 function tag(fragment){
  const t=fragment.toLowerCase().trim().replace(/^[,;:—\s]+/,'')
  const tail=t.replace(verbs,'').trimStart()
  return names.find(n=>(t.startsWith(n+' ')&&verbs.test(t.slice(n.length+1)))||
   (tail!==t&&tail.startsWith(n)&&(!tail[n.length]||/[\s,;:!?.—]/.test(tail[n.length]))))
 }
 for(const raw of text.split(/\n+/).filter(s=>s.trim())){
  const line=raw.trim(),head=line.match(/^([\p{L}\d ’'.-]{1,36}):\s*(.+)/u)
  if(head){
   const name=head[1].trim()
   result.push({name:cast.get(name.toLowerCase())||name,text:head[2]});continue
  }
  let cursor=0
  for(const m of line.matchAll(/["“]([^"”]+)["”]/g)){
   const before=line.slice(cursor,m.index),after=line.slice(m.index+m[0].length)
   const hint=before.split(/[.!?]/).at(-1),tail=after.split(/[.!?]/)[0]
   const speaker=tag(hint)||tag(tail)
   if(before.trim())result.push({name:'',text:before})
   const entry={name:cast.get(speaker)||'',text:m[1]}
   if(speaker&&/\b(?:whisper\w*|murmur\w*)\b/i.test(hint+' '+tail))entry.soft=true
   result.push(entry)
   cursor=m.index+m[0].length
  }
  if(line.slice(cursor).trim())result.push({name:'',text:line.slice(cursor)})
 }
 return result
}
