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

const CLS={brilliant:'!!',great:'!',tricky:'!?',best:'★',excellent:'✓',good:'✓',book:'≡',inaccuracy:'?!',mistake:'?',miss:'✗',blunder:'??'};
const tag=c=>h('i',{class:'tag bg-'+c,'aria-label':t('cls.'+c)},CLS[c]);
const WEAK=['inaccuracy','mistake','miss','blunder'],NOTABLE=['brilliant','great','tricky','mistake','miss','blunder'];
const winw=e=>e.mate!=null?((e.mate===0?e.cp:e.mate)>0?100:0):100/(1+Math.exp(-.00368208*Math.max(-4000,Math.min(4000,e.cp))));
const evText=e=>!e?'…':e.mate===0?(e.cp>0?'1-0':'0-1'):e.mate!=null?(e.mate>0?'+':'-')+'M'+Math.abs(e.mate):(e.cp>0?'+':'')+(e.cp/100).toFixed(2);
const WORTH={p:1,n:3,b:3,r:5,q:9,k:0};
// Game accuracy: the average of the move accuracies, with sharp moments counting a bit more.
// The move curve comes from Lichess (https://lichess.org/page/accuracy). The three numbers below are fitted to
// accuracies published for 42 games (a local calibration script). This is an estimate, not any site's own formula.
// k: how hard a lost winning chance is punished. sharp: how much more a volatile moment weighs.
// low: share of the harmonic mean for a weak player (bad moves count more); it fades to nothing at 2500 Elo.
const ACC={k:0.0847,sharp:0.2734,low:0.1216};
const lowShare=elo=>ACC.low*Math.max(0,Math.min(1,(2500-(+elo||1500))/1600));
// Win chance here is capped at 10 pawns, so a forced mate never counts as a certain win.
const accWin=e=>winw({cp:e.mate!=null?((e.mate===0?e.cp:e.mate)>0?1000:-1000):Math.max(-1000,Math.min(1000,e.cp))});
const moveAccuracy=(before,after)=>after>=before?100:Math.max(0,Math.min(100,103.1668*Math.exp(-ACC.k*(before-after))-3.1669+1));
const spread=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/a.length)};
// wins: White's win chance for every position in order. whiteFirst: who made the first move. elos: [white, black].
function gameAccuracy(wins,whiteFirst,elos=[]){
  const n=wins.length-1,size=Math.max(2,Math.min(8,Math.floor(n/10)));
  const windows=Array(Math.max(0,Math.min(size,wins.length)-2)).fill(wins.slice(0,size));
  for(let i=0;i+size<=wins.length;i++)windows.push(wins.slice(i,i+size));
  const sum=[0,0],total=[0,0],inverse=[0,0],moves=[0,0];
  for(let i=0;i<n;i++){const c=(i%2===0)===whiteFirst?0:1,w=wins[i],x=wins[i+1];
    const weight=Math.pow(Math.max(.5,Math.min(12,spread(windows[i]))),ACC.sharp);
    const acc=c?moveAccuracy(100-w,100-x):moveAccuracy(w,x);
    sum[c]+=weight*acc;total[c]+=weight;inverse[c]+=1/Math.max(1,acc);moves[c]++}
  return[0,1].map(c=>{if(!moves[c])return null;const share=lowShare(elos[c]);
    return(1-share)*sum[c]/total[c]+share*moves[c]/inverse[c]});
}
const overEval=p=>p.over==='mate'?{cp:p.fen.split(' ')[1]==='w'?-100000:100000,mate:0,lines:[]}:p.over?{cp:0,mate:null,lines:[]}:null;
// Label settings, separate from accuracy. curve: how flat the win chance is for club players (a flatter curve makes
// swings in already decided positions count). great: lead over the second line. slip: the opponent's loss that makes
// a following error a miss. same: a loss this small still counts as best. Fitted with a local calibration script.
const CLASSIFY={band:[2,5,10,20],miss:10,bookPly:10,curve:.0055,great:5,slip:8,same:0,plain:1,edge:25};
const clsWin=e=>100/(1+Math.exp(-CLASSIFY.curve*Math.max(-1000,Math.min(1000,e.mate!=null?((e.mate===0?e.cp:e.mate)>0?1000:-1000):e.cp))));
// "tricky": not the best move, only a little worse, but it sets a problem (a sacrifice or a new fork)
const isTricky=(m,after,sac,prev)=>{const to=m.uci.slice(2,4);
  if(prev&&m.san.includes('x')&&prev.uci.slice(2,4)===to)return false; // a plain recapture
  return sac||(after.threats||[]).filter(x=>x[2]==='t'&&x[0]===to).length>=2};

// Game rating: how this game went compared with what is usual at the player's rating, so it moves up or down
// from the rating in the PGN. Without one, it comes from accuracy alone. An estimate fitted on very few games.
function gameRating(acc,elo){
  const own=+elo,value=own?own+30*(acc-(68+(own-900)*.01)):3000*Math.pow(acc/100,4)+200;
  return Math.round(Math.max(100,Math.min(3400,value))/50)*50;
}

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
    this.moves.forEach((m,i)=>{m.cls=this.judge(this.positions[i],m,this.positions[i+1],this.moves.slice(0,i+1).every(x=>x.book),this.moves[i-1]);
      // the opening list only names the main lines; a sound move right after theory is still theory
      if(i<CLASSIFY.bookPly&&['best','excellent','good','inaccuracy'].includes(m.cls)&&m.drop<10&&this.moves.slice(0,i).every(x=>x.cls==='book'))m.cls='book'});
  }
  judge(before,m,after,theory,prev){
    const a0=before.ev,a1=after.ev;if(!a0||!a1)return theory?'book':null;
    const side=before.fen.split(' ')[1]==='w',own=e=>side?clsWin(e):100-clsWin(e),a=own(a0),c=own(a1),best=a0.lines[0];
    const top=best&&best.pv[0]===m.uci,drop=top?0:Math.max(0,a-c);
    let sac=false;const reply=a1.lines[0]&&a1.lines[0].pv[0],to=m.uci.slice(2,4);
    if(reply&&reply.slice(2,4)===to){const mine=WORTH[(fenMap(after.fen)[to]||'k').toLowerCase()],got=m.san.startsWith('O-')?0:WORTH[(fenMap(before.fen)[to]||(m.san.includes('x')?'p':'k')).toLowerCase()];sac=mine-got>=2}
    m.drop=drop;
    // being "in the book" does not excuse a clearly losing move (opening traps)
    if(theory&&drop<10)return'book';
    if(sac&&drop<2&&c>=50&&a<85)return'brilliant';
    // great: the only move that keeps the result. A plain recapture is too obvious to count.
    const recapture=prev&&prev.san.includes('x')&&m.san.includes('x')&&prev.uci.slice(2,4)===m.uci.slice(2,4);
    if(top&&a0.lines.length>1&&!(CLASSIFY.plain&&recapture)){const second=own(a0.lines[1]),zone=w=>w<CLASSIFY.edge?0:w>100-CLASSIFY.edge?2:1;
      if(a-second>=CLASSIFY.great&&(!CLASSIFY.edge||zone(a)>zone(second)))return'great'}
    // the opponent just slipped and this move only hands that gain back
    if(prev&&prev.drop>=CLASSIFY.slip&&drop>=CLASSIFY.miss&&c>=a-prev.drop-10)return'miss';
    const cls=top||drop<CLASSIFY.same?'best':drop<CLASSIFY.band[0]?'excellent':drop<CLASSIFY.band[1]?'good':drop<CLASSIFY.band[2]?'inaccuracy':drop<CLASSIFY.band[3]?'mistake':'blunder';
    return(cls==='good'||cls==='inaccuracy')&&isTricky(m,after,sac,prev)?'tricky':cls;
  }
  phase(i){
    if(i<20)return 0;const P=Object.values(fenMap(this.positions[i].fen));
    const mat=w=>P.filter(c=>(c===c.toUpperCase())===w&&c.toLowerCase()!=='p').reduce((s,c)=>s+WORTH[c.toLowerCase()],0);
    return mat(true)<=13&&mat(false)<=13?2:1;
  }
  stats(){
    const side=()=>({count:{},n:0}),r=[side(),side()];
    this.moves.forEach((m,i)=>{if(!m.cls)return;const s=r[this.white(i)?0:1];s.count[m.cls]=(s.count[m.cls]||0)+1;s.n++});
    // accuracy needs the whole line, so a game or phase shows nothing until all its positions are analysed
    const elos=[this.headers.WhiteElo,this.headers.BlackElo];
    const accuracy=(from,to)=>{const p=this.positions.slice(from,to+1);
      return p.length>1&&p.every(x=>x.ev)?gameAccuracy(p.map(x=>accWin(x.ev)),this.white(from),elos):[null,null]};
    const phases=this.moves.map((m,i)=>this.phase(i)),total=accuracy(0,this.moves.length);
    const byPhase=[0,1,2].map(k=>phases.includes(k)?accuracy(phases.indexOf(k),phases.lastIndexOf(k)+1):[null,null]);
    // tactics: captures, checks and positions with one clearly best move. strategy: the quiet rest. Book moves count in neither.
    const skill=[[[],[]],[[],[]]];
    this.moves.forEach((m,i)=>{const p=this.positions[i],q=this.positions[i+1];if(!m.cls||m.cls==='book'||!p.ev||!q.ev)return;
      const w=this.white(i),own=e=>w?accWin(e):100-accWin(e),l=p.ev.lines;
      const sharp=/[x+#]/.test(m.san)||(l.length>1&&own(l[0])-own(l[1])>=10);
      skill[w?0:1][sharp?0:1].push(moveAccuracy(own(p.ev),own(q.ev)))});
    const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
    return r.map((s,c)=>{const acc=total[c];return{count:s.count,acc,phase:byPhase.map(p=>p[c]),tactics:mean(skill[c][0]),strategy:mean(skill[c][1]),
      rating:acc==null||s.n<8?null:gameRating(acc,c?this.headers.BlackElo:this.headers.WhiteElo)}});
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
