'use strict';
// screens and interaction. SPDX-License-Identifier: Apache-2.0 | Copyright 2026 Kijanggoreng
const main=$('#main'),nav=$('#nav');
let game=null,view=null,board=null,review=null,practice=null,playing=0,retryAt=null;
applyLanguage();

/* ---------- navigation ---------- */
const history_=[];
function go(name,arg,noPush){
  if(view&&view!==name&&!noPush)history_.push(view);
  view=name;closeSheets();playing++;review=null;board=null;
  if(name!=='game')retryAt=null;if(name!=='practice')practice=null;
  main.replaceChildren();nav.replaceChildren();nav.hidden=true;$('#depth').hidden=true;$('#progress').className='';main.scrollTop=0;
  $('#back').style.visibility=name==='home'?'hidden':'visible';
  $('#title').textContent=name==='home'?'ChessAna':t('title.'+name);$('#back').setAttribute('aria-label',t('a.back'));$('#gear').setAttribute('aria-label',t('title.settings'));
  if(game&&(name==='game'||name==='review')&&Analyzer.game!==game)Analyzer.start(game);
  SCREENS[name](arg);
}
function back(){const p=history_.pop()||'home';go((p==='game'&&!game)?'home':p,undefined,true)}
$('#back').append(icon('back'));$('#back').onclick=back;
history.pushState(1,'');
addEventListener('popstate',()=>{if($('#layer').childElementCount){closeSheets();history.pushState(1,'')}else if(view!=='home'){back();history.pushState(1,'')}else history.back()});
$('#gear').append(icon('gear'));$('#gear').onclick=()=>view!=='settings'&&go('settings');

/* ---------- loading games ---------- */
async function openPGN(text,opts={}){
  if(!text||!text.trim())return toast(t('pgn.empty'));
  let data;try{data=await api({action:'parse',pgn:text})}catch(e){return sheet(t('pgn.bad'),h('p',null,e.message),'center')}
  game=new Game(data);game.pgnText=text;
  const me=S.username.trim().toLowerCase();
  game.flip=!!me&&(game.headers.Black||'').toLowerCase()===me;
  if(opts.ply!=null)game.ply=Math.min(opts.ply,game.moves.length);
  game.classify();
  if(game.moves.length){store.set('last',{pgn:text,title:titleOf(game)});
    if(S.autodb&&/^(1-0|0-1|1\/2-1\/2)$/.test(game.headers.Result||''))api({action:'import',pgn:game.pgn()}).then(()=>exploreCache.clear()).catch(()=>{})}
  Analyzer.start(game);Sound.play('start');
  go(opts.screen||(game.moves.length?'review':'game'));
}
const titleOf=g=>g.moves.length?`${g.name(true)} – ${g.name(false)} ${g.headers.Result||''}`.trim():t('game.free');
function splitGames(text){return text.replace(/\r/g,'').split(/\n(?=\[Event )/).filter(s=>s.trim())}
function pickGame(text){
  const games=splitGames(text);if(games.length<2)return openPGN(text);
  const tagv=(g,k)=>(g.match(new RegExp('\\['+k+' "([^"]*)"'))||[])[1]||'?';
  sheet(t('pgn.many',{n:games.length}),h('div','list',games.slice(0,200).map(g=>h('button',{class:'item',onclick:()=>openPGN(g)},
    h('b',null,`${tagv(g,'White')} – ${tagv(g,'Black')}`),h('small',null,`${tagv(g,'Result')} · ${tagv(g,'Date')}`)))));
}
let fileUse='game';
const chooseFile=use=>{fileUse=use;const f=$('#file');f.value='';f.click()};
$('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(fileUse==='db')return importFile(f);
  if(f.size>3e6)return confirmBox(t('file.bigT'),t('file.big'),t('file.import'),()=>{go('database');importFile(f)});
  pickGame(await f.text())};
function pasteSheet(){
  const box=textbox('',t('pgn.ph'),null,true);
  const s=sheet(t('home.paste'),[box,h('div','row',
    h('button',{class:'btn',onclick:async()=>{try{box.textContent=await navigator.clipboard.readText()}catch(e){toast(t('pgn.hold'))}}},icon('paste'),t('pgn.clip')),
    h('button',{class:'cta',onclick:()=>{const text=box.innerText;if(!text.trim())return toast(t('pgn.empty'));s.close();pickGame(text)}},t('a.analyze')))]);
}

/* ---------- home ---------- */
function card(ic,title,sub,fn,cls=''){return h('button',{class:'card '+cls,onclick:fn},icon(ic),h('b',null,title),h('small',null,sub))}
function homeScreen(){
  const c=coach(),last=store.get('last',null);
  const drop=h('button',{class:'drop',onclick:()=>chooseFile('game')},h('span','drop-ic',icon('file')),h('b',null,t('home.open')),h('small',null,t('home.drop')));
  main.append(h('div','page',
    h('div','coach big',face(c),h('div','bubble',h('b',null,t('home.hello',{name:line('name')})),h('div',null,t('home.sub')))),
    drop,
    h('div','row',h('button',{class:'btn grow',onclick:pasteSheet},icon('paste'),t('home.paste')),h('button',{class:'btn grow',onclick:()=>openPGN('*',{screen:'game'})},icon('board'),t('home.free'))),
    last&&h('button',{class:'resume',onclick:()=>openPGN(last.pgn)},icon('play'),h('span',null,h('small',null,t('home.resume')),h('b',null,last.title))),
    h('div','grid',
      card('robot',t('title.practice'),t('card.practice'),()=>go('practice')),
      card('edit',t('title.editor'),t('card.editor'),()=>go('editor')),
      card('book',t('card.openingsT'),t('card.openings'),()=>go('openings')),
      card('db',t('title.database'),t('card.database'),()=>go('database')),
      card('save',t('title.saved'),t('card.saved'),()=>go('saved')),
      card('gear',t('title.settings'),t('card.settings'),()=>go('settings'))),
    h('button',{class:'langpill',onclick:()=>languageSheet()},icon('globe'),LANGS[langIndex()][1])
  ));
}
document.addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('dragging')});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('dragging')});
document.addEventListener('drop',async e=>{e.preventDefault();document.body.classList.remove('dragging');const f=e.dataTransfer.files[0];if(f)pickGame(await f.text())});

/* ---------- analysis screen ---------- */
let ui={},tab='moves';
function gameScreen(){
  if(!game)return homeScreen();
  board=new Board({onMove:userMove});board.flip=game.flip;
  ui={coach:h('div','coach'),bar:h('div','evalbar',h('i'),h('b')),lines:h('div','englines'),top:h('div','who'),bot:h('div','who'),name:h('button',{class:'opening',onclick:()=>setTab('explore')}),panel:h('div','panel')};
  const chips=h('div','chips',[['best',t('arrow.best')],['threat',t('arrow.threat')],['attack',t('arrow.attack')]].map(([k,l])=>h('button',{class:'chipbtn k-'+k+(S.arrows[k]?' on':''),onclick:e=>{S.arrows[k]=!S.arrows[k];e.currentTarget.classList.toggle('on',S.arrows[k]);saveSettings();update()}},h('i'),l)));
  const tabs=h('div','tabs',[['moves',t('tab.moves')],['explore',t('tab.explore')],['graph',t('tab.graph')]].map(([k,l])=>h('button',{'data-tab':k,onclick:()=>setTab(k)},l)));
  ui.tabs=tabs;
  main.append(h('div','game',h('div','left',ui.coach,ui.bar,ui.lines,ui.top,board.el,ui.bot,chips),h('div','right',ui.name,tabs,ui.panel)));
  nav.hidden=false;
  const item=(ic,l,fn,cls='')=>h('button',{class:cls,onclick:fn},icon(ic),h('span',null,l));
  nav.append(item('menu',t('nav.options'),optionsSheet),item('compass',t('tab.explore'),()=>{setTab('explore');ui.panel.scrollIntoView({behavior:'smooth'})}),
    item('star',t('nav.moment'),nextMoment,'star'),item('left',t('nav.prev'),prev),item('right',t('nav.next'),next));
  update(true);
}
function setTab(t){tab=t;update()}
function jump(p){game.ply=Math.max(0,Math.min(game.moves.length,p));game.vari=[];retryAt=null;board.drawn=[];playing++;update(true)}
function prev(){playing++;if(game.vari.length){game.vari.pop();board.drawn=[];update(true)}else jump(game.ply-1)}
function next(){if(!game.vari.length&&game.ply<game.moves.length)jump(game.ply+1)}
function nextMoment(){const i=game.moves.findIndex((m,i)=>i>=game.ply&&NOTABLE.includes(m.cls));if(i<0){toast(t('moment.none'));return jump(game.moves.length)}jump(i+1)}
// play one move (from the board, the explorer or an engine line)
let stepping=false;
async function userMove(u,asVariation){
  if(stepping)return;
  if(!asVariation&&!game.vari.length&&game.moves[game.ply]&&game.moves[game.ply].uci===u&&!retryAt)return jump(game.ply+1);
  stepping=true;const g=game;
  try{const from=g.current(),j=await api({action:'step',fen:from.fen,move:u});if(g!==game||from!==g.current())return;
    j.pos.ev=overEval(j.pos);g.vari.push({move:j.move,pos:j.pos,from});board.drawn=[];update(true)}
  catch(e){toast(e.message)}finally{stepping=false}
}
async function playLine(pv,count=6){
  const t=++playing;
  for(const u of pv.slice(0,count)){await userMove(u,true);await sleep(750);if(t!==playing||view!=='game')return}
}
function retryMove(i){game.ply=i;game.vari=[];retryAt={i};playing++;update(true)}
function showBetter(i){game.ply=i;game.vari=[];retryAt=null;const m=game.moves[i],best=game.positions[i].ev?.lines[0]?.pv[0];
  board.drawn=[[m.uci.slice(0,2),m.uci.slice(2,4),'played']];if(best)board.drawn.push([best.slice(0,2),best.slice(2,4),'best']);playing++;update(true)}

let lastShown='';
function update(sound){
  if(view==='review')return drawReview();
  if(view!=='game'||!board)return;
  const g=game,pos=g.current(),move=g.lastMove(),v=g.vari[g.vari.length-1];
  if(v&&v.pos.ev)v.move.cls=g.judge(v.from,v.move,v.pos,v.move.book);
  const cls=move?.cls,retry=retryAt&&!g.vari.length;
  const arrows=[];
  for(const[a,b,k]of pos.threats){if(k==='t'&&S.arrows.threat)arrows.push([a,b,'threat']);if(k==='a'&&S.arrows.attack)arrows.push([a,b,'attack'])}
  const best=pos.ev?.lines[0]?.pv[0];
  if(S.arrows.best&&best&&!retryAt&&!board.drawn.length)arrows.push([best.slice(0,2),best.slice(2,4),'best']);
  board.flip=g.flip;
  const sel=board.sel;board.state={fen:pos.fen,last:S.arrows.last?move?.uci:'',cls,legal:pos.legal,arrows,check:pos.check};board.sel=sel&&lastShown===pos.fen?sel:null;board.draw();
  if(sound){board.sel=null;if(move&&lastShown!==pos.fen)Sound.forMove(move.san,cls,pos.over);lastShown=pos.fen}

  const ev=pos.ev;ui.bar.hidden=!S.evalbar;ui.lines.hidden=!S.showlines;ui.bar.firstChild.style.width=(ev?winw(ev):50)+'%';ui.bar.lastChild.textContent=evText(ev);
  ui.lines.replaceChildren();
  for(let i=0;i<S.multipv;i++){const L=ev?.lines[i];
    if(retry||(!L&&(pos.over||ev)))continue;
    ui.lines.append(L?h('button',{class:'eline',onclick:()=>playLine(L.pv)},h('b',{class:(L.mate??L.cp)<0?'neg':''},evText(L)),h('span',null,numbered(pos.fen,L.san))):h('div','eline wait',h('b',null,'…'),h('span',null,t('eng.wait'))))}
  const who=(el,white)=>{const P=Object.values(fenMap(pos.fen)),sum=w=>P.filter(c=>(c===c.toUpperCase())===w).reduce((s,c)=>s+WORTH[c.toLowerCase()],0),d=sum(white)-sum(!white);
    el.replaceChildren(...[h('i',white?'dot w':'dot'),h('span',null,g.name(white)),d>0&&h('small',null,'+'+d),pos.fen.split(' ')[1]===(white?'w':'b')&&!pos.over&&h('em',null,t('turn'))].filter(Boolean))};
  who(ui.top,g.flip);who(ui.bot,!g.flip);
  drawCoach(pos,move,cls,retry);drawOpening();drawPanel();drawProgress();
}
function numbered(fen,sans){let n=+fen.split(' ')[5]||1,w=fen.split(' ')[1]!=='b';return sans.map((s,i)=>{const t=(w?n+'. ':i===0?n+'… ':'')+fig(s);if(!w)n++;w=!w;return t}).join(' ')}
function drawCoach(pos,move,cls,retry){
  const g=game,c=coach(),b=h('div','bubble'),say=(kind,seed)=>S.talk?line(kind,seed):'';
  const btn=(l,ic,fn)=>h('button',{class:'mini',onclick:fn},icon(ic),l);
  const headline=(text,extra)=>h('div','headline',extra,h('span',null,text),h('em','eval',evText(pos.ev)));
  const v=g.vari[g.vari.length-1],i=g.ply-1;
  if(retry){b.append(headline(t('retry.title'),null),h('div',null,t('retry.find')),
    h('div','row',btn(t('nav.hint'),'bulb',()=>{const u=pos.ev?.lines[0]?.pv[0];if(!u)return toast(t('wait.calc'));board.sel=u.slice(0,2);board.draw()}),btn(t('a.cancel'),'close',()=>jump(g.ply+1))))}
  else if(!move){b.append(headline(g.moves.length?t('start.pos'):t('board.ready'),null),h('div',null,g.moves.length?say('idle'):t('board.free')))}
  else{
    const label=v?v.move.san:g.label(i);
    b.append(headline(cls?`${label} · ${t('cls.'+cls)}`:label,cls?tag(cls):null));
    if(retryAt&&v&&g.vari.length===1){
      const ok=cls&&!WEAK.includes(cls)&&cls!=='good';
      b.append(h('div',null,!cls?t('wait.calc'):[say(ok?'good':'bad',g.ply),t(ok?'retry.yes':'retry.no')].join(' ')),h('div','row',btn(t('retry.again'),'retry',()=>retryMove(g.ply)),btn(t('done'),'check',()=>jump(g.ply+1))));
    }else if(!cls)b.append(h('div','thinking',t('wait.calc')));
    else{
      const kind=cls==='brilliant'?'brill':cls==='great'?'great':WEAK.includes(cls)?'bad':'good';
      b.append(h('div',null,cls==='book'?t('theory'):say(kind,v?g.vari.length:i)));
      if(WEAK.includes(cls)){
        const before=v?v.from:g.positions[i],best=before.ev?.lines[0],punish=pos.ev?.lines[0];
        if(best)b.append(h('div','why',h('b','c-best',t('why.best')+' '),numbered(before.fen,best.san.slice(0,5))));
        if(punish)b.append(h('div','why',h('b','c-blunder',t('why.reply')+' '),numbered(pos.fen,punish.san.slice(0,5))));
        b.append(h('div','row',!v&&btn(t('retry.title'),'retry',()=>retryMove(i)),!v&&btn(t('why.right'),'check',()=>showBetter(i)),punish&&btn(t('why.punish'),'play',()=>playLine(punish.pv,5))));
      }
    }
    if(pos.over)b.append(h('div','why',t('over.'+pos.over)));
  }
  if(g.vari.length&&!retryAt&&g.moves.length)b.append(h('button',{class:'mini wide',onclick:()=>jump(g.ply)},icon('back'),t('why.backgame')));
  if(Analyzer.error)b.append(h('div','why c-blunder',Analyzer.error),btn(t('why.recalc'),'retry',()=>{Analyzer.retry();update()}));
  ui.coach.replaceChildren(face(c),b);
}
function currentOpening(){const g=game;for(let i=g.vari.length-1;i>=0;i--)if(g.vari[i].pos.opening)return g.vari[i].pos.opening;return g.openingAt(g.ply)}
function drawOpening(){
  const o=openingParts(currentOpening());
  ui.name.replaceChildren(icon('book'),o?h('span',null,h('b',null,o.family),h('small',null,`${o.variation||t('open.main')} · ${o.eco}`)):h('span',null,h('b',null,t('open.unknown'))));
}
function drawPanel(){
  for(const b of ui.tabs.children)b.classList.toggle('on',b.dataset.tab===tab);
  const p=ui.panel,g=game;
  if(tab==='explore')return drawExplore(p,g.current());
  if(tab==='graph'){const cv=graphCanvas(g,g.ply,jump);p.replaceChildren(g.moves.length?cv:h('p','muted',t('graph.none')));return}
  const list=h('div','moves');
  if(g.moves.length){
    g.moves.forEach((m,i)=>{if(g.white(i))list.append(h('span','num',g.positions[i].fen.split(' ')[5]+'.'));else if(!i)list.append(h('span','num',g.positions[0].fen.split(' ')[5]+'.'),h('span'));
      list.append(h('button',{class:i+1===g.ply&&!g.vari.length?'on':'',onclick:()=>jump(i+1)},fig(m.san),NOTABLE.includes(m.cls)||m.cls==='inaccuracy'?tag(m.cls):null))});
  }
  const extra=g.vari.length?h('div','variline',h('b',null,t('var')+' '),g.vari.map(v=>v.move.san).join(' ')):null;
  p.replaceChildren(...[extra,g.moves.length?list:(!extra&&h('p','muted',t('moves.none')))].filter(Boolean));
  const on=list.querySelector('.on');if(on)p.scrollTop=on.offsetTop-p.offsetTop-p.clientHeight/2;
}
const exploreCache=new Map();
function drawExplore(p,pos){
  const data=exploreCache.get(pos.fen);
  if(!data){p.replaceChildren(h('p','muted',t('exp.loading')));exploreCache.set(pos.fen,{loading:true});
    api({action:'explore',fen:pos.fen}).then(j=>{exploreCache.set(pos.fen,j);if(view==='game'&&tab==='explore'&&game.current().fen===pos.fen)drawExplore(p,pos)})
      .catch(e=>{exploreCache.delete(pos.fen);p.replaceChildren(h('p','muted',e.message))});return}
  if(data.loading)return;
  const best=pos.ev?.lines[0],played=data.moves.filter(m=>m.w+m.d+m.b);
  const head=h('div','exp-head',
    h('b',null,data.total?t('exp.yes',{n:num(data.total)}):t(data.games?'exp.no':'exp.empty')),
    h('small',null,t('exp.stored',{n:num(data.games)})),
    best&&h('button',{class:'engine-pick',onclick:()=>userMove(best.pv[0])},icon('star'),h('span',null,t('exp.engine')+' ',h('b',null,best.san[0]),' ',h('em',null,evText(best)))));
  const rows=data.moves.map(m=>{const n=m.w+m.d+m.b,pc=x=>Math.round(x/n*100),o=openingParts(m.opening);
    return h('button',{class:'exp-row',onclick:()=>userMove(m.uci)},
      h('b',null,m.san,best&&best.pv[0]===m.uci?h('i','starmark','★'):null),
      h('span','exp-mid',h('small',null,o?[o.family,o.variation].filter(Boolean).join(': '):m.book?t('exp.theory'):''),
        n?h('span','wdl',[['w',m.w],['d',m.d],['b',m.b]].map(([k,x])=>{const s=h('i',k,pc(x)>=14?pc(x)+'%':'');s.style.width=x/n*100+'%';return s})):h('small','muted',t('exp.nogames'))),
      h('span','count',n?num(n):t('exp.book')))});
  const samples=played.slice(0,5).map(m=>m.game).filter(Boolean);
  p.replaceChildren(head,
    ...(rows.length?[h('div','legend',t('exp.legend')),...rows]:[]),
    ...(samples.length?[h('h4',null,t('exp.samples')),...samples.map(s=>h('button',{class:'item',onclick:()=>openSample(s,pos)},h('b',null,`${s.white||'?'} ${s.we?'('+s.we+')':''} – ${s.black||'?'} ${s.be?'('+s.be+')':''}`),h('small',null,`${s.result} · ${s.date||t('exp.nodate')}`)))]:[]),
    !data.games?h('button',{class:'cta',onclick:()=>chooseFile('db')},t('exp.import')):'');
}
function openSample(s,pos){
  let pgn=`[White "${s.white}"]\n[Black "${s.black}"]\n[Result "${s.result}"]\n[Date "${s.date}"]\n${s.fen?`[SetUp "1"]\n[FEN "${s.fen}"]\n`:''}\n`;pgn+=s.moves.trim()+' '+s.result;openPGN(pgn,{screen:'game'});
}
function graphCanvas(g,ply,onPick){
  const cv=h('canvas',{class:'graph',width:600,height:150}),x=cv.getContext('2d'),all=g.positions,n=Math.max(1,all.length-1),X=i=>i*600/n,Y=p=>144-(p.ev?winw(p.ev):50)*1.38;
  const css=k=>getComputedStyle(document.documentElement).getPropertyValue('--'+k);
  x.fillStyle='#403d39';x.fillRect(0,0,600,150);x.fillStyle='#f1efea';x.beginPath();x.moveTo(0,150);let last=75;
  all.forEach((p,i)=>{if(p.ev)last=Y(p);x.lineTo(X(i),last)});x.lineTo(600,last);x.lineTo(600,150);x.fill();
  x.fillStyle='#8886';x.fillRect(0,74,600,2);
  if(ply!=null){x.fillStyle='#38a7e8';x.fillRect(X(ply)-1.5,0,3,150)}
  g.moves.forEach((m,i)=>{if(NOTABLE.includes(m.cls)){x.fillStyle=css(m.cls);x.beginPath();x.arc(X(i+1),Y(all[i+1]),6,0,7);x.fill()}});
  cv.onclick=e=>onPick(Math.round(e.offsetX/cv.clientWidth*n));return cv;
}
function drawProgress(){
  const[d,t]=Analyzer.progress(),bar=$('#progress');bar.firstChild.style.width=t?d/t*100+'%':'0';bar.className=t&&d<t?'on':'';
  const dp=game?.current().ev?.depth,c=$('#depth');c.hidden=!dp||view!=='game';c.textContent='d'+dp;
}

/* ---------- options menu ---------- */
function linePgn(){
  if(!game.vari.length)return game.pgn();
  const g=new Game({headers:{...game.headers,Result:'*'},start:game.start,moves:[...game.moves.slice(0,game.ply),...game.vari.map(v=>v.move)],positions:[...game.positions.slice(0,game.ply+1),...game.vari.map(v=>({...v.pos}))]});
  return g.pgn();
}
function optionsSheet(){
  const it=(ic,l,fn)=>h('button',{class:'item ico',onclick:()=>{closeSheets();fn()}},icon(ic),h('b',null,l));
  sheet(t('nav.options'),h('div','list',
    it('flip',t('opt.flip'),()=>{game.flip=!game.flip;update()}),
    game.moves.length?it('star',t('opt.summary'),()=>go('review')):null,
    it('plus',t('opt.new'),()=>go('home')),
    it('edit',t('opt.edit'),()=>go('editor',game.current().fen)),
    it('robot',t('opt.practice'),()=>go('practice',game.current().fen)),
    it('save',t('a.save'),saveGame),
    it('share',t('opt.share'),()=>{const text=linePgn();if(navigator.share)navigator.share({title:titleOf(game),text}).catch(()=>{});else download('game.pgn',text)}),
    it('file',t('opt.download'),()=>download('game.pgn',linePgn())),
    it('copy',t('opt.pgn'),()=>copyText(linePgn())),
    it('copy',t('opt.fen'),()=>copyText(game.current().fen)),
    it('gear',t('title.settings'),()=>go('settings'))));
}
function saveGame(){
  const box=textbox(titleOf(game),t('save.name'));
  const s=sheet(t('save.title'),[box,h('button',{class:'cta',onclick:async()=>{try{await api({action:'save',id:String(Date.now()),title:box.textContent.trim()||titleOf(game),date:new Date().toLocaleString(S.lang),pgn:linePgn()});toast(t('save.ok'));s.close()}catch(e){toast(e.message)}}},t('a.save'))],'center');
}

/* ---------- review summary ---------- */
function reviewScreen(){if(!game)return homeScreen();review=h('div','page');main.append(review);drawReview()}
function drawReview(){
  if(!review)return;const g=game,[a,b]=g.stats(),[done,total]=Analyzer.progress(),me=g.flip?1:0;
  const bad=g.moves.filter((m,i)=>(g.white(i)?0:1)===me&&['blunder','mistake','miss'].includes(m.cls)).length;
  const say=Analyzer.error?Analyzer.error:done<total?t('rev.progress',{d:done,t:total}):bad?t('rev.bad',{n:bad}):t('rev.clean');
  const row=(label,x,mid,y,cls='')=>h('div','stat '+cls,h('div',null,label),h('div',null,x),h('div',null,mid),h('div',null,y));
  const num=(s,c)=>h('b','c-'+c,String(s.count[c]||0));
  const acc=(s,c)=>h('span','acc '+c,s.acc==null?'…':s.acc.toFixed(1));
  const grade=v=>v==null?h('span','muted','–'):tag(v>=90?'best':v>=80?'excellent':v>=70?'good':v>=55?'inaccuracy':v>=40?'mistake':'blunder');
  review.replaceChildren(
    h('div','coach',face(coach()),h('div','bubble',say)),
    graphCanvas(g,null,p=>{g.ply=p;g.vari=[];go('game')}),
    h('div','stats',
      row('',g.name(true),'',g.name(false),'names'),
      row(t('rev.player'),h('span','avatar w',g.name(true)[0]?.toUpperCase()),'',h('span','avatar',g.name(false)[0]?.toUpperCase())),
      row(t('rev.acc'),acc(a,'light'),'',acc(b,'')),
      Object.keys(CLS).map(c=>row(t('cls.'+c),num(a,c),tag(c),num(b,c))),
      row(t('rev.rating'),h('span','acc light',a.rating?String(a.rating):'–'),'',h('span','acc',b.rating?String(b.rating):'–')),
      h('h4',null,t('rev.phases')),
      [0,1,2].map(i=>row(t('phase.'+i),grade(a.phase[i]),'',grade(b.phase[i]))),
      ['tactics','strategy'].map(k=>row(t('skill.'+k),grade(a[k]),'',grade(b[k])))),
    h('p','muted',t('rev.note')),
    h('div','sticky',h('button',{class:'cta',onclick:()=>{g.ply=0;g.vari=[];tab='moves';go('game')}},t('rev.start'))));
  drawProgress();
}
Analyzer.onUpdate=()=>{if(view==='review')drawReview();else if(view==='game')update()};

/* ---------- opening library ---------- */
let openingList=null;
async function openingsScreen(){
  const out=h('div','list'),page=h('div','page');let q='';
  const render=()=>{if(!openingList)return;const words=q.toLowerCase().split(/\s+/).filter(Boolean);
    const hits=openingList.filter(o=>{const s=(o[0]+' '+o[1]).toLowerCase().replace(/-/g,' ');return words.every(w=>s.includes(w.replace(/-/g,' ')))});
    out.replaceChildren(h('small','muted',t('lib.count',{n:num(hits.length)})),...hits.slice(0,80).map(o=>{const p=openingParts(o[0]+' '+o[1]);
      return h('button',{class:'item',onclick:()=>openPGN(o[2]+' *',{screen:'game',ply:999})},h('b',null,p.family),h('span',null,p.variation||t('open.main')),h('small',null,`${o[0]} · ${o[2]}`))}))};
  page.append(textbox('',t('lib.search'),v=>{q=v;render()}),
    h('div','chips scroll',['Caro-Kann','Sicilian','French','Italian','Ruy Lopez',"Queen's Gambit","King's Indian",'London','Scandinavian'].map(n=>h('button',{class:'chipbtn',onclick:()=>{page.querySelector('.textbox').textContent=n;q=n;render()}},n))),out);
  main.append(page);
  try{openingList=openingList||(await api({action:'openings'})).list;render()}catch(e){toast(e.message)}
}

/* ---------- saved games ---------- */
async function savedScreen(){
  const page=h('div','page',h('p','muted',t('saved.loading')));main.append(page);
  try{const{list}=await api({action:'saved'});
    page.replaceChildren(...(list.length?list.map(s=>h('div','saved',h('button',{class:'item',onclick:()=>openPGN(s.pgn)},h('b',null,s.title),h('small',null,s.date)),
      h('button',{class:'icon','aria-label':t('a.delete'),onclick:()=>confirmBox(t('saved.del'),s.title,t('a.delete'),async()=>{await api({action:'unsave',id:s.id});go('saved',null,true)})},icon('trash')))):[h('div','empty',face(coach()),h('p',null,t('saved.none')))]));
  }catch(e){page.replaceChildren(h('p',null,e.message))}
}

/* ---------- game database ---------- */
let dbStatus=null,importing=false,poll=0;
const bytesText=b=>b<1048576?Math.max(1,Math.round(b/1024))+' KB':b<1073741824?(b/1048576).toFixed(b<1.05e7?1:0)+' MB':(b/1073741824).toFixed(2)+' GB';
function endMessage(job){
  if(!job)return;
  if(job.state==='error')return toast(errorText(job.error));
  const n=num(job.result?.added||0),stop=job.result?.stopped;
  if(job.state==='cancelled')return toast(t('dl.cancelled',{n}));
  if(!job.result?.added)return toast(t('dl.none'));
  toast(t(stop==='limit'?'dl.limit':stop==='space'?'dl.spacefull':'dl.done',{n}));
}
// live status of the background download; polls once a second while it is on screen
const fill=pct=>{const i=h('i');i.style.width=pct+'%';return i}; // inline style attributes are blocked by the CSP; CSSOM is fine
function jobCard(onEnd){
  const box=h('div','jobcard',{}),id=++poll;let was=false;box.hidden=true;
  const tick=async()=>{
    if(poll!==id||!box.isConnected)return;
    let j;try{j=await api({action:'dl_status'})}catch(e){return setTimeout(tick,3000)}
    const job=j.job,pr=j.progress||{added:0,read:0};
    if(!job||!['starting','running'].includes(job.state)){box.hidden=true;if(was){exploreCache.clear();onEnd&&onEnd(job)}return}
    was=true;box.hidden=false;const lim=+job.params.limit||1;
    box.replaceChildren(h('b',null,t('dl.running',{n:num(pr.added),r:num(pr.read)})),h('div','bar',fill(Math.min(100,pr.added/lim*100))),
      h('button',{class:'btn',onclick:()=>api({action:'dl_cancel'}).catch(e=>toast(e.message))},icon('close'),t('dl.cancel')));
    setTimeout(tick,1000);
  };
  setTimeout(tick,0);return box;
}
async function databaseScreen(){
  const count=h('b','bignum','…'),size=h('small',null,''),card=jobCard(job=>{endMessage(job);if(view==='database')go('database',null,true)});
  dbStatus=h('p','muted');
  main.append(h('div','page',h('div','dbcard',count,h('small',null,t('db.count')),size),card,
    h('button',{class:'drop',onclick:()=>go('download')},h('span','drop-ic',icon('download')),h('b',null,t('db.get')),h('small',null,t('db.get.sub'))),
    h('button',{class:'btn',onclick:()=>chooseFile('db')},icon('file'),t('db.import')),dbStatus,
    h('p','muted',t('db.about')),h('p','muted',t('db.online')),
    h('div','toggle-wrap',toggle(t('db.auto'),S.autodb,v=>{S.autodb=v;saveSettings()})),
    h('button',{class:'btn danger',onclick:()=>confirmBox(t('db.clear'),t('db.clearq'),t('a.delete'),async()=>{try{await api({action:'db_clear'});exploreCache.clear();toast(t('db.cleared'));go('database',null,true)}catch(e){toast(e.message)}})},icon('trash'),t('db.clear'))));
  try{const j=await api({action:'dbstats'});count.textContent=num(j.games);size.textContent=' · '+bytesText(j.bytes)+' '+t('db.size')}catch(e){dbStatus.textContent=e.message}
}
async function importFile(f){
  if(importing)return toast(t('db.busy'));importing=true;
  const say=text=>{if(dbStatus?.isConnected)dbStatus.textContent=text};
  let added=0,skipped=0,carry='',offset=0;const STEP=700000,dec=new TextDecoder();
  try{
    while(offset<f.size){
      carry+=dec.decode(await f.slice(offset,offset+STEP).arrayBuffer(),{stream:offset+STEP<f.size});offset+=STEP;
      let cut=offset<f.size?carry.lastIndexOf('\n[Event '):carry.length;
      if(cut<=0){if(carry.length>3e6)throw new Error(t('pgn.bad'));continue}
      const chunk=carry.slice(0,cut);carry=carry.slice(cut);
      const j=await api({action:'import',pgn:chunk});added+=j.added;skipped+=j.skipped;
      say(t('db.progress',{p:Math.min(100,Math.round(offset/f.size*100)),n:num(added)}));await sleep(80);
    }
    exploreCache.clear();say(t('db.done',{n:num(added),s:num(skipped)}));toast(t('db.done',{n:num(added),s:num(skipped)}));
    if(view==='database')go('database',null,true);else if(view==='game')update();
  }catch(e){say(e.message);toast(e.message)}
  importing=false;
}

/* ---------- download games (the only online feature) ---------- */
const DL_DEFAULT={source:'lichess_month',month:'2020-01',user:'',speeds:['blitz','rapid'],min_elo:1800,max_elo:0,limit:100000,max_mb:500,plies:40,rated:true,months:0,download_mb:500};
function monthsBack(){const d=new Date(),out=[];let y=d.getFullYear(),m=d.getMonth()-1;if(m<0){m=11;y--}
  for(;y>2013||(y===2013&&m>=0);){out.push([y,m+1]);if(--m<0){m=11;y--}}return out}
function monthSheet(cur,pick){
  const years=[...new Set(monthsBack().map(x=>x[0]))],list=monthsBack(),s=sheet(t('dl.month'),h('div','list',years.map(y=>h('div','yearrow',h('b',null,String(y)),
    h('div','months',list.filter(x=>x[0]===y).reverse().map(([,m])=>{const v=`${y}-${String(m).padStart(2,'0')}`;return h('button',{class:'mbtn'+(v===cur?' on':''),onclick:()=>{s.close();pick(v)}},String(m).padStart(2,'0'))}))))));
}
function downloadScreen(){
  const F=Object.assign({},DL_DEFAULT,store.get('dl',{})),save=()=>store.set('dl',F),page=h('div','page');
  const lab=(k,...x)=>h('h3',null,t(k),...x);
  const render=()=>{
    const month=F.source==='lichess_month',lich=F.source!=='chesscom_user';
    const presets=(key,list,fmt=x=>String(x))=>segment((list.includes(F[key])?list:[...list,F[key]].sort((a,b)=>a-b)).map(v=>[v,fmt(v)]),F[key],v=>{F[key]=v;save();sum()});
    const sum=()=>{const mb=Math.max(1,Math.round(F.limit*(F.plies*12+70)/1e6));summary.textContent=t('dl.summary',{n:num(F.limit),mb:num(F.max_mb?Math.min(mb,F.max_mb):mb)})};
    const summary=h('p','muted');
    page.replaceChildren(...[
      h('p','muted',t('db.online')),
      lab('dl.source'),segment([['lichess_month',t('dl.s.month')],['lichess_user',t('dl.s.lichess')],['chesscom_user',t('dl.s.chesscom')]],F.source,v=>{F.source=v;save();render()}),
      month?h('button',{class:'field',onclick:()=>monthSheet(F.month,v=>{F.month=v;save();render()})},h('span',null,t('dl.month')),h('b',null,F.month)):
        [lab('dl.user'),textbox(F.user,t('dl.userph'),v=>{F.user=v;save()}),stepper(t('dl.months'),F.months,0,120,v=>{F.months=v;save()},3)],
      lab('dl.speed'),h('div','chips',['bullet','blitz','rapid','classical','daily'].map(k=>h('button',{class:'chipbtn'+(F.speeds.includes(k)?' on':''),onclick:e=>{F.speeds=F.speeds.includes(k)?F.speeds.filter(x=>x!==k):[...F.speeds,k];e.currentTarget.classList.toggle('on',F.speeds.includes(k));save()}},t('dl.'+k)))),
      stepper(t('dl.min'),F.min_elo,0,3000,v=>{F.min_elo=v;save()},100),stepper(t('dl.max'),F.max_elo,0,3500,v=>{F.max_elo=v;save()},100),
      lich?toggle(t('dl.rated'),F.rated,v=>{F.rated=v;save()}):null,
      lab('dl.games'),presets('limit',[10000,50000,100000,500000],v=>v>=1000?v/1000+'k':v),
      lab('dl.space'),presets('max_mb',[100,500,1000,5000,0],v=>v===0?'∞':v>=1000?v/1000+' GB':v+' MB'),
      lab('dl.plies'),presets('plies',[20,30,40,60]),
      month?[lab('dl.cap'),presets('download_mb',[100,500,2000,10000]),h('p','muted',t('dl.cap.d'))]:null,
      summary,h('button',{class:'cta',onclick:()=>startDownload(F)},icon('download'),t('dl.start'))].flat(2).filter(Boolean));
    sum();
  };
  main.append(page);render();
}
function startDownload(F){
  const site=F.source==='chesscom_user'?'chess.com':F.source==='lichess_user'?'lichess.org':'database.lichess.org';
  if(F.source!=='lichess_month'&&!/^[A-Za-z0-9_-]{2,30}$/.test(F.user.trim()))return toast(t('err.E_INPUT'));
  const net=navigator.connection?.type,cell=net==='cellular';
  const run=async()=>{try{await api({action:'dl_start',params:{...F,user:F.user.trim()}});go('database')}catch(e){toast(e.message)}};
  if(S.net==='wifi'&&cell)return sheet(t('dl.warn.t'),h('p',null,t('dl.wifi')),'center');
  if(S.net==='any'||(S.net==='wifi'&&(net==='wifi'||net==='ethernet')))return run();
  const mb=F.source==='lichess_month'?F.download_mb:Math.max(1,Math.round(F.limit/1000));
  confirmBox(t('dl.warn.t'),t('dl.warn',{site,mb:num(mb)})+(cell?' '+t('dl.wifi'):''),t('dl.start'),run);
}

/* ---------- position editor ---------- */
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
function toFen(P){let r=[];for(let y=8;y>=1;y--){let s='',e=0;for(const f of FILES){const p=P[f+y];if(p){if(e)s+=e;e=0;s+=p}else e++}r.push(s+(e||''))}return r.join('/')}
function editorScreen(fen){
  let P=fenMap(fen||START),side=(fen||'').split(' ')[1]||'w',hand='P';
  const b=new Board({onSquare:s=>{if(hand==='x'||P[s]===hand)delete P[s];else P[s]=hand;Sound.play('move');draw()}});
  const draw=()=>b.set({fen:toFen(P)});
  const palette=h('div','palette');
  const btn=p=>h('button',{class:p===hand?'on':'',onclick:e=>{hand=p;palette.querySelectorAll('button').forEach(x=>x.classList.remove('on'));e.currentTarget.classList.add('on')}},p==='x'?icon('trash'):h('img',{src:pieceSrc(p),alt:p}));
  palette.append(...'KQRBNPx'.split('').map(btn),...'kqrbnp'.split('').map(btn));
  const full=()=>{const can=[['K','e1','K','h1'],['Q','e1','K','a1'],['k','e8','k','h8'],['q','e8','k','a8']].filter(([c,ks,k,rs])=>P[ks]===k&&P[rs]===(c===c.toUpperCase()?'R':'r')).map(x=>x[0]).join('');return `${toFen(P)} ${side} ${can||'-'} - 0 1`};
  const load=async screen=>{try{const j=await api({action:'step',fen:full()});
      game=new Game({headers:{},start:j.pos.fen,moves:[],positions:[j.pos]});if(screen==='practice')return go('practice',j.pos.fen);Analyzer.start(game);go('game')}catch(e){toast(e.message)}};
  main.append(h('div','page',b.el,palette,segment([['w',t('ed.white')],['b',t('ed.black')]],side,v=>side=v),
    h('div','row',h('button',{class:'btn grow',onclick:()=>{P=fenMap(START);draw()}},t('ed.start')),h('button',{class:'btn grow',onclick:()=>{P={};draw()}},t('ed.clear')),h('button',{class:'btn grow',onclick:()=>{b.flip=!b.flip;draw()}},icon('flip'),t('nav.flip'))),
    h('button',{class:'cta',onclick:()=>load('game')},t('ed.analyze')),h('button',{class:'btn',onclick:()=>load('practice')},t('ed.play'))));
  draw();
}

/* ---------- play vs computer ---------- */
const LEVELS=[{skill:0,movetime:50},{skill:2,movetime:80},{skill:5,movetime:120},{skill:8,movetime:200},{skill:11,movetime:300},{skill:14,movetime:500},{skill:17,movetime:800},{skill:20,movetime:1500}];
function practiceScreen(fen){
  Analyzer.stop();
  let color='w';const name=h('small','muted',t('lv.'+S.level));
  main.append(h('div','page',h('div','coach big',face(coach()),h('div','bubble',t(fen?'pr.continue':'pr.dare'))),
    stepper(t('pr.level'),S.level,1,8,v=>{S.level=v;name.textContent=t('lv.'+v);saveSettings()}),name,
    segment([['w',t('pr.white')],['b',t('pr.black')],['r',t('pr.random')]],color,v=>color=v),
    h('button',{class:'cta',onclick:async()=>{try{const j=await api({action:'step',fen:fen||START+' w KQkq - 0 1'});startPractice(j.pos,color==='r'?(Math.random()<.5?'w':'b'):color)}catch(e){toast(e.message)}}},t('pr.go'))));
}
function startPractice(pos,color){
  const P=practice={color,moves:[],positions:[pos],busy:false,hint:null,msg:t('pr.begin'),done:''};
  const bubble=h('div','coach'),list=h('div','variline');
  board=new Board({onMove:u=>mine(u)});board.flip=color==='b';
  const pos_=()=>P.positions[P.positions.length-1];
  function draw(){
    const p=pos_(),m=P.moves[P.moves.length-1],turn=p.fen.split(' ')[1]===P.color;
    board.set({fen:p.fen,last:m?.uci,legal:turn&&!P.busy&&!P.done?p.legal:[],check:p.check,arrows:P.hint?[[P.hint.slice(0,2),P.hint.slice(2,4),'hint']]:[]});
    bubble.replaceChildren(face(coach()),h('div','bubble',P.done||P.msg));
    list.textContent=P.moves.length?numbered(P.positions[0].fen,P.moves.map(x=>x.san)):'';
  }
  async function apply(u){
    const j=await api({action:'step',fen:pos_().fen,move:u});if(practice!==P)return false;
    P.moves.push(j.move);P.positions.push(j.pos);P.hint=null;Sound.forMove(j.move.san,null,j.pos.over);
    if(j.pos.over){P.draw=j.pos.over!=='mate';P.done=t(P.draw?'over.draw':j.pos.fen.split(' ')[1]===P.color?'pr.iwin':'pr.youwin')}
    return true;
  }
  async function reply(){
    const p=pos_();if(P.done||p.fen.split(' ')[1]===P.color)return;
    P.busy=true;P.msg=t('pr.think');draw();
    try{const cfg=LEVELS[S.level-1],[j]=await Promise.all([engineCall([p.fen],engineSet({...cfg,multipv:1})),sleep(450)]);
      if(practice!==P||pos_()!==p)return;await apply(j.results[0].bestmove);P.msg=t(pos_().check?'pr.check':'pr.yourmove')}
    catch(e){P.msg=e.message}
    P.busy=false;if(practice===P)draw();
  }
  async function mine(u){if(P.busy||P.done)return;P.busy=true;try{if(await apply(u)){P.busy=false;draw();await reply()}}catch(e){toast(e.message)}P.busy=false}
  async function hint(){if(P.busy||P.done)return;P.busy=true;P.msg=t('pr.finding');draw();
    try{const j=await engineCall([pos_().fen],engineSet({multipv:1,movetime:500}));P.hint=j.results[0].bestmove;P.msg=t('pr.blue')}catch(e){P.msg=e.message}
    P.busy=false;if(practice===P)draw()}
  function undo(){if(P.busy||!P.moves.length)return;do{P.moves.pop();P.positions.pop()}while(P.moves.length&&pos_().fen.split(' ')[1]!==P.color);P.done='';P.draw=false;P.msg=t('pr.undone');P.hint=null;draw();reply()}
  function analyse(){
    if(!P.moves.length)return toast(t('pr.nomoves'));
    const res=!P.done?'*':P.draw?'1/2-1/2':(pos_().fen.split(' ')[1]==='w'?'0-1':'1-0');
    const me=S.username||t('pr.me'),g=new Game({headers:{White:P.color==='w'?me:line('name'),Black:P.color==='b'?me:line('name'),Result:res},start:P.positions[0].fen,moves:P.moves,positions:P.positions});
    openPGN(g.pgn());
  }
  main.replaceChildren(h('div','page',bubble,board.el,list));
  nav.hidden=false;nav.replaceChildren(...[['retry',t('nav.undo'),undo],['bulb',t('nav.hint'),hint],['flip',t('nav.flip'),()=>{board.flip=!board.flip;draw()}],['star',t('nav.analyze'),analyse],['close',t('nav.resign'),()=>{if(!P.done){P.done=t('pr.resigned');Sound.play('end');draw()}}]]
    .map(([i,l,f])=>h('button',{onclick:f},icon(i),h('span',null,l))));
  Sound.play('start');draw();reply();
}

/* ---------- settings ---------- */
function setLanguage(code){S.lang=code;saveSettings();applyLanguage();exploreCache.clear();closeSheets();go(view,undefined,true)}
function languageSheet(){
  sheet(t('set.lang'),h('div','list',LANGS.map(([code,label])=>h('button',{class:'item pick'+(code===S.lang?' on':''),lang:code,onclick:()=>setLanguage(code)},h('b',null,label),code===S.lang?icon('check'):null))));
}
function settingsScreen(){
  const sec=(title,...k)=>h('section','group',h('h3',null,title),...k);
  const set=(k,v)=>{S[k]=v;saveSettings()};
  const sw=(label,key)=>toggle(label,S[key],v=>set(key,v)),arrow=(label,key)=>toggle(label,S.arrows[key],v=>{S.arrows[key]=v;saveSettings()});
  const pick=(box,e)=>{box.querySelectorAll('button').forEach(x=>x.classList.remove('on'));e.currentTarget.classList.add('on')};
  const coaches=h('div','coaches',Coaches.map(c=>h('button',{class:'coachcard'+(c.id===coach().id?' on':''),onclick:e=>{set('coach',c.id);pick(coaches,e);toast(line('idle'));Sound.play('move')}},face(c),h('b',null,line('name',0,c)),h('small',null,line('tag',0,c)))));
  const preview=new Board({onSquare:()=>{}});const showPreview=()=>preview.set({fen:'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',last:'f1c4'});
  const themes=h('div','themes',Object.entries(THEMES).map(([k,[l,d]])=>{const s=h('span','swatch',h('i'),h('i'),h('i'),h('i'));[...s.children].forEach((c,i)=>c.style.background=i===1||i===2?d:l);
    return h('button',{class:k===S.theme?'on':'','aria-label':k,onclick:e=>{set('theme',k);pick(themes,e);showPreview()}},s)}));
  const pieces=h('div','piecepick',[['ana','set.p.ana'],['classic','set.p.classic']].map(([k,l])=>h('button',{class:S.pieces===k?'on':'',onclick:e=>{set('pieces',k);pick(pieces,e);preview.imgs={};preview.pieces.replaceChildren();showPreview()}},
    h('img',{src:`pieces/${k==='ana'?'ana/':''}wN.svg`,alt:''}),h('img',{src:`pieces/${k==='ana'?'ana/':''}bQ.svg`,alt:''}),h('span',null,t(l)))));
  const desc=h('p','muted',t('pw.'+S.power+'.d'));
  const tests=h('div','chips',['move','capture','castle','check'].map(k=>[k,t('snd.'+k)]).concat([['brilliant',t('cls.brilliant')],['blunder',t('cls.blunder')],['end',t('snd.end')]]).map(([k,l])=>h('button',{class:'chipbtn',onclick:()=>Sound.play(k)},l)));
  main.append(h('div','page',
    sec(t('set.lang'),h('button',{class:'field',onclick:languageSheet},h('span','withic',icon('globe'),LANGS[langIndex()][1]),icon('right'))),
    sec(t('set.board'),h('div','preview',preview.el),themes),
    sec(t('set.pieces'),pieces,h('p','muted',t('set.pieces.d'))),
    sec(t('set.move'),segment([['both',t('set.m.both')],['drag',t('set.m.drag')],['click',t('set.m.click')]],S.move,v=>set('move',v)),sw(t('set.autoq'),'autoq'),sw(t('set.vibrate'),'vibrate'),
      h('small','muted',t('set.notation')),segment([['text',t('set.n.text')],['fig',t('set.n.fig')]],S.notation,v=>{set('notation',v);exploreCache.clear()})),
    sec(t('set.coach'),sw(t('set.talk'),'talk'),coaches),
    sec(t('set.sound'),sw(t('set.soundon'),'sound'),stepper(t('set.volume'),S.volume,1,10,v=>{set('volume',v);Sound.play('move')}),tests),
    sec(t('set.engine'),segment(Object.keys(POWER).map(k=>[k,t('pw.'+k)]),S.power,v=>{set('power',v);desc.textContent=t('pw.'+v+'.d')}),desc,stepper(t('set.lines'),S.multipv,1,5,v=>set('multipv',v))),
    sec(t('set.arrows'),arrow(t('set.a.best'),'best'),arrow(t('set.a.threat'),'threat'),arrow(t('set.a.attack'),'attack'),arrow(t('set.a.last'),'last'),
      sw(t('set.evalbar'),'evalbar'),sw(t('set.showlines'),'showlines'),sw(t('set.coords'),'coords'),sw(t('set.hints'),'hints'),sw(t('set.anim'),'anim')),
    sec(t('set.net'),segment([['ask',t('set.n.ask')],['wifi',t('set.n.wifi')],['any',t('set.n.any')]],S.net,v=>set('net',v)),h('p','muted',t('db.online'))),
    sec(t('set.account'),h('small','muted',t('set.user')),textbox(S.username,t('set.userph'),v=>set('username',v))),
    sec(t('set.data'),h('div','list',
      h('button',{class:'btn',onclick:()=>go('database')},icon('db'),t('set.dl')),
      h('button',{class:'btn',onclick:()=>confirmBox(t('set.cache'),t('set.cacheq'),t('a.delete'),async()=>{try{await api({action:'clearcache'});toast(t('set.cached'))}catch(e){toast(e.message)}})},icon('trash'),t('set.cache')),
      h('button',{class:'btn',onclick:()=>confirmBox(t('set.reset'),t('set.resetq'),t('set.reset'),()=>{Object.assign(S,structuredClone(DEFAULTS));setLanguage(S.lang)})},icon('retry'),t('set.reset')),
      h('button',{class:'btn',onclick:()=>go('about')},icon('info'),t('title.about'))))));
  showPreview();
}
function aboutScreen(){
  const item=(name,use,license)=>h('div','item',h('b',null,name),h('span',null,use),h('small',null,license));
  main.append(h('div','page',h('div','dbcard',h('b','bignum','ChessAna'),h('small',null,'Apache-2.0 · © 2026 Kijanggoreng')),h('p',null,t('about.text')),
    h('div','list',
      item('Stockfish','Chess engine, a separate program. Thank you!','GPL-3.0 · stockfishchess.org'),
      item('Lichess','Opening names (chess-openings) and the open game database. Thank you!','CC0-1.0 · lichess.org'),
      item('chess-library','C++ move generation by Disservin','MIT'),
      item('cburnett pieces','Classic piece set by Colin M.L. Burnett','BSD-3-Clause (one of its licenses)'),
      item('ChessAna pieces, coaches, sounds','Drawn and synthesised for this project','Apache-2.0'))));
  legalList(main.querySelector('.page'));
}
async function legalList(page){
  const list=h('div','list'),text=h('div','textbox multi selectable');text.hidden=true;page.append(list,text);
  const j=await api({action:'legal'});if(!j.ok)return;
  for(const file of j.files)list.append(h('button',{class:'item',onclick:async()=>{
    const r=await api({action:'legal',file});if(!r.ok)return;text.textContent=r.text;text.hidden=false;text.scrollTop=0;text.scrollIntoView({behavior:'smooth'})}},h('b',null,file)));
}

const SCREENS={home:homeScreen,game:gameScreen,review:reviewScreen,openings:openingsScreen,saved:savedScreen,database:databaseScreen,download:downloadScreen,editor:editorScreen,practice:practiceScreen,settings:settingsScreen,about:aboutScreen};
document.onkeydown=e=>{if(e.key==='Escape')return closeSheets();if(view!=='game'||e.target.isContentEditable)return;if(e.key==='ArrowLeft')prev();if(e.key==='ArrowRight')next()};
go('home');
