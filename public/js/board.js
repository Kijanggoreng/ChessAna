'use strict';
// SPDX-License-Identifier: Apache-2.0 | Copyright 2026 Kijanggoreng
// [light, dark]
const THEMES={green:['#ebecd0','#739552'],wood:['#f0d9b5','#b58863'],walnut:['#d7b98c','#7b4f32'],blue:['#dee3e6','#788a94'],ocean:['#cfe3f1','#3f6f9f'],
  purple:['#e7dff2','#8366ab'],rose:['#f3dede','#b35d63'],ice:['#f2fbff','#8fbcd1'],charcoal:['#aaa7a2','#55524e'],contrast:['#ffffff','#4a7c59']};
const FILES='abcdefgh';
const pieceSrc=p=>`pieces/${S.pieces==='ana'?'ana/':''}${p===p.toUpperCase()?'w':'b'}${p.toUpperCase()}.svg`;
function fenMap(fen){const o={};fen.split(' ')[0].split('/').forEach((row,i)=>{let f=0;for(const c of row){if(c>'0'&&c<'9')f+=+c;else o[FILES[f++]+(8-i)]=c}});return o}

class Board{
  constructor(opts={}){
    this.o=opts;this.flip=false;this.imgs={};this.sel=null;this.state={fen:'8/8/8/8/8/8/8/8 w - - 0 1'};this.drawn=[];
    this.sqs=h('div','layer');this.pieces=h('div','layer');this.marks=svg('svg',{class:'layer arrows',viewBox:'0 0 8 8'});this.fx=h('div','layer');
    this.el=h('div','board',this.sqs,this.pieces,this.marks,this.fx);
    this.el.onpointerdown=e=>this.down(e);this.el.onpointermove=e=>this.drag(e);this.el.onpointerup=e=>this.up(e);this.el.onpointercancel=()=>this.endDrag();
  }
  xy(s){const f=FILES.indexOf(s[0]),r=+s[1]-1;return this.flip?[7-f,r]:[f,7-r]}
  square(e){const r=this.el.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*8),y=Math.floor((e.clientY-r.top)/r.height*8);return x<0||x>7||y<0||y>7?null:FILES[this.flip?7-x:x]+(this.flip?y+1:8-y)}
  place(e,s){const[x,y]=this.xy(s);e.style.left=x*12.5+'%';e.style.top=y*12.5+'%';return e}
  // state: {fen,last,cls,legal,arrows:[[from,to,kind]],check}
  set(state){this.state=state;this.sel=null;this.draw()}
  draw(){
    const{fen,last='',cls,arrows=[],check}=this.state,P=fenMap(fen),th=THEMES[S.theme]||THEMES.green;
    this.el.style.setProperty('--light',th[0]);this.el.style.setProperty('--dark',th[1]);this.el.classList.toggle('noanim',!S.anim);
    const king=check?Object.keys(P).find(s=>P[s]===(fen.split(' ')[1]==='w'?'K':'k')):null;
    this.sqs.replaceChildren();
    for(let i=0;i<64;i++){const f=i&7,r=i>>3,s=FILES[f]+(r+1),light=(f+r)%2,q=this.place(h('div','sq '+(light?'l':'d')),s),[x,y]=this.xy(s);
      if(s===last.slice(0,2)||s===last.slice(2,4))q.classList.add('last',...(cls?['c-'+cls,'tint']:[]));
      if(s===this.sel)q.classList.add('sel');if(s===king)q.classList.add('incheck');
      if(S.coords&&x===0)q.append(h('small','rank',String(r+1)));if(S.coords&&y===7)q.append(h('small','file',FILES[f]));
      if(S.hints&&this.sel&&(this.state.legal||[]).some(u=>u.startsWith(this.sel+s)))q.append(h('em',P[s]?'ring':'dot'));
      this.sqs.append(q)}
    // reuse piece elements so they slide smoothly
    const free=Object.entries(this.imgs),need=[];this.imgs={};
    for(const s in P){const i=free.findIndex(([k,e])=>k===s&&e.dataset.p===P[s]);if(i>=0)this.imgs[s]=free.splice(i,1)[0][1];else need.push(s)}
    for(const s of need){const i=free.findIndex(([,e])=>e.dataset.p===P[s]);this.imgs[s]=i>=0?free.splice(i,1)[0][1]:h('img',{class:'pc','data-p':P[s],src:pieceSrc(P[s]),alt:P[s],draggable:'false'})}
    free.forEach(([,e])=>e.remove());
    for(const s in this.imgs){this.place(this.imgs[s],s);if(!this.imgs[s].isConnected)this.pieces.append(this.imgs[s])}
    this.fx.replaceChildren();
    if(cls&&last){const b=this.place(h('div','badge'),last.slice(2,4));b.append(tag(cls));this.fx.append(b)}
    this.marks.replaceChildren();[...arrows,...this.drawn].forEach(a=>this.arrow(...a));
  }
  arrow(from,to,kind){
    const a=this.xy(from).map(v=>v+.5),z=this.xy(to).map(v=>v+.5),dx=z[0]-a[0],dy=z[1]-a[1];
    const col={best:'#4fbf5b',threat:'#f0453a',attack:'#f59e2a',played:'#e8c13c',hint:'#38a7e8',user:'#38a7e8'}[kind]||'#4fbf5b',w=kind==='threat'||kind==='attack'?.11:.17;
    // knight moves are drawn as an L
    let pts=[a,z];if(Math.abs(dx*dy)===2){const c=Math.abs(dx)===2?[z[0],a[1]]:[a[0],z[1]];pts=[a,c,z]}
    const p=pts[pts.length-2],ux=z[0]-p[0],uy=z[1]-p[1],n=Math.hypot(ux,uy),vx=ux/n,vy=uy/n,head=w*2.5,base=[z[0]-vx*head,z[1]-vy*head];
    const s0=pts[1],sn=Math.hypot(s0[0]-a[0],s0[1]-a[1]),start=[a[0]+(s0[0]-a[0])/sn*.28,a[1]+(s0[1]-a[1])/sn*.28];
    const d='M'+[start,...pts.slice(1,-1),base].map(q=>q.join(' ')).join('L');
    this.marks.append(svg('g',{opacity:kind==='attack'?.6:.8,'data-kind':kind},svg('path',{d,fill:'none',stroke:col,'stroke-width':w,'stroke-linejoin':'round'}),
      svg('polygon',{fill:col,points:[z,[base[0]-vy*head*.75,base[1]+vx*head*.75],[base[0]+vy*head*.75,base[1]-vx*head*.75]].map(q=>q.join(',')).join(' ')})));
  }
  down(e){
    const s=this.square(e);if(!s)return;
    if(this.o.onSquare)return this.o.onSquare(s);
    const legal=this.state.legal||[];
    if(this.sel&&S.move!=='drag'&&legal.some(u=>u.startsWith(this.sel+s)))return this.try(this.sel,s);
    if(S.move==='click'&&this.sel===s){this.sel=null;return this.draw()}
    if(legal.some(u=>u.startsWith(s))){const was=this.sel===s;this.sel=s;this.draw();this.g=S.move==='click'?null:{s,was,x:e.clientX,y:e.clientY,moved:false};try{this.el.setPointerCapture(e.pointerId)}catch(_){}}
    else{if(fenMap(this.state.fen)[s]&&legal.length)Sound.play('illegal');this.sel=null;this.draw()}
  }
  drag(e){
    const g=this.g;if(!g)return;if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<6)return;
    g.moved=true;const im=this.imgs[g.s];if(!im)return;const r=this.el.getBoundingClientRect();im.classList.add('drag');
    im.style.left=(e.clientX-r.left)/r.width*100-6.25+'%';im.style.top=(e.clientY-r.top)/r.height*100-6.25+'%';
  }
  endDrag(){const g=this.g;this.g=null;if(g){const im=this.imgs[g.s];if(im){im.classList.remove('drag');this.place(im,g.s)}}return g}
  up(e){
    const g=this.endDrag();if(!g)return;const t=this.square(e);
    if(g.moved&&t&&t!==g.s){if((this.state.legal||[]).some(u=>u.startsWith(g.s+t)))return this.try(g.s,t);Sound.play('illegal')}
    else if(!g.moved&&g.was){this.sel=null;this.draw()}
  }
  try(from,to){
    const m=this.state.legal.filter(u=>u.startsWith(from+to));this.sel=null;
    if(m.length>1&&S.autoq){this.draw();return this.o.onMove(m.find(u=>u.endsWith('q'))||m[0])}
    if(m.length>1){const white=this.state.fen.split(' ')[1]==='w';
      const s=sheet(t('promo'),h('div','promo',['q','r','b','n'].map(p=>h('button',{onclick:()=>{s.close();this.o.onMove(from+to+p)}},h('img',{src:pieceSrc(white?p.toUpperCase():p),alt:p})))),'center');this.draw();return}
    this.o.onMove(m[0]);
  }
}
