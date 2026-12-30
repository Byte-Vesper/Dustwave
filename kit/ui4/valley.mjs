import {info} from './items.mjs'
export const places={
 relay:{name:'Relay Nine',x:77,y:80,kind:'tower',description:'A broken tower above a maze of dry washes.',danger:15,find:'Circuitry',links:{camp:2,home:1}},
 camp:{name:'Lantern Camp',x:201,y:54,kind:'camp',description:'Canvas rooftops, a travelling clinic and Nell’s radio.',danger:5,find:'Cloth',links:{relay:2,home:2,salt:3}},
 home:{name:'Switchyard',x:129,y:159,kind:'home',description:'Your shared shelter in an abandoned tram depot.',danger:0,find:'Steel',links:{relay:1,camp:2,well:2}},
 well:{name:'Iron Well',x:268,y:183,kind:'well',description:'A pump town rationing every working filter.',danger:20,find:'Purified water',links:{home:2,salt:2}},
 salt:{name:'Salt Flats',x:300,y:110,kind:'salt',description:'Exposed salt pans and the tracks of a courier who never arrived.',danger:55,find:'Rare scrap',links:{well:2,camp:3}}
}
export const projects={
 'Rain collector':{cost:{Steel:2,Cloth:1},benefit:'Produces two purified water per day.'},
 'Garden':{cost:{Wood:2,'Common scrap':3},benefit:'Produces two mutfruit per day.'},
 'Infirmary':{cost:{Cloth:3,Adhesive:1,Circuitry:1},benefit:'Rest restores 4 extra HP and clears one injury.'},
 'Bunkhouse':{cost:{Wood:4,Steel:2},benefit:'Room for six more residents. Attracts settlers.'},
 'Watch post':{cost:{Steel:4,Wood:2},benefit:'Keeps raiders out and reduces road danger.'}
}
export function calendar(w){
 const d=new Date(Date.UTC(2287,9,23)+w.hour*3600000),h=d.getUTCHours()
 return {date:d.toISOString().slice(0,10),time:String(h).padStart(2,'0') +':'+String(Math.floor((w.seconds||0)/60)).padStart(2,'0'),day:Math.floor(w.hour/24)+1,night:h<6||h>=19}
}
export function price(town,item,rep,buy){
 const scarcity=town.shortage?.includes(item)&&!(town.stock[item]>=3)?1.5:(town.stock[item]||0)<3?1.25:1
 return Math.max(1,Math.round(info(item).value*(buy?(1.35-rep*.04)*scarcity:.55+rep*.025)))
}
export function controlOf(w,id){return w.control?.[id]||w.towns?.[id]?.faction||(id==='salt'?'Cutters':'Unclaimed')}
export function danger(w,id){
 if(id==='home')return 0
 const reports=(w.roadReports||[]).filter(x=>x.place===id&&x.until>w.hour).reduce((n,x)=>n+x.delta,0)
 const watch=w.companion==='Nell'&&w.people.Nell.unlocked==='Night watch'&&w.people.Nell.kit?.hp>0
 const rep=w.factions?.[controlOf(w,id)]?.rep||0
 return Math.max(0,places[id].danger+reports+(w.leakUntil>w.hour?10:0)-(watch?5:0)+(rep<=-3?15:rep>=3?-5:0)+(calendar(w).night?10:0)+(w.weather==='Dust storm'?10:0)-(w.upgrades.includes('Watch post')?10:0)-(w.companion==='Moss'&&w.people.Moss.kit?.hp!==0?10:0))
}
