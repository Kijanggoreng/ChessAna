// SPDX-License-Identifier: Apache-2.0
// Browser test on a phone-sized screen. Needs Playwright (dev only).
// make chessana && g++ -std=c++17 -O2 -Iengine -o tests/fakefish tests/fakefish.cpp
// CHESSANA_BIN=$PWD/chessana CHESSANA_SF=$PWD/tests/fakefish CHESSANA_TEST_PGN=$PWD/tests/sample.pgn bash run.sh &   then: node tests/e2e.js [screenshot-dir]
const{chromium}=require('playwright');
const URL=process.env.URL||'http://127.0.0.1:8000',SHOTS=process.argv[2];
let failed=0;const check=(n,v,x='')=>{if(!v)failed++;console.log(v?'ok   ':'FAIL ',n,x)};
(async()=>{
  const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:360,height:780},deviceScaleFactor:2,hasTouch:true}),p=await ctx.newPage();
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()));
  const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms),shot=async n=>SHOTS&&p.screenshot({path:`${SHOTS}/${n}.png`});
  await p.goto(URL);await W(400);
  check('English by default',await E(()=>S.lang==='en'&&document.body.innerText.includes('Open a PGN file')));
  await shot('home');
  const PGN='[White "Alice"]\n[Black "Bob"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1';
  await p.setInputFiles('#file',{name:'a.pgn',mimeType:'text/plain',buffer:Buffer.from(PGN)});
  await p.waitForSelector('.stats');await W(2500);await shot('review');
  await E(()=>{game.ply=3;go('game')});await W(800);await shot('analysis');
  check('losing book move is flagged',await E(()=>WEAK.includes(game.moves[2].cls)));
  await E(()=>retryMove(2));await W(300);await E(()=>userMove('d2d4'));await W(2500);
  check('try again is judged',await E(()=>!!game.vari[0]?.move.cls));
  await E(()=>jump(3));await W(200);await p.click('.coach >> text=Punishment');await W(1500);
  check('punishment plays as a line',await E(()=>game.vari[0]?.move.san==='Qh4#'));
  await E(()=>{S.retry=undefined;openPGN('[SetUp "1"]\n[FEN "8/P6k/8/8/8/8/8/K7 w - - 0 1"]\n\n*',{screen:'game'})});await W(800);
  const tap=async s=>{const r=await(await p.$('.game .board')).boundingBox(),f='abcdefgh'.indexOf(s[0]),y=+s[1]-1;await p.mouse.click(r.x+(f+.5)*r.width/8,r.y+(7.5-y)*r.height/8)};
  await tap('a7');await tap('a8');await W(300);await p.click('.promo button >> nth=0');await W(1000);
  check('promotion by tapping',await E(()=>game.vari[0]?.move.san==='a8=Q'));
  // every screen, every language: no errors, nothing wider than the screen, no raw keys
  await E(x=>openPGN(x),PGN);await W(1500);
  const screens=['home','game','review','settings','openings','saved','database','download','editor','practice','about'];
  for(const code of await E(()=>LANGS.map(l=>l[0]))){
    const problems=[];
    await E(c=>{S.lang=c;applyLanguage()},code);
    for(const s of screens){
      await E(n=>go(n),s);await W(s==='openings'?500:200);
      const r=await E(()=>{const wide=[...document.querySelectorAll('#app button,#app .bubble,#app .stat,#app .field,#app header')].filter(e=>e.offsetParent&&!e.closest('.chips.scroll')&&(e.getBoundingClientRect().right>innerWidth+1||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow==='visible'));
        return{wide:wide.map(e=>e.className+':'+e.textContent.slice(0,30)).slice(0,3),raw:(document.body.innerText.match(/\b(title|set|exp|pr|db|cls|why|opt|rev|err)\.[a-z]+/g)||[])}});
      if(r.wide.length||r.raw.length)problems.push(s+' '+JSON.stringify(r));
      if(code==='en'&&s==='settings')await shot('settings');
      if(s==='home'&&['ja','ru','de'].includes(code))await shot('home-'+code);
      if(s==='review'&&code==='de')await shot('review-de');
    }
    check('layout '+code,!problems.length,problems.join(' | '));
  }
  // download flow, using a local PGN instead of the internet (CHESSANA_TEST_PGN)
  await E(()=>{S.lang='en';S.net='any';api({action:'db_clear'});store.set('dl',{source:'lichess_user',user:'tester',speeds:[],min_elo:0,max_elo:0,limit:10000,max_mb:0,plies:40,rated:false,months:0});go('download')});await W(500);await shot('download');
  await p.click('.cta');await W(2500);
  const dbs=await E(()=>api({action:'dbstats'}));check('download from the UI fills the database',dbs.games>100,dbs.games+' games');
  await E(()=>go('database'));await W(600);await shot('database');
  check('database screen shows the size',await E(()=>/games in the database/.test(document.body.innerText)&&/(KB|MB)/.test(document.body.innerText)));
  await E(()=>{openPGN('1. e4 e5 *',{screen:'game'})});await W(800);
  check('new piece set is the default',await E(()=>S.pieces==='ana'&&document.querySelector('.game .pc').getAttribute('src').includes('pieces/ana/')));
  await E(()=>{S.pieces='classic';go('settings');S.pieces='ana'});
  check('wide screen layout',await(async()=>{await p.setViewportSize({width:1280,height:800});await E(()=>{S.lang='en';game.ply=2;go('game')});await W(800);await shot('desktop-analysis');
    const r=await E(()=>{const b=document.querySelector('.game .board').getBoundingClientRect(),pn=document.querySelector('.game .right').getBoundingClientRect();return{bw:b.width,bt:b.top,bb:b.bottom,pl:pn.left,bl:b.right,ih:innerHeight,sw:document.documentElement.scrollWidth}});
    await E(()=>go('download'));await W(300);await shot('desktop-download');await E(()=>go('settings'));await W(300);await shot('desktop-settings');await p.setViewportSize({width:360,height:780});
    return r.bb<=r.ih&&r.pl>=r.bl&&r.sw<=1280})(),'board fits and the panel sits beside it');
  await E(()=>{go('settings')});await W(300);await p.click('.field >> nth=0');await W(300);await p.click('.item.pick >> text=Español');await W(400);
  check('language picker',await E(()=>S.lang==='es'&&document.querySelector('#title').textContent==='Ajustes'));
  await p.reload();await W(400);check('language is remembered',await E(()=>S.lang==='es'));
  const g=await E(()=>{const b=document.querySelector('#gear path').getBBox();return[b.width,b.height]});
  check('gear icon is round',Math.abs(g[0]-g[1])<.8,g.map(v=>v.toFixed(1)).join('x'));
  check('no browser errors',!errors.length,errors.slice(0,5).join(' | '));
  await b.close();process.exit(failed?1:0);
})().catch(e=>{console.log(e.message);process.exit(1)});
