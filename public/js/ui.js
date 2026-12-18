'use strict';
// SPDX-License-Identifier: Apache-2.0 | Copyright 2026 Kijanggoreng
// DOM helpers and home-made controls (no native select / checkbox / range / alert)
const $=s=>document.querySelector(s);
function h(tag,props,...kids){
  const e=document.createElement(tag);
  if(typeof props==='string')e.className=props;
  else for(const[k,v]of Object.entries(props||{})){if(k==='class')e.className=v;else if(k.startsWith('on'))e[k]=v;else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v)}
  e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e;
}
function svg(tag,attrs={},...kids){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);e.append(...kids);return e}
const ICONS={
  back:'M19 12H5M11 18l-6-6 6-6',gear:'M18.55 10.19L21.08 10.53L21.08 13.47L18.55 13.81L17.92 15.35L19.46 17.39L17.39 19.46L15.35 17.92L13.81 18.55L13.47 21.08L10.53 21.08L10.19 18.55L8.65 17.92L6.61 19.46L4.54 17.39L6.08 15.35L5.45 13.81L2.92 13.47L2.92 10.53L5.45 10.19L6.08 8.65L4.54 6.61L6.61 4.54L8.65 6.08L10.19 5.45L10.53 2.92L13.47 2.92L13.81 5.45L15.35 6.08L17.39 4.54L19.46 6.61L17.92 8.65zM12 9a3 3 0 100 6 3 3 0 000-6z',
  file:'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',paste:'M9 4h6v3H9zM9 5H6v16h12V5h-3M9 12h6M9 16h4',
  board:'M4 4h16v16H4zM4 12h16M12 4v16',edit:'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',robot:'M6 9h12v10H6zM12 9V5M9 13h.01M15 13h.01M10 16h4M3 13v3M21 13v3',
  book:'M5 4h6a2 2 0 011 1v15a2 2 0 00-2-1H5zM19 4h-6a2 2 0 00-1 1v15a2 2 0 012-1h5z',save:'M6 4h12v17l-6-4-6 4z',db:'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
  download:'M12 4v11M8 11l4 4 4-4M5 20h14',menu:'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',compass:'M12 3a9 9 0 100 18 9 9 0 000-18zM15.500 8.500l-2 5-5 2 2-5z',
  star:'M12 3l2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17l-5.600 3.300 1.200-6.300L3 9.600l6.300-.8z',left:'M15 18l-6-6 6-6',right:'M9 18l6-6-6-6',
  flip:'M7 4v15M3 15l4 4 4-4M17 20V5M13 9l4-4 4 4',copy:'M9 9h11v11H9zM5 15H4V4h11v1',share:'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7',
  trash:'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',close:'M6 6l12 12M18 6L6 18',check:'M5 13l4 4L19 7',down:'M6 9l6 6 6-6',search:'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5',
  globe:'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',info:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.500h.01',
  retry:'M4 12a8 8 0 108-8 8 8 0 00-6 3M4 3v5h5',play:'M7 5l12 7-12 7z',plus:'M12 5v14M5 12h14',minus:'M5 12h14',bulb:'M9 18h6M10 21h4M12 3a6 6 0 00-3 11v2h6v-2a6 6 0 00-3-11z',home:'M4 11l8-7 8 7M6 10v10h12V10'};
const icon=n=>svg('svg',{viewBox:'0 0 24 24',class:'ic'},svg('path',{d:ICONS[n]}));
const store={get(k,d){try{const v=localStorage.getItem('ca.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('ca.'+k,JSON.stringify(v))}catch(e){}}};

const DEFAULTS={lang:'en',theme:'wood',coach:'horse',talk:true,power:'cool',multipv:2,sound:true,volume:7,arrows:{best:true,threat:true,attack:false,last:true},coords:true,hints:true,anim:true,evalbar:true,showlines:true,autodb:true,username:document.body.dataset.user||'',level:4,pieces:'ana',move:'both',autoq:false,vibrate:false,notation:'text',net:'ask'};
const S=Object.assign({},DEFAULTS,store.get('set',{}));S.arrows=Object.assign({},DEFAULTS.arrows,S.arrows);
const saveSettings=()=>store.set('set',S);

function toast(msg){const e=h('div','t',msg);$('#toast').append(e);setTimeout(()=>e.remove(),3200)}
// bottom sheet / dialog
function sheet(title,body,cls=''){
  const close=()=>{wrap.remove()};
  const wrap=h('div',{class:'veil '+cls,onpointerdown:e=>{if(e.target===wrap)close()}},
    h('div','sheet',h('div','sheet-head',h('b',null,title),h('button',{class:'icon',onclick:close,'aria-label':t('a.close')},icon('close'))),h('div','sheet-body',body)));
  $('#layer').append(wrap);wrap.close=close;return wrap;
}
const closeSheets=()=>$('#layer').replaceChildren();
function confirmBox(title,text,yes,fn){const s=sheet(title,[h('p',null,text),h('button',{class:'cta',onclick:()=>{s.close();fn()}},yes)],'center')}
const toggle=(label,on,fn)=>{const b=h('button',{class:'field toggle'+(on?' on':''),role:'switch','aria-checked':String(on),onclick:()=>{on=!on;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on));fn(on)}},h('span',null,label),h('i'));return b};
const segment=(options,value,fn)=>{const w=h('div','segment');for(const[v,l]of options){const b=h('button',{class:v===value?'on':'',onclick:()=>{[...w.children].forEach(c=>c.classList.remove('on'));b.classList.add('on');fn(v)}},l);w.append(b)}return w};
function stepper(label,value,min,max,fn,step=1){
  const out=h('b',null,String(value));const move=d=>{value=Math.max(min,Math.min(max,value+d*step));out.textContent=value;fn(value)};
  return h('div','field',h('span',null,label),h('div','stepper',h('button',{onclick:()=>move(-1),'aria-label':'-'},icon('minus')),out,h('button',{onclick:()=>move(1),'aria-label':'+'},icon('plus'))));
}
// text box without a native input
function textbox(value,placeholder,onchange,multi){
  const e=h('div',{class:'textbox'+(multi?' multi':''),contenteditable:'true',spellcheck:'false','data-ph':placeholder,role:'textbox'});e.textContent=value;
  e.oninput=()=>{if(!e.textContent.trim()&&!multi)e.textContent='';onchange&&onchange(e.innerText.trim())};
  e.onpaste=ev=>{ev.preventDefault();document.execCommand('insertText',false,ev.clipboardData.getData('text/plain'))};
  if(!multi)e.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();e.blur()}};
  return e;
}
async function api(body){
  let r;try{r=await fetch('api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}
  catch(e){throw new Error(t('err.E_SERVER'))}
  let j;try{j=await r.json()}catch(e){throw new Error(t('err.E_CORE'))}
  if(!j.ok)throw new Error(errorText(j.error));return j;
}
function copyText(text){
  const fallback=()=>sheet(t('copy.t'),[h('p',null,t('copy.hold')),h('div','textbox multi selectable',text)]);
  if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>toast(t('copied')),fallback);else fallback();
}
function download(name,text){const a=h('a',{href:URL.createObjectURL(new Blob([text],{type:'application/x-chess-pgn'})),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}

const FIG={K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘'};
const fig=s=>S.notation==='fig'?s.replace(/^[KQRBN]/,c=>FIG[c]):s;
