'use strict';
// SPDX-License-Identifier: Apache-2.0 | Copyright 2026 Kijanggoreng
// background analysis: a single polite queue, the position on screen goes first
const POWER={cool:{movetime:250,deep:900,threads:1,hash:32,batch:3,rest:450,nice:true},
  balanced:{movetime:600,deep:1800,threads:Math.min(2,+document.body.dataset.cpu),hash:128,batch:3,rest:120,nice:true},
  fast:{movetime:1200,deep:4000,threads:Math.max(1,+document.body.dataset.cpu-1),hash:256,batch:4,rest:0,nice:false}};
const power=()=>POWER[S.power]||POWER.cool;
const engineSet=(extra={})=>{const p=power();return{movetime:p.movetime,threads:p.threads,hash:p.hash,multipv:S.multipv,nice:p.nice,...extra}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// every engine call queues here so two engines never run at once
let engineChain=Promise.resolve();
function engineCall(fens,set){const run=()=>api({action:'eval',fens,set});const p=engineChain.then(run,run);engineChain=p.catch(()=>{});return p}

const Analyzer={
  game:null,token:0,paused:false,error:'',onUpdate:()=>{},
  start(game){this.game=game;this.error='';const t=++this.token;this.loop(t)},
  stop(){this.token++;this.game=null},
  // order of work: current position, then the whole game, then deeper on the weak moves
  next(){
    const g=this.game,cfg=power(),cur=g.current();
    if(cur&&!cur.over&&!cur.ev)return{items:[cur],time:cfg.movetime};
    const v=g.vari[g.vari.length-1];if(v&&!v.from.over&&!v.from.ev)return{items:[v.from],time:cfg.movetime};
    const todo=g.positions.filter(p=>!p.ev&&!p.over);
    if(todo.length)return{items:todo.slice(0,cfg.batch),time:cfg.movetime};
    const weak=i=>['inaccuracy','mistake','miss','blunder'].includes(g.moves[i]&&g.moves[i].cls);
    for(let i=0;i<g.moves.length;i++)if(weak(i))for(const p of[g.positions[i],g.positions[i+1]])if(!p.over&&!p.deep)return{items:[p],time:cfg.deep,deep:true};
    if(cur&&!cur.over&&!cur.deep&&!g.moves.length)return{items:[cur],time:cfg.deep,deep:true};
    return null;
  },
  progress(){const g=this.game;if(!g)return[0,0];const all=g.positions.filter(p=>!p.over);return[all.filter(p=>p.ev).length,all.length]},
  async loop(t){
    while(t===this.token){
      if(this.paused||document.hidden||this.error){await sleep(500);continue}
      const job=this.next();if(!job){await sleep(600);continue}
      try{
        const j=await engineCall(job.items.map(p=>p.fen),engineSet({movetime:job.time}));if(t!==this.token)return;
        job.items.forEach((p,i)=>{const r=j.results[i];if(!r)return;p.ev=r;if(job.deep)p.deep=true});
        this.game.engine=j.engine||this.game.engine;this.game.classify();this.onUpdate();
        await sleep(j.results.every(r=>r.cached)?20:power().rest);
      }catch(e){if(t!==this.token)return;this.error=e.message;this.onUpdate()}
    }
  },
  retry(){this.error=''}
};

const CLS={brilliant:'!!',great:'!',best:'★',excellent:'✓',good:'✓',book:'≡',inaccuracy:'?!',mistake:'?',miss:'✗',blunder:'??'};
const tag=c=>h('i',{class:'tag bg-'+c,'aria-label':t('cls.'+c)},CLS[c]);
const WEAK=['inaccuracy','mistake','miss','blunder'],NOTABLE=['brilliant','great','mistake','miss','blunder'];
const winw=e=>e.mate!=null?((e.mate===0?e.cp:e.mate)>0?100:0):100/(1+Math.exp(-.00368208*Math.max(-4000,Math.min(4000,e.cp))));
const evText=e=>!e?'…':e.mate===0?(e.cp>0?'1-0':'0-1'):e.mate!=null?(e.mate>0?'+':'-')+'M'+Math.abs(e.mate):(e.cp>0?'+':'')+(e.cp/100).toFixed(2);
const WORTH={p:1,n:3,b:3,r:5,q:9,k:0};
const overEval=p=>p.over==='mate'?{cp:p.fen.split(' ')[1]==='w'?-100000:100000,mate:0,lines:[]}:p.over?{cp:0,mate:null,lines:[]}:null;

class Game{
  constructor(data){
    this.headers=data.headers||{};this.start=data.start;this.moves=data.moves;this.positions=data.positions;this.ply=0;this.vari=[];this.engine='';
    this.positions.forEach(p=>p.ev=overEval(p));
  }
  name(white){return this.headers[white?'White':'Black']||t(white?'white':'black')}
  white(i){return this.positions[i].fen.split(' ')[1]==='w'}
  current(){return this.vari.length?this.vari[this.vari.length-1].pos:this.positions[this.ply]}
  lastMove(){return this.vari.length?this.vari[this.vari.length-1].move:this.moves[this.ply-1]}
  label(i){const n=+this.positions[i].fen.split(' ')[5];return n+(this.white(i)?'. ':'... ')+this.moves[i].san}
  openingAt(ply){for(let i=ply;i>=0;i--)if(this.positions[i].opening)return this.positions[i].opening;return''}
  classify(){
    this.moves.forEach((m,i)=>{m.cls=this.judge(this.positions[i],m,this.positions[i+1],this.moves.slice(0,i+1).every(x=>x.book))});
  }
  judge(before,m,after,theory){
    const a0=before.ev,a1=after.ev;if(!a0||!a1)return theory?'book':null;
    const side=before.fen.split(' ')[1]==='w',own=e=>side?winw(e):100-winw(e),a=own(a0),c=own(a1),best=a0.lines[0];
    const top=best&&best.pv[0]===m.uci,drop=top?0:Math.max(0,a-c);
    let sac=false;const reply=a1.lines[0]&&a1.lines[0].pv[0],to=m.uci.slice(2,4);
    if(reply&&reply.slice(2,4)===to){const mine=WORTH[(fenMap(after.fen)[to]||'k').toLowerCase()],got=m.san.startsWith('O-')?0:WORTH[(fenMap(before.fen)[to]||(m.san.includes('x')?'p':'k')).toLowerCase()];sac=mine-got>=2}
    m.drop=drop;
    // being "in the book" does not excuse a clearly losing move (opening traps)
    if(theory&&drop<10)return'book';
    if(sac&&drop<2&&c>=50&&a<97)return'brilliant';
    if(top&&a0.lines.length>1&&a-own(a0.lines[1])>=15)return'great';
    if(a>=75&&drop>=10&&c>=40)return'miss';
    return drop<.5?'best':drop<2?'excellent':drop<5?'good':drop<10?'inaccuracy':drop<20?'mistake':'blunder';
  }
  phase(i){
    if(i<20)return 0;const P=Object.values(fenMap(this.positions[i].fen));
    const mat=w=>P.filter(c=>(c===c.toUpperCase())===w&&c.toLowerCase()!=='p').reduce((s,c)=>s+WORTH[c.toLowerCase()],0);
    return mat(true)<=13&&mat(false)<=13?2:1;
  }
  stats(){
    const side=()=>({count:{},all:[],phase:[[],[],[]]}),r=[side(),side()];
    this.moves.forEach((m,i)=>{if(!m.cls)return;const s=r[this.white(i)?0:1];s.count[m.cls]=(s.count[m.cls]||0)+1;
      const acc=m.cls==='book'?100:Math.max(0,Math.min(100,103.17*Math.exp(-.04354*(m.drop||0))-3.17));s.all.push(acc);s.phase[this.phase(i)].push(acc)});
    const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
    return r.map(s=>{const acc=avg(s.all);return{count:s.count,acc,phase:s.phase.map(avg),
      // rough estimate mapped from accuracy, not an official rating
      rating:acc==null||s.all.length<8?null:Math.round(Math.max(100,Math.min(2800,3000*Math.pow(acc/100,4)+200))/50)*50}});
  }
  pgn(){
    const hd=Object.entries(this.headers).filter(([k])=>k!=='FEN'&&k!=='SetUp').map(([k,v])=>`[${k} "${v}"]`);
    if(!this.start.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w'))hd.push('[SetUp "1"]',`[FEN "${this.start}"]`);
    let t='';this.moves.forEach((m,i)=>{if(this.white(i))t+=this.positions[i].fen.split(' ')[5]+'. ';else if(!i)t+=this.positions[0].fen.split(' ')[5]+'... ';t+=m.san+' '});
    return hd.join('\n')+(hd.length?'\n\n':'')+t+(this.headers.Result||'*')+'\n';
  }
}
// "B17 Caro-Kann Defense: Karpov Variation, Modern" -> {eco, family, variation}
function openingParts(s){
  if(!s)return null;const eco=s.slice(0,3),name=s.slice(4),[family,rest]=name.split(': ');
  // opening names stay in English (the international standard) except in Indonesian, which reorders them
  const tr=x=>S.lang!=='id'?x:x.replace(/^(.*) Variation$/,'Variasi $1').replace(/^(.*) Attack$/,'Serangan $1').replace(/^(.*) Defense$/,'Pertahanan $1').replace(/^(.*) Gambit$/,'Gambit $1').replace(/^(.*) Main Line$/,'Jalur Utama $1').replace(/^Main Line$/,'Jalur Utama');
  return{eco,family,variation:rest?rest.split(', ').map(tr).join(' · '):''};
}
