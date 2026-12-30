// Original line drawings for the wrist terminal. The adjacent text labels each screen.
const titles={
 items:['Supply manifest','INV / 02'],
 data:['Field archive','DATA / 03'],
 map:['Navigation','MAP / 04'],
 wizard:['Personnel intake','STAT / 01']
}
export function band(page){
 const [label,number]=titles[page]
 return '<div class="terminalBand"><span>'+label+'</span><span>'+number+'</span></div>'
}
const diagrams={
 items:'<path d="M39 17v-5q0-4 5-4h14q5 0 5 4v5M26 45V27q0-9 11-10h29q10 0 11 11v17M26 47l-6 6v24q0 9 9 9h45q9 0 9-9V53l-6-6M20 54l-7 3v22l8 2m62-27 7 3v22l-8 2"/><rect x="22" y="21" width="59" height="23" rx="7"/><path d="M30 21v23m43-23v23M26 50h51M31 60h41v19H31zM31 66h41M41 60v12m21-12v12M24 88h55"/><path class="solid" d="M27 38h6v9h-6zm43 0h6v9h-6zM49 26h5v4h4v5h-4v4h-5v-4h-4v-5h4z"/>',
 data:'<g transform="rotate(-10 51 48)"><path d="M15 23h70l5 5v45l-5 5H15l-5-5V28zM16 29h68v29H16zM22 34h56M24 78l6-14h40l6 14M34 72h32"/><rect x="23" y="39" width="54" height="14" rx="7"/><circle cx="31" cy="46" r="4"/><circle cx="69" cy="46" r="4"/><path d="M39 46h22m-16-3v6m10-6v6M17 64h3m60 0h3"/></g><path d="M18 87h49m5 0h9M23 13h24m5 0h10"/>',
 map:'<circle cx="50" cy="48" r="36"/><circle cx="50" cy="48" r="30" stroke-dasharray="1 5.28"/><path d="M50 6v15m0 54v15M8 48h15m54 0h15M21 19l9 9m40 40 9 9M21 77l9-9m40-40 9-9M39 73l3-29 19-21-3 29z"/><path d="M42 44l19-21-3 29z" class="solid"/><circle cx="50" cy="48" r="3" fill="#0b1a0e"/>'
}
export function instrument(page){
 if(!diagrams[page])return ''
 return '<svg class="instrument" aria-hidden="true" viewBox="0 0 100 96"><path class="scope" d="M3 18V4h14m66 0h14v14m0 60v14H83m-66 0H3V78M0 48h100M50 0v96"/>'+diagrams[page]+'</svg>'
}
const symbols={
 Ammo:'M6 19V7l3-4 3 4v12zM6 9h6m-6 7h6m3 3V9l2-3 2 3v10zm0-8h4',
 Aid:'M3 7h18v14H3zM9 7V4h6v3m-3 4v6m-3-3h6',
 Currency:'M12 2l3 2 4 1 1 4 2 3-2 3-1 4-4 1-3 2-3-2-4-1-1-4-2-3 2-3 1-4 4-1zM16 9a5 5 0 1 0 0 6',
 Armor:'M3 5l6-2a3 3 0 0 0 6 0l6 2-1 7-3-1v10H7V11l-3 1zM10 11h4',
 Weapons:'M4 17L15 6l6-3-3 6L7 20M4 13l7 7m-7 1 4-4',
 Junk:'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5m-9 5v9M7 6l9 5'
}
export function itemIcon(group){
 return '<svg class="itemGlyph" aria-hidden="true" viewBox="0 0 24 24"><path d="'+(Object.hasOwn(symbols,group)?symbols[group]:symbols.Junk)+'"/></svg>'
}
