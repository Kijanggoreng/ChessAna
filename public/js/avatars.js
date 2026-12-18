'use strict';
// SPDX-License-Identifier: Apache-2.0 | Copyright 2026 Kijanggoreng
// Original mascot characters, drawn in code (Apache-2.0, part of ChessAna). No real people.
const Coaches=(()=>{
  const INK='#2b2520';
  const eye=(x,y,r=5.2)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*1.12}" fill="${INK}"/><circle cx="${x+r*.36}" cy="${y-r*.42}" r="${r*.34}" fill="#fff"/><circle cx="${x-r*.34}" cy="${y+r*.38}" r="${r*.16}" fill="#fff"/>`;
  const eyes=(y,d,r)=>eye(48-d,y,r)+eye(48+d,y,r);
  const blush=(y,d,c='#ff8f8f')=>`<ellipse cx="${48-d}" cy="${y}" rx="5.500" ry="3.500" fill="${c}" opacity=".55"/><ellipse cx="${48+d}" cy="${y}" rx="5.500" ry="3.500" fill="${c}" opacity=".55"/>`;
  const smile=(y,w=7)=>`<path d="M${48-w} ${y}q${w} ${w*.9} ${w*2} 0" fill="none" stroke="${INK}" stroke-width="2.600" stroke-linecap="round"/>`;
  const L='stroke="#2b2520" stroke-width="2.200" stroke-linejoin="round"';
  const shirt=(c,c2)=>`<path d="M16 96q3-26 32-26t32 26z" fill="${c}" ${L}/>${c2?`<path d="M38 72l10 12 10-12" fill="${c2}" ${L}/>`:''}`;
  const face=(c,cy=46,rx=27,ry=26)=>`<ellipse cx="48" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}" ${L}/>`;
  const list=[
  {id:'horse',bg:['#a8d672','#5f8f3a'],art:
    `<path d="M26 34Q12 40 15 66q8-4 12-14zM70 34q14 6 11 32-8-4-12-14z" fill="#7a4a26" ${L}/><path d="M28 32L25 8q14 4 17 20zM68 32l3-24q-14 4-17 20z" fill="#d99a5b" ${L}/><path d="M30 26l-1-11q6 4 8 11zM66 26l1-11q-6 4-8 11z" fill="#f4b9a4"/>
     <path d="M48 20c19 0 26 15 24 30-1 8-6 12-6 20 0 11-8 17-18 17s-18-6-18-17c0-8-5-12-6-20-2-15 5-30 24-30z" fill="#e0a466" ${L}/><path d="M44 21q4 16 1 34h6q-3-18 1-34z" fill="#fff6e8"/>
     <ellipse cx="48" cy="72" rx="18" ry="14" fill="#f7dfc2" ${L}/><ellipse cx="41" cy="69" rx="2.600" ry="3.500" fill="#8a5a3a"/><ellipse cx="55" cy="69" rx="2.600" ry="3.500" fill="#8a5a3a"/>${smile(77,6)}${eyes(46,13,5.500)}
     <path d="M34 22q6-14 20-12-3 3-2 5 7-2 12 4-9-1-11 4-3-5-8-3 1 4-3 8-2-7-8-6z" fill="#7a4a26" ${L}/>${blush(58,19)}`},
  {id:'owl',bg:['#8ea0dd','#45538c'],art:
    `<path d="M48 14c-8 0-14 2-18 6L16 12l3 24c-6 9-7 20-5 31 3 17 17 27 34 27s31-10 34-27c2-11 1-22-5-31l3-24-14 8c-4-4-10-6-18-6z" fill="#9a6b45" ${L}/><ellipse cx="48" cy="74" rx="21" ry="18" fill="#e9cfa6"/><path d="M38 68q4 4 8 0M50 68q4 4 8 0M44 77q4 4 8 0" fill="none" stroke="#b9925f" stroke-width="2"/>
     <circle cx="33" cy="42" r="15" fill="#fff" stroke="#e8b93f" stroke-width="3.500"/><circle cx="63" cy="42" r="15" fill="#fff" stroke="#e8b93f" stroke-width="3.500"/><path d="M46 39q2-3 4 0" fill="none" stroke="#e8b93f" stroke-width="3"/>${eyes(43,15,6.500)}<path d="M42 54h12l-6 10z" fill="#f2a23a" ${L}/>`},
  {id:'wizard',bg:['#c279c9','#5d2d73'],art:
    `${shirt('#35245c','#f4c542')}${face('#f3c49d',48,22,22)}<path d="M26 52q22 12 44 0 0 30-22 34-22-4-22-34z" fill="#eceaf2" ${L}/><path d="M36 61q12-7 24 0-6 6-12 1-6 5-12-1z" fill="#fff" ${L}/>${eyes(46,10,4.500)}<path d="M31 38l11 2M65 38l-11 2" stroke="#8b7f9c" stroke-width="3" stroke-linecap="round"/>
     <path d="M14 36q34 12 68 0L68 30 54 3q-3 8-12 8L28 30z" fill="#4a3285" ${L}/><path d="M27 31q21 7 42 0" fill="none" stroke="#f4c542" stroke-width="4"/><path d="M47 14l2.500 6 6.500.6-5 4.200 1.600 6.400-5.600-3.500-5.600 3.500 1.600-6.400-5-4.200 6.500-.6z" fill="#ffd95e"/>`},
  {id:'perfectionist',bg:['#62b3bd','#1f5f6b'],art:
    `${shirt('#2b3240','#fff')}<path d="M45 76h6l3 6-6 14-6-14z" fill="#d6453f" ${L}/>${face('#f1c7a4',44,23,25)}<path d="M25 46Q18 14 46 14q30-4 26 30-5-13-14-17-11 10-31 9z" fill="#3d2b20" ${L}/>
     <path d="M33 39l12 3M63 39l-12 3" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"/>${eyes(48,10,4)}<g fill="none" stroke="#1d2530" stroke-width="2.400"><rect x="29" y="42" width="17" height="12" rx="4"/><rect x="50" y="42" width="17" height="12" rx="4"/><path d="M46 46h4"/></g><path d="M41 61h14" stroke="${INK}" stroke-width="2.600" stroke-linecap="round"/>`},
  {id:'grandma',bg:['#e79ab0','#9a4a66'],art:
    `${shirt('#5f8a6d','#f6f1e7')}<circle cx="48" cy="14" r="11" fill="#dfe0e8" ${L}/>${face('#f2c8a6',46,24,24)}<path d="M23 48Q18 18 48 19q30-1 25 29-7-17-25-18-18 1-25 18z" fill="#dfe0e8" ${L}/>${eyes(47,11,3.800)}
     <g fill="#fff" fill-opacity=".18" stroke="#8a3d58" stroke-width="2.400"><circle cx="37" cy="47" r="9"/><circle cx="59" cy="47" r="9"/><path d="M46 46q2-2 4 0" fill="none"/></g>${blush(58,15)}${smile(61,7)}<circle cx="24" cy="55" r="3" fill="#f4c542"/><circle cx="72" cy="55" r="3" fill="#f4c542"/>`},
  {id:'king',bg:['#f4c35a','#b36d1e'],art:
    `${shirt('#b73d45','#fff')}${face('#f4caa2',50,25,23)}<path d="M25 46q4-18 23-18t23 18q-11-6-13-12-6 10-33 12z" fill="#8a552c" ${L}/>${eyes(51,11,5)}${blush(61,17)}<path d="M39 62q9 13 18 0z" fill="#7c2430" ${L}/><path d="M44 68q4-3 8 0-4 4-8 0z" fill="#f08a8a"/>
     <path d="M26 30L21 6l15 12L48 2l12 16 15-12-5 24z" fill="#ffd94f" ${L}/><circle cx="48" cy="21" r="4" fill="#e2484f"/><circle cx="34" cy="23" r="2.600" fill="#3f8fd0"/><circle cx="62" cy="23" r="2.600" fill="#3f8fd0"/>`},
  {id:'fox',bg:['#6fb08a','#2b5a45'],art:
    `${shirt('#3b4250')}<path d="M14 8l24 16h20L82 8l-4 36q4 8 8 10-10 4-12 10-12 18-26 18T22 64q-2-6-12-10 4-2 8-10z" fill="#ee7e2d" ${L}/><path d="M20 16l13 10-12 9zM76 16L63 26l12 9z" fill="#3b2a22"/>
     <path d="M13 54q14-6 22 2 6 6 13 4 7 2 13-4 8-8 22-2-8 4-10 9-12 19-25 19T23 63q-2-5-10-9z" fill="#fff3e0"/><path d="M30 43q7-7 14 0M52 43q7-7 14 0" fill="none" stroke="#c25f17" stroke-width="2.500"/>${eyes(49,12,4.600)}<ellipse cx="48" cy="66" rx="5.500" ry="4" fill="${INK}"/><path d="M48 70q-2 7-10 4M48 70q4 6 11 1" fill="none" stroke="${INK}" stroke-width="2.200" stroke-linecap="round"/>`},
  {id:'cat',bg:['#a5a8da','#51558c'],art:
    `${shirt('#45454f')}<path d="M18 46L16 10l20 14q12-4 24 0l20-14-2 36c2 22-12 34-30 34S16 68 18 46z" fill="#9aa0ad" ${L}/><path d="M22 20l9 8-9 8zM74 20l-9 8 9 8z" fill="#f2b3bd"/><path d="M48 24v10M39 26l1 8M57 26l-1 8" stroke="#6d7280" stroke-width="3" stroke-linecap="round"/>
     <ellipse cx="35" cy="47" rx="8" ry="7" fill="#e6f56a" ${L}/><ellipse cx="61" cy="47" rx="8" ry="7" fill="#e6f56a" ${L}/><ellipse cx="35" cy="48" rx="2.400" ry="6" fill="${INK}"/><ellipse cx="61" cy="48" rx="2.400" ry="6" fill="${INK}"/><path d="M26 44h18M52 44h18" stroke="#6d7280" stroke-width="4"/>
     <path d="M44 58h8l-4 5z" fill="#f08a9a" ${L}/><path d="M48 63q-1 6-8 4M48 63q1 6 8 4M12 56l18 3M12 68l18-4M84 56l-18 3M84 68l-18-4" fill="none" stroke="${INK}" stroke-width="1.800" stroke-linecap="round"/>`},
  {id:'robot',bg:['#79aede','#2f5886'],art:
    `${shirt('#667482')}<path d="M48 18V9" stroke="${INK}" stroke-width="3"/><circle cx="48" cy="8" r="5.500" fill="#ff6b5a" ${L}/><rect x="10" y="38" width="10" height="20" rx="5" fill="#8b99a8" ${L}/><rect x="76" y="38" width="10" height="20" rx="5" fill="#8b99a8" ${L}/><rect x="18" y="18" width="60" height="58" rx="18" fill="#dbe4ec" ${L}/>
     <rect x="26" y="31" width="44" height="23" rx="11" fill="#182230"/><ellipse cx="38" cy="42" rx="5" ry="6" fill="#6af0d8"/><ellipse cx="58" cy="42" rx="5" ry="6" fill="#6af0d8"/><circle cx="40" cy="40" r="1.700" fill="#fff"/><circle cx="60" cy="40" r="1.700" fill="#fff"/><rect x="35" y="61" width="26" height="8" rx="4" fill="#fff" ${L}/><path d="M43 61v8M52 61v8" stroke="${INK}" stroke-width="1.600"/><path d="M27 24q8-4 16-3" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`},
  {id:'panda',bg:['#7cc7bb','#2f756d'],art:
    `${shirt('#2d2b2e')}<circle cx="21" cy="21" r="13" fill="#2d2b2e" ${L}/><circle cx="75" cy="21" r="13" fill="#2d2b2e" ${L}/>${face('#fbf9f4',48,31,29)}<ellipse cx="34" cy="47" rx="10" ry="12" fill="#2d2b2e" transform="rotate(35 34 47)"/><ellipse cx="62" cy="47" rx="10" ry="12" fill="#2d2b2e" transform="rotate(-35 62 47)"/>
     <circle cx="36" cy="46" r="4.500" fill="#fff"/><circle cx="60" cy="46" r="4.500" fill="#fff"/><circle cx="37" cy="47" r="2.800" fill="${INK}"/><circle cx="59" cy="47" r="2.800" fill="${INK}"/><ellipse cx="48" cy="59" rx="5.500" ry="4" fill="${INK}"/>${smile(66,6)}${blush(62,21)}`},
  {id:'dragon',bg:['#ffb067','#b8432f'],art:
    `${shirt('#3f8f5a','#f4d58a')}<path d="M26 30L14 6q18 4 24 18zM70 30L82 6q-18 4-24 18z" fill="#f4d58a" ${L}/><path d="M20 42L5 36l12 17-10 8 17 3zM76 42l15-6-12 17 10 8-17 3z" fill="#2f7a49" ${L}/>${face('#59b877',46,28,27)}<path d="M41 19l7-12 7 12z" fill="#f4d58a" ${L}/>
     <ellipse cx="48" cy="65" rx="20" ry="13" fill="#8fd6a0" ${L}/><circle cx="41" cy="60" r="2.500" fill="#2c5e3c"/><circle cx="55" cy="60" r="2.500" fill="#2c5e3c"/><path d="M37 69q11 8 22 0" fill="none" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/><path d="M41 71l3 5 3-3.500zM55 71l-3 5-3-3.500z" fill="#fff"/>
     <path d="M29 34l14 6M67 34l-14 6" stroke="#2c5e3c" stroke-width="4" stroke-linecap="round"/>${eyes(45,12,5)}`},
  {id:'octopus',bg:['#74c3e8','#2a5f95'],art:
    `<g fill="#e4739c" ${L}><path d="M26 58q-20 4-18 22 6 6 8-2-1-9 16-8z"/><path d="M36 66q-14 12-8 27 9 3 7-6-3-8 11-12z"/><path d="M60 66q14 12 8 27-9 3-7-6 3-8-11-12z"/><path d="M70 58q20 4 18 22-6 6-8-2 1-9-16-8z"/></g><path d="M48 10c22 0 32 16 31 34-1 19-13 30-31 30S18 63 17 44c-1-18 9-34 31-34z" fill="#f088ae" ${L}/>
     <circle cx="33" cy="25" r="4" fill="#fbb3cd"/><circle cx="43" cy="19" r="2.500" fill="#fbb3cd"/>${eyes(46,13,6.500)}${blush(58,19,'#d9456f')}<ellipse cx="48" cy="60" rx="4" ry="5" fill="#8c2f55" ${L}/>`}
  ];
  return list;
})();
const coach=()=>Coaches.find(c=>c.id===S.coach)||Coaches[0];
const LINE={name:0,tag:1,good:[2,3],bad:[4,5],great:[6],brill:[7],idle:[8]};
function line(kind,seed=0,c=coach()){
  const at=LINE[kind],i=Array.isArray(at)?at[Math.abs(seed)%at.length]:at;
  return COACH_LINES[c.id][i].split('|')[langIndex()];
}
// shipped as a data: image so it passes the page's Content-Security-Policy
function face(c,cls='face'){
  const src=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.bg[0]}"/><stop offset="1" stop-color="${c.bg[1]}"/></linearGradient><clipPath id="k"><rect width="96" height="96" rx="22"/></clipPath></defs><g clip-path="url(#k)"><rect width="96" height="96" fill="url(#g)"/><circle cx="48" cy="44" r="40" fill="#fff" opacity=".13"/>${c.art}</g></svg>`;
  return h('img',{class:cls,alt:line('name',0,c),draggable:'false',src:'data:image/svg+xml,'+encodeURIComponent(src)});
}
