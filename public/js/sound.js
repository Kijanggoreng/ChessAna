'use strict';
// SPDX-License-Identifier: Apache-2.0 | Copyright 2026 Kijanggoreng
// every sound is synthesised here (wooden clicks); no third-party audio files
const Sound=(()=>{
  let ac,out,noise;
  function init(){
    if(ac){if(ac.state==='suspended')ac.resume();return true}
    try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return false}
    const comp=ac.createDynamicsCompressor();comp.connect(ac.destination);out=ac.createGain();out.connect(comp);
    noise=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    return true;
  }
  function env(gain,t,peak,dur){gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(peak,t+.003);gain.gain.exponentialRampToValueAtTime(.0001,t+dur)}
  function tone(f,t,dur,peak,type='sine',to){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);env(g,t,peak,dur);o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.02)}
  function hiss(t,f,qv,peak,dur){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=qv;env(g,t,peak,dur);s.connect(b);b.connect(g);g.connect(out);s.start(t,Math.random()*.2,dur+.02)}
  // one wooden "tock": the strike plus the board's body resonance
  function knock(t,p=1,pitch=1){hiss(t,2100*pitch,1.2,.55*p,.035);hiss(t,850*pitch,5,.9*p,.07);tone(190*pitch,t,.09,.45*p,'sine',120*pitch);tone(520*pitch,t,.045,.16*p,'triangle')}
  const chime=(t,notes,step,peak)=>notes.forEach((f,i)=>{tone(f,t+i*step,.35,peak,'sine');tone(f*2.01,t+i*step,.18,peak*.3,'sine')});
  const FX={
    move:t=>knock(t),
    capture:t=>{knock(t,1.1,1.25);hiss(t,3600,.8,.45,.07);knock(t+.035,.6,.85)},
    castle:t=>{knock(t,.9);knock(t+.13,1,1.08)},
    check:t=>{knock(t,.9);tone(1180,t+.03,.16,.16,'triangle');tone(1570,t+.03,.16,.1,'triangle')},
    promote:t=>{knock(t);chime(t+.05,[660,880,1320],.06,.16)},
    brilliant:t=>{knock(t);chime(t+.06,[784,988,1175,1568,2093],.065,.17)},
    great:t=>{knock(t);chime(t+.05,[659,988],.09,.17)},
    mistake:t=>{knock(t);tone(330,t+.06,.18,.18,'triangle',260)},
    blunder:t=>{knock(t);tone(250,t+.06,.2,.22,'sawtooth',180);tone(180,t+.22,.3,.2,'sawtooth',110)},
    end:t=>{knock(t);chime(t+.1,[523,659,784],.13,.2);chime(t+.55,[1047],0,.2)},
    illegal:t=>{tone(140,t,.12,.3,'square')},
    start:t=>{knock(t,.7);knock(t+.09,.8,1.1);knock(t+.18,1,1.2)}
  };
  function play(name){if(!S.sound||!init())return;out.gain.value=S.volume/10;try{FX[name](ac.currentTime+.005)}catch(e){}}
  function forMove(san,cls,over){
    if(S.vibrate&&navigator.vibrate)navigator.vibrate(cls==='blunder'?[20,40,20]:12);
    if(cls==='brilliant'||cls==='great'||cls==='blunder')return play(cls);
    if(over)return play('end');
    if(cls==='mistake'||cls==='miss')return play('mistake');
    play(san.includes('+')?'check':san.includes('=')?'promote':san.startsWith('O-')?'castle':san.includes('x')?'capture':'move');
  }
  document.addEventListener('pointerdown',()=>{if(S.sound)init()},{once:true});
  return{play,forMove};
})();
